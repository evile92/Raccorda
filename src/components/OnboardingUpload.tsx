"use client";

import { useCallback, useRef, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileArchive,
  Loader2,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { Ltr } from "@/components/BidiText";
import { ViewfinderCorners } from "@/components/CinematicBackground";
import type { Dictionary } from "@/i18n/dictionary";
import { formatInt, formatYear } from "@/i18n/format";
import {
  LetterboxdParseError,
  parseImportFiles,
} from "@/lib/letterboxd-parser";
import {
  buildTasteArtifacts,
  type BuiltTasteArtifacts,
} from "@/lib/taste-filter";
import type { DataSource, LocalStats } from "@/types";

interface OnboardingUploadProps {
  dict: Dictionary;
  isBusy: boolean;
  busyStage: "idle" | "parsing" | "analyzing";
  errorMessage: string | null;
  pendingStats: LocalStats | null;
  canCancel: boolean;
  onCancel: () => void;
  onClearError: () => void;
  onFileParsed: (fileName: string, artifacts: BuiltTasteArtifacts) => void;
  onRetryAnalyze: () => void;
  onBusyStageChange: (stage: "idle" | "parsing" | "analyzing") => void;
  onLocalError: (message: string) => void;
}

const GUIDE_SOURCE_ORDER: DataSource[] = [
  "letterboxd",
  "imdb",
  "google_takeout",
];

export function OnboardingUpload({
  dict,
  isBusy,
  busyStage,
  errorMessage,
  pendingStats,
  canCancel,
  onCancel,
  onClearError,
  onFileParsed,
  onRetryAnalyze,
  onBusyStageChange,
  onLocalError,
}: OnboardingUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [guideSource, setGuideSource] = useState<DataSource>("letterboxd");

  const handleFiles = useCallback(
    async (files: File[]) => {
      if (files.length === 0) return;
      onClearError();
      onBusyStageChange("parsing");
      try {
        const parsed = await parseImportFiles(files);
        const artifacts = buildTasteArtifacts(parsed);
        onFileParsed(parsed.sourceFileName, artifacts);
      } catch (err) {
        onBusyStageChange("idle");
        if (err instanceof LetterboxdParseError) {
          onLocalError(dict.parserErrors[err.code]);
        } else {
          onLocalError(dict.parserErrors.CORRUPTED_ZIP);
        }
      }
    },
    [
      dict.parserErrors,
      onBusyStageChange,
      onClearError,
      onFileParsed,
      onLocalError,
    ]
  );

  const onDrop = useCallback(
    (event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      event.stopPropagation();
      setIsDragging(false);
      if (isBusy) return;
      const droppedFiles = Array.from(event.dataTransfer.files);
      if (droppedFiles.length > 0) {
        void handleFiles(droppedFiles);
      }
    },
    [handleFiles, isBusy]
  );

  const onFileInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = event.target.files
      ? Array.from(event.target.files)
      : [];
    event.target.value = "";
    if (selectedFiles.length > 0) {
      void handleFiles(selectedFiles);
    }
  };

  const activeGuide = dict.onboarding.guideSources[guideSource];
  const isBinaryPreview =
    pendingStats?.sourceType === "google_takeout" &&
    pendingStats.totalRated === 0;

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-16">
      {canCancel && (
        <div className="mb-6">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
          >
            <ArrowLeft className="h-4 w-4 rtl:rotate-180" strokeWidth={1.6} />
            <span>{dict.onboarding.backToDashboard}</span>
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[1.08fr_0.92fr] lg:gap-12">
        {/* Start Column: Editorial Narrative + Miniature Verdict Specimen */}
        <div className="flex flex-col gap-7">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2.5 text-xs font-medium tracking-wider text-[var(--accent)]">
              <span className="h-px w-6 bg-[var(--accent)]" aria-hidden="true" />
              <span className="uppercase">{dict.onboarding.eyebrow}</span>
            </div>

            <h1 className="max-w-xl text-3xl font-bold leading-[1.14] tracking-tight text-[var(--text-primary)] sm:text-5xl">
              {dict.onboarding.title}
            </h1>

            <p className="max-w-lg text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              {dict.onboarding.subtitle}
            </p>
          </div>

          {/* Supported Exports Strip */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-y border-[var(--border)] py-3 text-xs text-[var(--text-secondary)]">
            <span className="font-medium text-[var(--text-primary)]">
              {dict.onboarding.sourcesLabel}:
            </span>
            <Ltr className="font-mono text-[11.5px]">Letterboxd .zip/.csv</Ltr>
            <span className="text-[var(--border)]" aria-hidden="true">
              /
            </span>
            <Ltr className="font-mono text-[11.5px]">IMDb .csv</Ltr>
            <span className="text-[var(--border)]" aria-hidden="true">
              /
            </span>
            <Ltr className="font-mono text-[11.5px]">Google Takeout .json</Ltr>
          </div>

          {/* Static Editorial Verdict Specimen Card */}
          <div
            className="space-y-4 rounded-lg border border-[var(--border)] bg-[var(--bg-surface)]/80 p-5"
            aria-label={dict.onboarding.previewEyebrow}
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                  {dict.onboarding.previewEyebrow}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <Ltr className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
                    {dict.onboarding.previewTitle}
                    <span className="ml-2 font-mono text-xs font-normal text-[var(--text-secondary)] tabular-nums">
                      2013
                    </span>
                  </Ltr>
                  <span className="rounded border border-[#5B9A68]/35 bg-[#5B9A68]/12 px-2 py-0.5 text-[11px] font-medium text-[#3f754a] dark:text-[#7db989]">
                    {dict.onboarding.previewVerdict}
                  </span>
                </div>
              </div>

              <div className="flex flex-col items-end gap-1.5">
                <Ltr className="font-mono tabular-nums leading-none">
                  <span className="text-2xl font-semibold text-[#427a4d] dark:text-[#7db989]">
                    88
                  </span>
                  <span className="ms-1 text-xs text-[var(--text-secondary)]">
                    / 100
                  </span>
                </Ltr>
                <div
                  dir="ltr"
                  className="h-[3px] w-20 overflow-hidden rounded-full bg-[var(--border)]"
                  aria-hidden="true"
                >
                  <div className="h-full w-[88%] bg-[#5B9A68]" />
                </div>
              </div>
            </div>

            <p className="text-sm font-medium leading-relaxed text-[var(--text-primary)]">
              {dict.onboarding.previewHeadline}
            </p>

            <div className="space-y-2 text-xs leading-relaxed text-[var(--text-primary)]">
              <div className="flex items-start gap-2.5 rounded border border-[var(--border)] border-s-2 border-s-[#5B9A68] bg-[#5B9A68]/[0.05] px-3 py-2">
                <CheckCircle2
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5B9A68]"
                  strokeWidth={1.6}
                />
                <span>{dict.onboarding.previewMatch}</span>
              </div>
              <div className="flex items-start gap-2.5 rounded border border-[var(--border)] border-s-2 border-s-[#B84A46] bg-[#B84A46]/[0.05] px-3 py-2">
                <AlertTriangle
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B84A46]"
                  strokeWidth={1.6}
                />
                <span>{dict.onboarding.previewRisk}</span>
              </div>
            </div>
          </div>
        </div>

        {/* End Column: Upload Studio + Privacy + Collapsible 3-Source Guide */}
        <div className="flex flex-col gap-4 lg:pt-2">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              if (!isBusy) setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={onDrop}
            className={`relative rounded-lg border border-dashed p-7 text-center transition-colors sm:p-10 ${
              isDragging
                ? "border-[var(--accent)] bg-[var(--accent)]/8"
                : "border-[var(--border)] bg-[var(--bg-surface)]"
            }`}
          >
            <ViewfinderCorners />
            <input
              ref={inputRef}
              type="file"
              accept=".zip,.csv,.json"
              multiple
              onChange={onFileInputChange}
              className="hidden"
              disabled={isBusy}
              aria-label={dict.onboarding.browseButton}
            />

            {isBusy ? (
              <div className="flex flex-col items-center gap-4 py-6">
                <Loader2
                  className="h-9 w-9 animate-spin text-[var(--accent)]"
                  strokeWidth={1.6}
                />
                <div className="space-y-1">
                  <p className="text-base font-semibold text-[var(--text-primary)]">
                    {busyStage === "parsing"
                      ? dict.onboarding.parsingStatus
                      : dict.onboarding.analyzingStatus}
                  </p>
                  {busyStage === "analyzing" && (
                    <p className="text-xs text-[var(--text-secondary)]">
                      {dict.onboarding.analyzingSubtitle}
                    </p>
                  )}
                </div>
                {pendingStats && (
                  <div className="flex flex-wrap items-center justify-center gap-4 rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] px-4 py-2 text-xs text-[var(--text-secondary)]">
                    <span>
                      {dict.onboarding.watchedLabel}:{" "}
                      <Ltr className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                        {formatInt(pendingStats.totalWatched)}
                      </Ltr>
                    </span>
                    {isBinaryPreview ? (
                      <>
                        <span>
                          {dict.onboarding.thumbsUpLabel}:{" "}
                          <Ltr className="font-mono font-semibold text-[#5B9A68] tabular-nums">
                            {formatInt(pendingStats.thumbsUpCount ?? 0)}
                          </Ltr>
                        </span>
                        <span>
                          {dict.onboarding.thumbsDownLabel}:{" "}
                          <Ltr className="font-mono font-semibold text-[#B84A46] tabular-nums">
                            {formatInt(pendingStats.thumbsDownCount ?? 0)}
                          </Ltr>
                        </span>
                      </>
                    ) : (
                      <>
                        <span>
                          {dict.onboarding.ratedLabel}:{" "}
                          <Ltr className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                            {formatInt(pendingStats.totalRated)}
                          </Ltr>
                        </span>
                        <span>
                          {dict.onboarding.reviewsLabel}:{" "}
                          <Ltr className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                            {formatInt(pendingStats.reviewCount)}
                          </Ltr>
                        </span>
                      </>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center gap-4 py-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--accent)]">
                  {isDragging ? (
                    <FileArchive className="h-6 w-6" strokeWidth={1.6} />
                  ) : (
                    <Upload className="h-6 w-6" strokeWidth={1.6} />
                  )}
                </div>

                <div className="space-y-1.5">
                  <p className="text-base font-semibold text-[var(--text-primary)]">
                    {dict.onboarding.dropTitle}
                  </p>
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    {dict.onboarding.dropSubtitle}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-md bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[var(--accent-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                >
                  <Upload className="h-4 w-4" strokeWidth={1.6} />
                  <span>{dict.onboarding.browseButton}</span>
                </button>

                <div className="flex flex-col items-center gap-1 pt-1 text-xs text-[var(--text-secondary)]">
                  <span className="font-mono tabular-nums">
                    {dict.onboarding.maxSizeNote}
                  </span>
                  <span>{dict.onboarding.acceptedFormats}</span>
                </div>
              </div>
            )}
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="flex flex-col gap-3 rounded-lg border border-[#B84A46]/40 bg-[#B84A46]/[0.08] p-4 text-sm text-[#913330] dark:text-[#e18581] sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  strokeWidth={1.6}
                />
                <p className="leading-relaxed">{errorMessage}</p>
              </div>
              {pendingStats && !isBusy && (
                <button
                  type="button"
                  onClick={onRetryAnalyze}
                  className="shrink-0 rounded-md bg-[#B84A46] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[#a33f3b]"
                >
                  {dict.onboarding.retryProfile}
                </button>
              )}
            </div>
          )}

          <div className="flex items-center justify-center gap-2 rounded-md border border-[var(--border)] bg-[var(--bg-surface)] px-4 py-2.5 text-center text-xs text-[var(--text-secondary)]">
            <ShieldCheck
              className="h-4 w-4 shrink-0 text-[#5B9A68]"
              strokeWidth={1.6}
            />
            <span>{dict.privacyBadge}</span>
          </div>

          <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--bg-surface)]">
            <button
              type="button"
              onClick={() => setGuideOpen((prev) => !prev)}
              className="flex w-full items-center justify-between px-4 py-3 text-start text-xs font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-elevated)]/60 sm:text-sm"
              aria-expanded={guideOpen}
            >
              <span>{dict.onboarding.guideToggle}</span>
              {guideOpen ? (
                <ChevronUp
                  className="h-4 w-4 shrink-0 text-[var(--text-secondary)]"
                  strokeWidth={1.6}
                />
              ) : (
                <ChevronDown
                  className="h-4 w-4 shrink-0 text-[var(--text-secondary)]"
                  strokeWidth={1.6}
                />
              )}
            </button>

            {guideOpen && (
              <div className="border-t border-[var(--border)]">
                <div
                  className="flex items-center gap-1 border-b border-[var(--border)] bg-[var(--bg-canvas)]/50 px-3 pt-2"
                  role="tablist"
                >
                  {GUIDE_SOURCE_ORDER.map((sourceKey) => {
                    const isActive = guideSource === sourceKey;
                    return (
                      <button
                        key={sourceKey}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setGuideSource(sourceKey)}
                        className={`border-b-2 px-3 py-2 text-xs font-medium transition ${
                          isActive
                            ? "border-[var(--accent)] text-[var(--text-primary)]"
                            : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        <Ltr>{dict.onboarding.guideSources[sourceKey].label}</Ltr>
                      </button>
                    );
                  })}
                </div>

                <ol className="divide-y divide-[var(--border)]">
                  {activeGuide.steps.map((step, index) => (
                    <li
                      key={step.title}
                      className="flex items-start gap-3 px-4 py-3.5 text-sm"
                    >
                      <Ltr className="flex h-6 w-6 shrink-0 items-center justify-center rounded border border-[var(--border)] bg-[var(--bg-elevated)] font-mono text-xs font-medium text-[var(--accent)] tabular-nums">
                        {formatYear(index + 1)}
                      </Ltr>
                      <div className="space-y-0.5">
                        <p className="font-medium text-[var(--text-primary)]">
                          {step.title}
                        </p>
                        <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                          {step.description}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
