"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import {
  AlertTriangle,
  Bookmark,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Copy,
  Film,
  History,
  Star,
} from "lucide-react";
import { Ltr } from "@/components/BidiText";
import { ViewfinderCorners } from "@/components/CinematicBackground";
import type { Dictionary } from "@/i18n/dictionary";
import {
  formatRating,
  formatRuntime,
  formatScore,
  formatYear,
  getRatingSemanticTone,
  type RatingSemanticTone,
} from "@/i18n/format";
import type {
  EvaluationVerdict,
  Lang,
  LibraryMatchStatus,
  MovieEvaluation,
  TmdbMovieDetails,
} from "@/types";

interface VerdictCardProps {
  movie: TmdbMovieDetails;
  evaluation: MovieEvaluation;
  matchStatus: LibraryMatchStatus | null;
  dict: Dictionary;
  lang: Lang;
  evaluationLang?: Lang;
}

const TMDB_POSTER_URL = "https://image.tmdb.org/t/p/w342";
const TMDB_BACKDROP_URL = "https://image.tmdb.org/t/p/w1280";

function getVerdictTheme(verdict: EvaluationVerdict): {
  bar: string;
  pill: string;
  scoreText: string;
} {
  switch (verdict) {
    case "strong_match":
      return {
        bar: "bg-[#5B9A68]",
        pill: "border-[#5B9A68]/35 bg-[#5B9A68]/12 text-[#3f754a] dark:text-[#7db989]",
        scoreText: "text-[#427a4d] dark:text-[#7db989]",
      };
    case "worth_watching":
      return {
        bar: "bg-[#5B9A68]",
        pill: "border-[#5B9A68]/30 bg-[#5B9A68]/10 text-[#3f754a] dark:text-[#7db989]",
        scoreText: "text-[#427a4d] dark:text-[#7db989]",
      };
    case "mixed_risk":
      return {
        bar: "bg-[#C9973E]",
        pill: "border-[#C9973E]/35 bg-[#C9973E]/12 text-[#8f6720] dark:text-[#ddb366]",
        scoreText: "text-[#8f6720] dark:text-[#ddb366]",
      };
    case "likely_skip":
      return {
        bar: "bg-[#B84A46]",
        pill: "border-[#B84A46]/35 bg-[#B84A46]/12 text-[#913330] dark:text-[#de827f]",
        scoreText: "text-[#913330] dark:text-[#de827f]",
      };
  }
}

function getRatingBadgeClasses(tone: RatingSemanticTone): string {
  switch (tone) {
    case "positive":
      return "border-[#5B9A68]/30 bg-[#5B9A68]/12 text-[#3f754a] dark:text-[#7db989]";
    case "mixed":
      return "border-[#C9973E]/35 bg-[#C9973E]/12 text-[#8f6720] dark:text-[#ddb366]";
    case "risk":
      return "border-[#B84A46]/35 bg-[#B84A46]/12 text-[#913330] dark:text-[#de827f]";
  }
}

