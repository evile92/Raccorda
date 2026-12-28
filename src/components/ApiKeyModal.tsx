"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { Ltr } from "@/components/BidiText";
import type { Dictionary } from "@/i18n/dictionary";
import type { QuotaStatus, UserGeminiModel } from "@/types";

const MODEL_ORDER: readonly UserGeminiModel[] = [
  "gemini-3.1-flash-lite",
  "gemini-helium",
  "gemini-4-hydrogen",
  "gemini-4-neon",
];

function getTierBadgeClasses(tier: "free" | "free_or_paid" | "paid"): string {
  switch (tier) {
    case "free":
      return "bg-[#5B9A68]/15 text-[#3f754a] dark:text-[#7db989]";
    case "free_or_paid":
      return "bg-[#C9973E]/15 text-[#8f6720] dark:text-[#ddb366]";
    case "paid":
      return "bg-[var(--accent)]/15 text-[var(--accent)]";
  }
}

interface ApiKeyModalProps {
  open: boolean;
  limitReached: boolean;
  userKey: string;
  selectedModel: UserGeminiModel;
  quota: QuotaStatus | null;
  dict: Dictionary;
  onClose: () => void;
  onSaveKey: (key: string) => void;
  onRemoveKey: () => void;
  onSelectModel: (model: UserGeminiModel) => void;
}

function maskKey(key: string): string {
  const trimmed = key.trim();
  if (trimmed.length <= 10) return "••••••••";
  return `${trimmed.slice(0, 6)}••••••${trimmed.slice(-4)}`;
}

