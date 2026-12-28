"use client";

import { useState } from "react";
import {
  BarChart3,
  Bookmark,
  Fingerprint,
  Heart,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Target,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { Ltr } from "@/components/BidiText";
import { RatingDistributionChart } from "@/components/RatingDistributionChart";
import type { Dictionary } from "@/i18n/dictionary";
import {
  formatAverage,
  formatInt,
  formatRating,
  formatYear,
  getRatingSemanticTone,
  type RatingSemanticTone,
} from "@/i18n/format";
import type {
  ConfidenceLevel,
  Lang,
  LocalStats,
  TasteProfile,
} from "@/types";

interface TasteProfilePanelProps {
  profile: TasteProfile;
  localStats: LocalStats;
  sourceFileName: string;
  dict: Dictionary;
  lang: Lang;
  isRegenerating: boolean;
  onRegenerateForLang: () => void;
}

function getConfidenceStyle(level: ConfidenceLevel): string {
  switch (level) {
    case "high":
      return "border-[#5B9A68]/35 bg-[#5B9A68]/12 text-[#3f754a] dark:text-[#7db989]";
    case "medium":
      return "border-[#C9973E]/35 bg-[#C9973E]/12 text-[#8f6720] dark:text-[#ddb366]";
    case "low":
      return "border-[#B84A46]/35 bg-[#B84A46]/12 text-[#913330] dark:text-[#de827f]";
  }
}

function getToneClasses(tone: RatingSemanticTone): string {
  switch (tone) {
    case "positive":
      return "border-[#5B9A68]/30 bg-[#5B9A68]/12 text-[#3f754a] dark:text-[#7db989]";
    case "mixed":
      return "border-[#C9973E]/35 bg-[#C9973E]/12 text-[#8f6720] dark:text-[#ddb366]";
    case "risk":
      return "border-[#B84A46]/35 bg-[#B84A46]/12 text-[#913330] dark:text-[#de827f]";
  }
}

export function TasteProfilePanel({
  profile,
  localStats,
  sourceFileName,
  dict,
  lang,
  isRegenerating,
  onRegenerateForLang,
}: TasteProfilePanelProps) {
  const [activeTab, setActiveTab] = useState<"dna" | "stats">("dna");
  const isLanguageMismatch = profile.lang !== lang;
  const maxDecadeCount = Math.max(
    1,
    ...localStats.decadeBreakdown.map((d) => d.count)
  );
  const effectiveDir = profile.lang === "ar" ? "rtl" : "ltr";
  const sourceType = localStats.sourceType ?? "letterboxd";
  const isBinaryOnly =
    sourceType === "google_takeout" && localStats.totalRated === 0;
  const thumbsUpCount = localStats.thumbsUpCount ?? 0;
  const thumbsDownCount = localStats.thumbsDownCount ?? 0;
  const totalBinary = thumbsUpCount + thumbsDownCount;
  const thumbsUpPct =
    totalBinary > 0 ? Math.round((thumbsUpCount / totalBinary) * 100) : 0;
  const thumbsDownPct = totalBinary > 0 ? 100 - thumbsUpPct : 0;

  return (
    <section className="overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--bg-surface)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
            {dict.profile.heading}
          </h2>
          <span
            className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium ${getConfidenceStyle(
              profile.confidenceLevel
            )}`}
          >
            {dict.profile.confidenceLabel}:{" "}
            {dict.profile.confidenceLevels[profile.confidenceLevel]}
          </span>
        </div>

        <div
          className="inline-flex rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] p-0.5"
          role="tablist"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "dna"}
            onClick={() => setActiveTab("dna")}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition ${
              activeTab === "dna"
                ? "bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Fingerprint className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>{dict.profile.tabDna}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "stats"}
            onClick={() => setActiveTab("stats")}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition ${
              activeTab === "stats"
                ? "bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>{dict.profile.tabStats}</span>
          </button>
        </div>
      </div>

      {isLanguageMismatch && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C9973E]/25 bg-[#C9973E]/10 px-5 py-2.5 text-xs text-[#8f6720] dark:text-[#ddb366]">
          {isRegenerating ? (
            <div className="flex items-center gap-2">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent)]" />
              <span>{dict.profile.regenerating}</span>
            </div>
          ) : (
            <>
              <span>{dict.profile.languageMismatchNotice}</span>
              <button
                type="button"
                onClick={onRegenerateForLang}
                className="inline-flex items-center gap-1.5 rounded bg-[var(--accent)] px-3 py-1 text-xs font-medium text-white transition hover:bg-[var(--accent-hover)]"
              >
                <RefreshCw className="h-3 w-3" />
                <span>{dict.profile.regenerateInLang}</span>
              </button>
            </>
          )}
        </div>
      )}

      {activeTab === "dna" ? (
        <div dir={effectiveDir} className="space-y-6 p-5 text-start sm:p-6">
          <div className="space-y-2 border-b border-[var(--border)] pb-5">
            <p className="max-w-4xl text-base leading-relaxed text-[var(--text-primary)] sm:text-[17px]">
              {profile.summary}
            </p>
            {profile.confidenceReason && (
              <p className="text-xs text-[var(--text-secondary)]">
                {profile.confidenceReason}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-3 rounded-lg border border-[var(--border)] border-s-2 border-s-[#5B9A68] bg-[#5B9A68]/[0.05] p-4 sm:p-5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#3f754a] dark:text-[#7db989]">
                <Target className="h-4 w-4 shrink-0" strokeWidth={1.6} />
                <h3>{dict.profile.corePreferences}</h3>
              </div>
              <ul className="space-y-2 text-sm leading-relaxed text-[var(--text-primary)]">
                {profile.corePreferences.map((pref, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#5B9A68]" />
                    <span className="min-w-0 flex-1">{pref}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3 rounded-lg border border-[var(--border)] border-s-2 border-s-[#B84A46] bg-[#B84A46]/[0.05] p-4 sm:p-5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#913330] dark:text-[#de827f]">
                <ShieldAlert className="h-4 w-4 shrink-0" strokeWidth={1.6} />
                <h3>{dict.profile.dealbreakers}</h3>
              </div>
              <ul className="space-y-2 text-sm leading-relaxed text-[var(--text-primary)]">
                {profile.dealbreakers.map((item, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#B84A46]" />
                    <span className="min-w-0 flex-1">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {profile.emotionalDrivers.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)]">
                <Heart
                  className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]"
                  strokeWidth={1.6}
                />
                <h3>{dict.profile.emotionalDrivers}</h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {profile.emotionalDrivers.map((driver, i) => (
                  <span
                    key={i}
                    className="rounded border border-[var(--border)] bg-[var(--bg-canvas)]/70 px-3 py-1.5 text-xs text-[var(--text-primary)]"
                  >
                    {driver}
                  </span>
                ))}
              </div>
            </div>
          )}

          {profile.signatureFilms.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)]">
                <Bookmark className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
                <h3>{dict.profile.signatureFilms}</h3>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {profile.signatureFilms.map((film, idx) => {
                  const tone: RatingSemanticTone =
                    film.rating !== null
                      ? getRatingSemanticTone(film.rating)
                      : film.role === "low"
                        ? "risk"
                        : "positive";
                  return (
                    <div
                      key={`${film.title}-${idx}`}
                      className="flex flex-col justify-between gap-2 rounded-md border border-[var(--border)] bg-[var(--bg-canvas)]/70 p-3.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <span className="min-w-0 flex-1 text-start text-sm font-semibold leading-snug text-[var(--text-primary)]">
                          <Ltr>
                            {film.title}
                            {film.year && (
                              <span className="ms-1 font-mono text-xs font-normal text-[var(--text-secondary)] tabular-nums">
                                ({formatYear(film.year)})
                              </span>
                            )}
                          </Ltr>
                        </span>
                        <span
                          className={`shrink-0 rounded border px-1.5 py-0.5 text-[11px] font-medium ${getToneClasses(
                            tone
                          )}`}
                        >
                          {film.rating !== null ? (
                            <Ltr className="font-mono tabular-nums">
                              ★ {formatRating(film.rating)}
                            </Ltr>
                          ) : film.role === "low" ? (
                            dict.profile.signatureLow
                          ) : (
                            dict.profile.signatureHigh
                          )}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                        {film.reason}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6 p-5 sm:p-6">
          {isBinaryOnly ? (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <StatTile
                  label={dict.profile.stats.totalWatched}
                  value={formatInt(localStats.totalWatched)}
                />
                <StatTile
                  label={dict.profile.stats.thumbsUp}
                  value={formatInt(thumbsUpCount)}
                />
                <StatTile
                  label={dict.profile.stats.thumbsDown}
                  value={formatInt(thumbsDownCount)}
                />
              </div>

              <div className="space-y-3 rounded-md border border-[var(--border)] bg-[var(--bg-canvas)]/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[var(--text-secondary)]">
                    {dict.profile.stats.binaryFeedbackTitle}
                  </span>
                  <div className="flex items-center gap-3 font-mono tabular-nums">
                    <span className="inline-flex items-center gap-1 text-[#3f754a] dark:text-[#7db989]">
                      <ThumbsUp className="h-3.5 w-3.5" strokeWidth={1.6} />
                      <Ltr>
                        {formatInt(thumbsUpCount)} ({thumbsUpPct}%)
                      </Ltr>
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#913330] dark:text-[#de827f]">
                      <ThumbsDown className="h-3.5 w-3.5" strokeWidth={1.6} />
                      <Ltr>
                        {formatInt(thumbsDownCount)} ({thumbsDownPct}%)
                      </Ltr>
                    </span>
                  </div>
                </div>
                <div
                  dir="ltr"
                  className="flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]"
                >
                  {totalBinary > 0 && (
                    <>
                      <div
                        className="h-full bg-[#5B9A68] transition-all duration-300"
                        style={{ width: `${thumbsUpPct}%` }}
                      />
                      <div
                        className="h-full bg-[#B84A46] transition-all duration-300"
                        style={{ width: `${thumbsDownPct}%` }}
                      />
                    </>
                  )}
                </div>
                <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
                  {dict.profile.stats.binaryOnlyNote}
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <StatTile
                  label={dict.profile.stats.totalWatched}
                  value={formatInt(localStats.totalWatched)}
                />
                <StatTile
                  label={dict.profile.stats.totalRated}
                  value={formatInt(localStats.totalRated)}
                />
                <StatTile
                  label={dict.profile.stats.averageRating}
                  value={
                    localStats.averageRating !== null
                      ? formatAverage(localStats.averageRating)
                      : "—"
                  }
                />
                <StatTile
                  label={dict.profile.stats.reviews}
                  value={formatInt(localStats.reviewCount)}
                />
              </div>

              <div className="flex flex-wrap gap-2.5 text-xs text-[var(--text-secondary)]">
                <span className="rounded border border-[var(--border)] bg-[var(--bg-canvas)]/70 px-3 py-1.5">
                  {dict.profile.stats.rewatches}:{" "}
                  <Ltr className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                    {formatInt(localStats.rewatchCount)}
                  </Ltr>
                </span>
                <span className="rounded border border-[var(--border)] bg-[var(--bg-canvas)]/70 px-3 py-1.5">
                  {dict.profile.stats.likes}:{" "}
                  <Ltr className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                    {formatInt(localStats.likesCount)}
                  </Ltr>
                </span>
                <span className="rounded border border-[var(--border)] bg-[var(--bg-canvas)]/70 px-3 py-1.5">
                  {dict.profile.stats.watchlist}:{" "}
                  <Ltr className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                    {formatInt(localStats.watchlistCount)}
                  </Ltr>
                </span>
              </div>

              <RatingDistributionChart
                distribution={localStats.ratingDistribution}
                dict={dict}
              />
            </>
          )}

          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-[var(--text-secondary)]">
              {dict.profile.stats.decadeBreakdown}
            </h3>
            {localStats.decadeBreakdown.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">
                {dict.profile.stats.noDecadeData}
              </p>
            ) : (
              <div className="space-y-2.5">
                {localStats.decadeBreakdown.map((decade) => {
                  const pct = Math.max(
                    3,
                    Math.round((decade.count / maxDecadeCount) * 100)
                  );
                  return (
                    <div
                      key={decade.decade}
                      className="grid grid-cols-[58px_1fr_auto] items-center gap-3 text-xs"
                    >
                      <Ltr className="font-mono font-medium text-[var(--text-primary)] tabular-nums">
                        {decade.decade}
                      </Ltr>
                      <div className="h-[5px] overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                        <div
                          className="h-full rounded-full bg-[var(--accent)]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <Ltr className="min-w-[92px] text-end font-mono text-[var(--text-secondary)] tabular-nums">
                        {formatInt(decade.count)}
                        {decade.avgRating !== null
                          ? ` · ★${formatRating(decade.avgRating)}`
                          : ""}
                      </Ltr>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3.5 text-[11px] text-[var(--text-secondary)]">
            <span>
              {dict.profile.stats.sourceLabel}:{" "}
              <Ltr className="font-mono font-medium text-[var(--text-primary)]">
                {sourceFileName}
              </Ltr>
            </span>
            <span className="inline-flex items-center rounded border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[10.5px] font-medium text-[var(--text-primary)]">
              <Ltr>{dict.profile.stats.sources[sourceType]}</Ltr>
            </span>
          </div>
        </div>
      )}
    </section>
  );
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-[var(--border)] bg-[var(--bg-canvas)]/70 px-3.5 py-3">
      <p className="truncate text-[11px] text-[var(--text-secondary)]">
        {label}
      </p>
      <Ltr className="mt-1.5 font-mono text-2xl font-semibold text-[var(--text-primary)] tabular-nums">
        {value}
      </Ltr>
    </div>
  );
}