export function VerdictCard({
  movie,
  evaluation,
  matchStatus,
  dict,
  lang,
  evaluationLang,
}: VerdictCardProps) {
  const [copied, setCopied] = useState(false);
  const posterCardRef = useRef<HTMLDivElement>(null);
  const posterSheenRef = useRef<HTMLDivElement>(null);
  const theme = getVerdictTheme(evaluation.verdict);
  const clamped = Math.max(0, Math.min(100, evaluation.compatibilityScore));
  const effectiveEvalDir = (evaluationLang ?? lang) === "ar" ? "rtl" : "ltr";
  const comparisonGridCols =
    evaluation.historyComparisons.length === 2
      ? "grid-cols-1 md:grid-cols-2"
      : "grid-cols-1 md:grid-cols-3";

  const handlePosterMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    if (posterCardRef.current) {
      posterCardRef.current.style.transform = `rotateY(${x * 16}deg) rotateX(${-y * 14}deg) scale(1.03)`;
    }
    if (posterSheenRef.current) {
      posterSheenRef.current.style.transform = `translateX(${x * 18}%) translateY(${y * 12}%)`;
    }
  };

  const handlePosterLeave = () => {
    if (posterCardRef.current) {
      posterCardRef.current.style.transform =
        "rotateY(0deg) rotateX(0deg) scale(1)";
    }
    if (posterSheenRef.current) {
      posterSheenRef.current.style.transform = "translateX(0%) translateY(0%)";
    }
  };

  const handleCopy = async () => {
    const lines = [
      `${dict.appName} — ${movie.title}${movie.releaseYear ? ` (${formatYear(movie.releaseYear)})` : ""}`,
      `${dict.verdict.compatibilityScore}: ${formatScore(evaluation.compatibilityScore)} / 100 — ${dict.verdict.verdictLabels[evaluation.verdict]}`,
      evaluation.headline,
      "",
      `${dict.verdict.whyItMatches}:`,
      ...evaluation.whyItMatches.map((b) => `- ${b}`),
      "",
      `${dict.verdict.potentialDealbreakers}:`,
      ...evaluation.potentialDealbreakers.map((b) => `- ${b}`),
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors in restricted browsers
    }
  };

  return (
    <article className="flex flex-col gap-5">
      {/* Cinematic Backdrop Hero with 21:9 Banner & Ticket-Stub Divider */}
      <div className="relative overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] shadow-sm dark:shadow-[0_14px_40px_-20px_rgba(0,0,0,0.7)]">
        {/* 21:9 Widescreen Cinema Banner */}
        <div className="relative h-28 w-full overflow-hidden sm:h-36 md:h-44">
          {movie.backdropPath ? (
            <>
              <Image
                src={`${TMDB_BACKDROP_URL}${movie.backdropPath}`}
                alt=""
                fill
                sizes="(max-width: 1152px) 100vw, 1152px"
                className="object-cover object-center opacity-90"
                priority
              />
              <div
                className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/20 via-[#FDFBF7]/30 to-[#FDFBF7] dark:from-black/25 dark:via-[#151513]/45 dark:to-[#151513]"
                aria-hidden="true"
              />
            </>
          ) : (
            <div
              className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#ECE8DE] via-[#E2DFD7]/60 to-[#FDFBF7] dark:from-[#1D1C19] dark:via-[#181714] dark:to-[#151513]"
              aria-hidden="true"
            />
          )}
          <span
            dir="ltr"
            className="pointer-events-none absolute end-4 top-3 z-10 rounded bg-black/45 px-2 py-0.5 font-mono text-[11px] font-medium text-white/90 tabular-nums"
            aria-hidden="true"
          >
            21:9 • 35mm
          </span>
        </div>

        <ViewfinderCorners />

        {/* Upper Zone: Floating Poster + Metadata + Score Block */}
        <div className="relative z-10 -mt-12 grid grid-cols-1 gap-5 px-5 pb-5 sm:-mt-16 sm:px-7 md:grid-cols-[auto_1fr_auto] md:items-end md:gap-7">
          {/* Zone 1: Crisp 2:3 Poster with 3D Hover Tilt & Sheen */}
          <div
            className="poster-tilt-wrap shrink-0 justify-self-start"
            onMouseMove={handlePosterMove}
            onMouseLeave={handlePosterLeave}
          >
            <div
              ref={posterCardRef}
              className="poster-tilt relative aspect-[2/3] w-24 overflow-hidden rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] shadow-lg sm:w-32 md:w-36"
            >
              {movie.posterPath ? (
                <Image
                  src={`${TMDB_POSTER_URL}${movie.posterPath}`}
                  alt={movie.title}
                  fill
                  sizes="(max-width: 640px) 96px, (max-width: 768px) 128px, 144px"
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-[var(--text-secondary)]">
                  <Film className="h-7 w-7" strokeWidth={1.4} />
                  <span className="text-[11px]">No poster</span>
                </div>
              )}
              <div
                ref={posterSheenRef}
                className="poster-sheen pointer-events-none absolute inset-0"
                aria-hidden="true"
              />
            </div>
          </div>

          {/* Zone 2: Badges, Title & Core Metadata */}
          <div className="flex min-w-0 flex-col gap-3 md:pb-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded border px-2.5 py-0.5 text-xs font-semibold ${theme.pill}`}
              >
                {dict.verdict.verdictLabels[evaluation.verdict]}
              </span>

              {matchStatus?.userRating !== null &&
                matchStatus?.userRating !== undefined && (
                  <span
                    className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-xs font-medium ${getRatingBadgeClasses(
                      getRatingSemanticTone(matchStatus.userRating)
                    )}`}
                  >
                    <CheckCircle2 className="h-3 w-3 shrink-0" />
                    <span>{dict.search.ratedAs}:</span>
                    <Ltr className="font-mono tabular-nums">
                      ★ {formatRating(matchStatus.userRating)}
                    </Ltr>
                  </span>
                )}

              {matchStatus?.isWatched && matchStatus.userRating === null && (
                <span className="inline-flex items-center gap-1 rounded border border-[#5B9A68]/30 bg-[#5B9A68]/10 px-2 py-0.5 text-xs font-medium text-[#3f754a] dark:text-[#7db989]">
                  <CheckCircle2 className="h-3 w-3 shrink-0" />
                  <span>{dict.search.alreadyWatched}</span>
                </span>
              )}

              {matchStatus?.isWatchlisted && (
                <span className="inline-flex items-center gap-1 rounded border border-[var(--accent)]/35 bg-[var(--accent)]/10 px-2 py-0.5 text-xs font-medium text-[var(--accent)]">
                  <Bookmark className="h-3 w-3 shrink-0" />
                  <span>{dict.search.onWatchlist}</span>
                </span>
              )}
            </div>

            <div className="space-y-1.5">
              <h2 className="text-2xl font-bold leading-tight tracking-tight text-[var(--text-primary)] sm:text-3xl">
                <Ltr>
                  {movie.title}
                  {movie.releaseYear && (
                    <span className="ml-2.5 align-baseline font-mono text-lg font-normal text-[var(--text-secondary)] tabular-nums">
                      {formatYear(movie.releaseYear)}
                    </span>
                  )}
                </Ltr>
              </h2>

              <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-xs text-[var(--text-secondary)]">
                {movie.runtime && (
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
                    <span className="font-mono tabular-nums">
                      {formatRuntime(movie.runtime, lang)}
                    </span>
                  </span>
                )}
                {movie.voteAverage !== null && (
                  <span className="inline-flex items-center gap-1.5">
                    <Star
                      className="h-3.5 w-3.5 shrink-0 fill-[#C9973E] text-[#C9973E]"
                      strokeWidth={1.5}
                    />
                    <Ltr className="font-mono tabular-nums">
                      {formatRating(movie.voteAverage)} / 10
                    </Ltr>
                  </span>
                )}
                {movie.genres.length > 0 && (
                  <span>
                    <Ltr>{movie.genres.join(" · ")}</Ltr>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Zone 3: Editorial Typographic Score Block */}
          <div className="flex flex-row items-end justify-between gap-5 border-t border-[var(--border)] pt-4 md:min-w-[168px] md:flex-col md:items-end md:justify-end md:border-s md:border-t-0 md:pb-1 md:ps-7 md:pt-0">
            <div className="flex flex-col items-start gap-2 md:w-full md:items-end">
              <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                {dict.verdict.compatibilityScore}
              </span>
              <Ltr className="font-mono tabular-nums leading-none">
                <span
                  className={`text-5xl font-semibold tracking-tight sm:text-6xl ${theme.scoreText}`}
                >
                  {formatScore(clamped)}
                </span>
                <span className="ms-1.5 text-sm font-normal text-[var(--text-secondary)]">
                  / 100
                </span>
              </Ltr>
              <div
                dir="ltr"
                className="h-[3px] w-36 overflow-hidden rounded-full bg-[var(--border)] md:w-full"
                aria-hidden="true"
              >
                <div
                  className={`h-full transition-all duration-500 ${theme.bar}`}
                  style={{ width: `${clamped}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--bg-canvas)]/80 px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-elevated)] md:w-full"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-[#5B9A68]" />
              ) : (
                <Copy className="h-3.5 w-3.5" strokeWidth={1.6} />
              )}
              <span>{copied ? dict.verdict.copied : dict.verdict.copyVerdict}</span>
            </button>
          </div>
        </div>

        {/* Ticket-Stub Perforated Divider */}
        <div className="relative z-10 flex items-center py-1" aria-hidden="true">
          <span className="ticket-notch pointer-events-none absolute -start-[8px] top-1/2 -translate-y-1/2" />
          <div className="w-full border-t border-dashed border-[var(--border)]" />
          <span className="ticket-notch pointer-events-none absolute -end-[8px] top-1/2 -translate-y-1/2" />
        </div>

        {/* Lower Zone: Editorial Verdict Headline + Credits */}
        <div className="relative z-10 space-y-3.5 px-5 pb-5 pt-4 sm:px-7 sm:pb-6">
          <p
            dir={effectiveEvalDir}
            className="max-w-3xl text-start text-base font-medium leading-relaxed text-[var(--text-primary)] sm:text-[17px]"
          >
            {evaluation.headline}
          </p>

          {(movie.directors.length > 0 || movie.cast.length > 0) && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {movie.directors.length > 0 && (
                <div className="inline-flex items-center gap-1.5 rounded border border-[var(--border)] bg-[var(--bg-canvas)]/70 px-2.5 py-1">
                  <span className="text-[var(--text-secondary)]">
                    {dict.verdict.director}
                  </span>
                  <Ltr className="font-medium text-[var(--text-primary)]">
                    {movie.directors.join(", ")}
                  </Ltr>
                </div>
              )}
              {movie.cast.slice(0, 4).map((member) => (
                <span
                  key={member.name}
                  className="rounded border border-[var(--border)] bg-[var(--bg-canvas)]/55 px-2.5 py-1 text-[var(--text-secondary)]"
                >
                  <Ltr>{member.name}</Ltr>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Why It Matches vs Potential Dealbreakers */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="space-y-3 rounded-lg border border-[#5B9A68]/30 bg-gradient-to-b from-[#5B9A68]/[0.06] via-[#5B9A68]/[0.03] to-[var(--bg-surface)] p-5 dark:border-[#5B9A68]/35 dark:from-[#5B9A68]/[0.11] dark:via-[#5B9A68]/[0.055] dark:to-[#151513]">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#3f754a] dark:text-[#7db989]">
            <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.7} />
            <h3>{dict.verdict.whyItMatches}</h3>
          </div>
          <ul
            dir={effectiveEvalDir}
            className="space-y-2.5 text-start text-sm leading-relaxed text-[var(--text-primary)]"
          >
            {evaluation.whyItMatches.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#5B9A68]" />
                <span className="min-w-0 flex-1">{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-3 rounded-lg border border-[#B84A46]/30 bg-gradient-to-b from-[#B84A46]/[0.06] via-[#B84A46]/[0.03] to-[var(--bg-surface)] p-5 dark:border-[#B84A46]/35 dark:from-[#B84A46]/[0.11] dark:via-[#B84A46]/[0.055] dark:to-[#151513]">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#913330] dark:text-[#de827f]">
            <AlertTriangle className="h-4 w-4 shrink-0" strokeWidth={1.7} />
            <h3>{dict.verdict.potentialDealbreakers}</h3>
          </div>
          {evaluation.potentialDealbreakers.length === 0 ? (
            <p className="text-xs text-[var(--text-secondary)]">
              {dict.verdict.noDealbreakersNote}
            </p>
          ) : (
            <ul
              dir={effectiveEvalDir}
              className="space-y-2.5 text-start text-sm leading-relaxed text-[var(--text-primary)]"
            >
              {evaluation.potentialDealbreakers.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#B84A46]" />
                  <span className="min-w-0 flex-1">{item}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Compared to Your History */}
      <section className="space-y-3.5 rounded-lg border border-[var(--border)] bg-gradient-to-b from-[var(--bg-surface)] to-[var(--bg-canvas)]/60 p-5 dark:from-[#171715] dark:to-[#121210]">
        <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
          <History
            className="h-4 w-4 shrink-0 text-[var(--accent)]"
            strokeWidth={1.6}
          />
          <h3>{dict.verdict.historyComparisons}</h3>
        </div>
        {evaluation.historyComparisons.length === 0 ? (
          <p className="text-xs text-[var(--text-secondary)]">
            {dict.verdict.noComparisonsNote}
          </p>
        ) : (
          <div className={`grid gap-4 ${comparisonGridCols}`}>
            {evaluation.historyComparisons.map((comp, idx) => {
              const tone: RatingSemanticTone | null =
                comp.userRating !== null
                  ? getRatingSemanticTone(comp.userRating)
                  : null;
              return (
                <div
                  key={`${comp.title}-${idx}`}
                  className="flex flex-col justify-between gap-2.5 rounded-md border border-[var(--border)] bg-[var(--bg-surface)]/85 p-4 dark:bg-[#1B1A17]/80"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="min-w-0 flex-1 text-start text-sm font-semibold leading-snug text-[var(--text-primary)]">
                      <Ltr>
                        {comp.title}
                        {comp.year && (
                          <span className="ms-1 font-mono text-xs font-normal text-[var(--text-secondary)] tabular-nums">
                            ({formatYear(comp.year)})
                          </span>
                        )}
                      </Ltr>
                    </span>
                    {comp.userRating !== null && tone && (
                      <Ltr
                        className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums ${getRatingBadgeClasses(
                          tone
                        )}`}
                      >
                        ★ {formatRating(comp.userRating)}
                      </Ltr>
                    )}
                  </div>
                  <p
                    dir={effectiveEvalDir}
                    className="text-start text-xs leading-relaxed text-[var(--text-secondary)]"
                  >
                    {comp.comparison}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Best Mood Editorial Callout */}
      {evaluation.bestMoodToWatch && (
        <div className="flex items-start gap-3 rounded-lg border border-[#C9973E]/25 bg-gradient-to-l from-[#C9973E]/[0.055] via-[var(--bg-surface)] to-[var(--bg-surface)] px-5 py-4 text-sm leading-relaxed text-[var(--text-secondary)] dark:border-[#C9973E]/30 dark:from-[#C9973E]/[0.09] dark:via-[#161513] dark:to-[#151513]">
          <Compass
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]"
            strokeWidth={1.6}
          />
          <p>
            <strong className="font-semibold text-[var(--text-primary)]">
              {dict.verdict.bestMoodToWatch}:
            </strong>{" "}
            <span dir={effectiveEvalDir}>{evaluation.bestMoodToWatch}</span>
          </p>
        </div>
      )}
    </article>
  );
}