export function ApiKeyModal({
  open,
  limitReached,
  userKey,
  selectedModel,
  quota,
  dict,
  onClose,
  onSaveKey,
  onRemoveKey,
  onSelectModel,
}: ApiKeyModalProps) {
  const [draft, setDraft] = useState("");
  const [showKey, setShowKey] = useState(false);

  useEffect(() => {
    if (!open) return;
    setDraft("");
    setShowKey(false);
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const hasUserKey = userKey.trim().length > 0;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    onSaveKey(trimmed);
    setDraft("");
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="byok-modal-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] px-5 py-4">
          <div className="flex min-w-0 items-start gap-2.5">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--accent)]">
              <KeyRound className="h-4 w-4" strokeWidth={1.6} />
            </div>
            <div className="min-w-0">
              <h2
                id="byok-modal-title"
                className="text-base font-semibold text-[var(--text-primary)]"
              >
                {dict.byok.title}
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                {dict.byok.subtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-md p-1 text-[var(--text-secondary)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            aria-label={dict.byok.closeButton}
          >
            <X className="h-4 w-4" strokeWidth={1.6} />
          </button>
        </div>

        <div className="space-y-4 px-5 py-4">
          {/* Limit reached callout */}
          {limitReached && !hasUserKey && (
            <div className="flex items-start gap-2.5 rounded-lg border border-[#C9973E]/40 bg-[#C9973E]/12 px-3.5 py-3 text-xs leading-relaxed text-[#7c5918] dark:text-[#e3bf7c]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.7} />
              <div className="space-y-0.5">
                <p className="font-semibold">{dict.byok.limitReachedTitle}</p>
                <p>{dict.byok.limitReachedBody}</p>
              </div>
            </div>
          )}

          {/* Active BYOK status OR Free daily quota status */}
          {hasUserKey ? (
            <div className="flex items-center justify-between gap-3 rounded-lg border border-[#5B9A68]/35 bg-[#5B9A68]/10 px-3.5 py-3">
              <div className="flex min-w-0 items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#3f754a] dark:text-[#7db989]"
                  strokeWidth={1.7}
                />
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs font-semibold text-[#3f754a] dark:text-[#7db989]">
                    {dict.byok.activeStatusTitle}
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    <Ltr className="font-mono tabular-nums">{maskKey(userKey)}</Ltr>{" "}
                    · {dict.byok.activeStatusNote}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onRemoveKey}
                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#B84A46]/35 bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[#913330] transition hover:bg-[#B84A46]/10 dark:text-[#de827f]"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>{dict.byok.removeButton}</span>
              </button>
            </div>
          ) : (
            quota && (
              <div className="space-y-3 rounded-lg border border-[var(--border)] bg-[var(--bg-canvas)]/70 p-3.5">
                <p className="text-xs font-semibold text-[var(--text-primary)]">
                  {dict.byok.dailyQuotaTitle}
                </p>

                <div className="space-y-2.5">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[var(--text-secondary)]">
                        {dict.byok.evaluateQuotaLabel}
                      </span>
                      <Ltr className="font-mono font-medium text-[var(--text-primary)] tabular-nums">
                        {quota.evaluate.remaining} / {quota.evaluate.limit}
                      </Ltr>
                    </div>
                    <div
                      dir="ltr"
                      className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--border)]"
                    >
                      <div
                        className={`h-full transition-all ${
                          quota.evaluate.remaining === 0
                            ? "bg-[#B84A46]"
                            : "bg-[var(--accent)]"
                        }`}
                        style={{
                          width: `${Math.min(
                            100,
                            (quota.evaluate.remaining /
                              Math.max(1, quota.evaluate.limit)) *
                              100
                          )}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[var(--text-secondary)]">
                        {dict.byok.analyzeQuotaLabel}
                      </span>
                      <Ltr className="font-mono font-medium text-[var(--text-primary)] tabular-nums">
                        {quota.analyze.remaining} / {quota.analyze.limit}
                      </Ltr>
                    </div>
                    <div
                      dir="ltr"
                      className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--border)]"
                    >
                      <div
                        className={`h-full transition-all ${
                          quota.analyze.remaining === 0
                            ? "bg-[#B84A46]"
                            : "bg-[var(--accent)]"
                        }`}
                        style={{
                          width: `${Math.min(
                            100,
                            (quota.analyze.remaining /
                              Math.max(1, quota.analyze.limit)) *
                              100
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>

                <p className="text-[11px] text-[var(--text-secondary)]">
                  {dict.byok.resetsDailyNote}
                </p>
              </div>
            )
          )}

          {/* Input form */}
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="space-y-1.5">
              <label
                htmlFor="user-gemini-key-input"
                className="block text-xs font-medium text-[var(--text-primary)]"
              >
                {dict.byok.inputLabel}
              </label>
              <div className="relative flex items-center">
                <input
                  id="user-gemini-key-input"
                  type={showKey ? "text" : "password"}
                  dir="ltr"
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder={dict.byok.inputPlaceholder}
                  autoComplete="off"
                  spellCheck={false}
                  className="w-full rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] py-2.5 pe-10 ps-3 font-mono text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((prev) => !prev)}
                  className="absolute end-2.5 rounded p-1 text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
                  aria-label={showKey ? dict.byok.hideKey : dict.byok.showKey}
                >
                  {showKey ? (
                    <EyeOff className="h-3.5 w-3.5" strokeWidth={1.6} />
                  ) : (
                    <Eye className="h-3.5 w-3.5" strokeWidth={1.6} />
                  )}
                </button>
              </div>
            </div>

            {(hasUserKey || draft.trim().length > 0) && (
              <div className="space-y-2 border-t border-[var(--border)] pt-3">
                <div className="space-y-0.5">
                  <p className="text-xs font-medium text-[var(--text-primary)]">
                    {dict.byok.modelSectionLabel}
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    {dict.byok.modelSectionHint}
                  </p>
                </div>

                <div
                  role="radiogroup"
                  aria-label={dict.byok.modelSectionLabel}
                  className="space-y-1.5"
                >
                  {MODEL_ORDER.map((modelId) => {
                    const meta = dict.byok.models[modelId];
                    const isSelected = selectedModel === modelId;
                    const tierLabel =
                      meta.tier === "free"
                        ? dict.byok.tierFree
                        : meta.tier === "free_or_paid"
                          ? dict.byok.tierFreeOrPaid
                          : dict.byok.tierPaid;

                    return (
                      <button
                        key={modelId}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => onSelectModel(modelId)}
                        className={`flex w-full items-start gap-2.5 rounded-md border px-3 py-2 text-start transition ${
                          isSelected
                            ? "border-[var(--accent)] bg-[var(--accent)]/[0.08]"
                            : "border-[var(--border)] bg-[var(--bg-canvas)]/60 hover:bg-[var(--bg-elevated)]"
                        }`}
                      >
                        <span
                          className={`mt-1 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border ${
                            isSelected
                              ? "border-[var(--accent)]"
                              : "border-[var(--text-secondary)]/50"
                          }`}
                        >
                          {isSelected && (
                            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
                          )}
                        </span>

                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <Ltr className="text-xs font-semibold text-[var(--text-primary)]">
                              {meta.label}
                            </Ltr>
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${getTierBadgeClasses(
                                meta.tier
                              )}`}
                            >
                              {tierLabel}
                            </span>
                          </div>
                          <p className="text-[11px] leading-snug text-[var(--text-secondary)]">
                            {meta.description}
                          </p>
                          <Ltr className="block font-mono text-[10px] text-[var(--text-secondary)]/80">
                            {modelId}
                          </Ltr>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex items-start gap-2 text-[11px] leading-relaxed text-[var(--text-secondary)]">
              <ShieldCheck
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5B9A68]"
                strokeWidth={1.7}
              />
              <span>{dict.byok.privacyNote}</span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)] transition hover:underline"
              >
                <span>{dict.byok.getFreeKeyLink}</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
              </a>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-md border border-[var(--border)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                >
                  {dict.byok.closeButton}
                </button>
                <button
                  type="submit"
                  disabled={draft.trim().length === 0}
                  className="rounded-md bg-[var(--accent)] px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {dict.byok.saveButton}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
