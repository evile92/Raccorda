import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { NextRequest } from "next/server";
import type { QuotaBucket, QuotaStatus } from "@/types";

export type RateLimitAction = "analyze" | "evaluate";

const DAILY_LIMITS: Record<RateLimitAction, number> = {
  analyze: 2,
  evaluate: 5,
};

const KV_TTL_SECONDS = 90000; // 25 hours

interface KvBinding {
  get(key: string): Promise<string | null>;
  put(
    key: string,
    value: string,
    options?: { expirationTtl?: number }
  ): Promise<void>;
}

const memoryFallback = new Map<string, number>();

function getUtcDayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function getClientIp(request: NextRequest): string {
  const cfIp = request.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return "local";
}

function buildKey(action: RateLimitAction, day: string, ip: string): string {
  return `rl:${action}:${day}:${ip}`;
}

async function getKv(): Promise<KvBinding | null> {
  try {
    const ctx = await getCloudflareContext({ async: true });
    const env = ctx?.env as Record<string, unknown> | undefined;
    const kv = env?.RATE_LIMIT_KV as KvBinding | undefined;
    if (kv && typeof kv.get === "function" && typeof kv.put === "function") {
      return kv;
    }
    return null;
  } catch {
    return null;
  }
}

async function readCount(kv: KvBinding | null, key: string): Promise<number> {
  if (kv) {
    const raw = await kv.get(key);
    const parsed = raw ? Number.parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  }
  return memoryFallback.get(key) ?? 0;
}

async function writeCount(
  kv: KvBinding | null,
  key: string,
  value: number,
  day: string
): Promise<void> {
  if (kv) {
    await kv.put(key, String(value), { expirationTtl: KV_TTL_SECONDS });
    return;
  }
  // Keep in-memory fallback bounded to current UTC day entries
  if (memoryFallback.size > 500) {
    for (const existingKey of memoryFallback.keys()) {
      if (!existingKey.includes(`:${day}:`)) {
        memoryFallback.delete(existingKey);
      }
    }
  }
  memoryFallback.set(key, value);
}

function toBucket(used: number, limit: number): QuotaBucket {
  const safeUsed = Math.max(0, used);
  return {
    used: safeUsed,
    remaining: Math.max(0, limit - safeUsed),
    limit,
  };
}

export async function getQuotaStatus(
  request: NextRequest
): Promise<QuotaStatus> {
  const kv = await getKv();
  const day = getUtcDayKey();
  const ip = getClientIp(request);

  const [analyzeUsed, evaluateUsed] = await Promise.all([
    readCount(kv, buildKey("analyze", day, ip)),
    readCount(kv, buildKey("evaluate", day, ip)),
  ]);

  return {
    analyze: toBucket(analyzeUsed, DAILY_LIMITS.analyze),
    evaluate: toBucket(evaluateUsed, DAILY_LIMITS.evaluate),
  };
}

export async function checkRateLimit(
  request: NextRequest,
  action: RateLimitAction
): Promise<{ allowed: boolean; quota: QuotaStatus }> {
  const quota = await getQuotaStatus(request);
  return {
    allowed: quota[action].remaining > 0,
    quota,
  };
}

export async function consumeRateLimit(
  request: NextRequest,
  action: RateLimitAction
): Promise<QuotaStatus> {
  const kv = await getKv();
  const day = getUtcDayKey();
  const ip = getClientIp(request);
  const key = buildKey(action, day, ip);

  const current = await readCount(kv, key);
  const next = current + 1;
  await writeCount(kv, key, next, day);

  const otherAction: RateLimitAction =
    action === "analyze" ? "evaluate" : "analyze";
  const otherUsed = await readCount(kv, buildKey(otherAction, day, ip));

  return {
    analyze: toBucket(
      action === "analyze" ? next : otherUsed,
      DAILY_LIMITS.analyze
    ),
    evaluate: toBucket(
      action === "evaluate" ? next : otherUsed,
      DAILY_LIMITS.evaluate
    ),
  };
}
