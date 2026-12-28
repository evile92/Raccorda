import { NextRequest, NextResponse } from "next/server";
import {
  GeminiApiError,
  generateTasteProfile,
  isAllowedUserModel,
} from "@/lib/gemini";
import { checkRateLimit, consumeRateLimit } from "@/lib/rate-limit";
import type { ApiErrorResponse, Lang, TasteSignalPayload } from "@/types";

const MAX_RATED_CATALOG_CHARS = 120_000;

interface AnalyzeTasteRequestBody {
  payload?: TasteSignalPayload;
  lang?: Lang;
  ratedCatalog?: string;
}

export async function POST(request: NextRequest) {
  let body: AnalyzeTasteRequestBody;
  try {
    body = (await request.json()) as AnalyzeTasteRequestBody;
  } catch {
    const err: ApiErrorResponse = {
      error: "BAD_REQUEST",
      message: "Invalid JSON request body.",
    };
    return NextResponse.json(err, { status: 400 });
  }

  const lang: Lang = body.lang === "ar" ? "ar" : "en";
  const payload = body.payload;
  const ratedCatalog =
    typeof body.ratedCatalog === "string"
      ? body.ratedCatalog.slice(0, MAX_RATED_CATALOG_CHARS)
      : undefined;

  if (
    !payload ||
    typeof payload !== "object" ||
    !Array.isArray(payload.highRated) ||
    !Array.isArray(payload.lowRated) ||
    !payload.statsSummary
  ) {
    const err: ApiErrorResponse = {
      error: "BAD_REQUEST",
      message: "Missing required taste signal payload.",
    };
    return NextResponse.json(err, { status: 400 });
  }

  const userApiKey = request.headers.get("x-gemini-api-key")?.trim() || undefined;
  const rawUserModel = request.headers.get("x-gemini-model")?.trim();
  const userModel =
    userApiKey && isAllowedUserModel(rawUserModel) ? rawUserModel : undefined;

  if (!userApiKey) {
    const { allowed, quota } = await checkRateLimit(request, "analyze");
    if (!allowed) {
      const err: ApiErrorResponse = {
        error: "DAILY_LIMIT_REACHED",
        message: "Daily free taste analysis limit reached.",
        quota,
      };
      return NextResponse.json(err, { status: 429 });
    }
  }

  try {
    const profile = await generateTasteProfile(
      payload,
      lang,
      userApiKey,
      userModel,
      ratedCatalog
    );
    if (!userApiKey) {
      const quota = await consumeRateLimit(request, "analyze");
      return NextResponse.json({ profile, quota });
    }
    return NextResponse.json({ profile });
  } catch (error) {
    if (error instanceof GeminiApiError) {
      const err: ApiErrorResponse = {
        error: error.code,
        message: error.message,
      };
      return NextResponse.json(err, { status: error.status });
    }
    const err: ApiErrorResponse = {
      error: "INTERNAL_ERROR",
      message: "Unexpected error while generating taste profile.",
    };
    return NextResponse.json(err, { status: 500 });
  }
}
