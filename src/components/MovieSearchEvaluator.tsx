"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  Bookmark,
  CheckCircle2,
  Film,
  Loader2,
  Search,
  Star,
  X,
} from "lucide-react";
import { Ltr } from "@/components/BidiText";
import { ViewfinderCorners } from "@/components/CinematicBackground";
import type { Dictionary } from "@/i18n/dictionary";
import {
  formatRating,
  formatYear,
  getRatingSemanticTone,
  type RatingSemanticTone,
} from "@/i18n/format";
import { lookupMovieInLibrary } from "@/lib/taste-filter";
import type {
  ApiErrorResponse,
  LibraryMatchStatus,
  LocalLibraryIndex,
  TmdbSearchResult,
} from "@/types";

interface MovieSearchEvaluatorProps {
  dict: Dictionary;
  libraryIndex: LocalLibraryIndex;
  isEvaluating: boolean;
  isCompact?: boolean;
  activeMatch: LibraryMatchStatus | null;
  activeMovieTitle: string | null;
  onSelectMovie: (result: TmdbSearchResult, match: LibraryMatchStatus) => void;
  onApiError: (error: ApiErrorResponse) => void;
}

const TMDB_POSTER_SMALL = "https://image.tmdb.org/t/p/w92";

function getToneBadge(tone: RatingSemanticTone): string {
  switch (tone) {
    case "positive":
      return "bg-[#5B9A68]/15 text-[#3f754a] dark:text-[#7db989]";
    case "mixed":
      return "bg-[#C9973E]/15 text-[#8f6720] dark:text-[#ddb366]";
    case "risk":
      return "bg-[#B84A46]/15 text-[#913330] dark:text-[#de827f]";
  }
}

export function MovieSearchEvaluator({
  dict,
  libraryIndex,
  isEvaluating,
  isCompact = false,
  activeMatch,
  activeMovieTitle,
  onSelectMovie,
  onApiError,
}: MovieSearchEvaluatorProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<TmdbSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const shouldSearchRef = useRef(false);
  const apiErrorsRef = useRef(dict.apiErrors);
  const onApiErrorRef = useRef(onApiError);

  useEffect(() => {
    apiErrorsRef.current = dict.apiErrors;
    onApiErrorRef.current = onApiError;
  }, [dict.apiErrors, onApiError]);

  useEffect(() => {
    if (!isEvaluating) {
      setStepIndex(0);
      return;
    }
    const stepsCount = dict.search.evaluatingSteps.length;
    if (stepsCount <= 1) return;
    const interval = window.setInterval(() => {
      setStepIndex((prev) => (prev + 1) % stepsCount);
    }, 2200);
    return () => window.clearInterval(interval);
  }, [dict.search.evaluatingSteps.length, isEvaluating]);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  useEffect(() => {
    if (!shouldSearchRef.current) {
      setIsSearching(false);
      return;
    }

    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearchError(null);
      setIsSearching(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsSearching(true);
      setSearchError(null);
      try {
        const res = await fetch(
          `/api/tmdb/search?query=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        const data = (await res.json()) as {
          results?: TmdbSearchResult[];
          error?: ApiErrorResponse["error"];
          message?: string;
        };
        if (!res.ok) {
          const code = data.error ?? "TMDB_ERROR";
          setSearchError(apiErrorsRef.current[code]);
          setResults([]);
          if (code === "MISSING_TMDB_KEY") {
            onApiErrorRef.current({ error: code, message: data.message ?? "" });
          }
          return;
        }
        setResults(Array.isArray(data.results) ? data.results : []);
        if (shouldSearchRef.current) {
          setIsOpen(true);
        }
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        setSearchError(apiErrorsRef.current.TMDB_ERROR);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const handlePick = (item: TmdbSearchResult) => {
    const match = lookupMovieInLibrary(
      libraryIndex,
      item.title,
      item.originalTitle,
      item.releaseYear
    );
    shouldSearchRef.current = false;
    setQuery(item.title);
    setIsOpen(false);
    onSelectMovie(item, match);
  };

  return (
    <section
      className={
        isCompact
          ? "relative"
          : "relative rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-5"
      }
    >
      {!isCompact && (
        <>
          <ViewfinderCorners />
          <div className="mb-3.5 space-y-1">
            <h1 className="text-lg font-semibold tracking-tight text-[var(--text-primary)] sm:text-xl">
              {dict.search.heading}
            </h1>
            <p className="text-xs text-[var(--text-secondary)] sm:text-sm">
              {dict.search.subheading}
            </p>
          </div>
        </>
      )}

      <div ref={containerRef} className="relative">
        <div className="relative flex items-center">
          <Search
            className="pointer-events-none absolute start-3.5 h-4 w-4 text-[var(--text-secondary)]"
            strokeWidth={1.6}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              shouldSearchRef.current = true;
              setQuery(e.target.value);
              setIsOpen(true);
            }}
            onFocus={() => {
              if (results.length > 0 || searchError) setIsOpen(true);
            }}
            placeholder={
              isCompact
                ? dict.search.placeholderCompact
                : dict.search.placeholder
            }
            className={`w-full rounded-md border border-[var(--border)] pe-10 ps-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/75 focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20 ${
              isCompact
                ? "bg-[var(--bg-surface)] py-2.5 shadow-xs"
                : "bg-[var(--bg-canvas)] py-3"
            }`}
            aria-label={dict.search.heading}
            autoComplete="off"
          />
          {isSearching ? (
            <Loader2
              className="absolute end-3.5 h-4 w-4 animate-spin text-[var(--accent)]"
              strokeWidth={1.7}
            />
          ) : query.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                shouldSearchRef.current = false;
                setQuery("");
                setResults([]);
                setSearchError(null);
                setIsOpen(false);
              }}
              className="absolute end-3 rounded p-0.5 text-[var(--text-secondary)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              aria-label={dict.search.clearSearch}
            >
              <X className="h-4 w-4" strokeWidth={1.6} />
            </button>
          ) : null}
        </div>

        {isOpen && query.trim().length >= 2 && (
          <div className="absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] shadow-xl">
            {searchError ? (
              <div className="px-4 py-3 text-xs text-[#B84A46] dark:text-[#de827f]">
                {searchError}
              </div>
            ) : isSearching && results.length === 0 ? (
              <div className="flex items-center gap-2 px-4 py-4 text-xs text-[var(--text-secondary)]">
                <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
                <span>{dict.search.searching}</span>
              </div>
            ) : results.length === 0 ? (
              <div className="px-4 py-4 text-xs text-[var(--text-secondary)]">
                {dict.search.noResults}
              </div>
            ) : (
              <ul className="max-h-96 divide-y divide-[var(--border)] overflow-y-auto">
                {results.map((item) => {
                  const localMatch = lookupMovieInLibrary(
                    libraryIndex,
                    item.title,
                    item.originalTitle,
                    item.releaseYear
                  );

                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => handlePick(item)}
                        disabled={isEvaluating}
                        className="flex w-full items-center gap-3 px-3.5 py-2.5 text-start transition hover:bg-[var(--bg-elevated)] disabled:opacity-60"
                      >
                        <div className="relative h-14 w-10 shrink-0 overflow-hidden rounded border border-[var(--border)] bg-[var(--bg-elevated)]">
                          {item.posterPath ? (
                            <Image
                              src={`${TMDB_POSTER_SMALL}${item.posterPath}`}
                              alt={item.title}
                              fill
                              sizes="40px"
                              className="object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[var(--text-secondary)]">
                              <Film className="h-4 w-4" strokeWidth={1.4} />
                            </div>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <Ltr className="max-w-full truncate text-sm font-medium text-[var(--text-primary)]">
                              {item.title}
                              {item.releaseYear && (
                                <span className="ml-1.5 font-mono text-xs font-normal text-[var(--text-secondary)] tabular-nums">
                                  ({formatYear(item.releaseYear)})
                                </span>
                              )}
                            </Ltr>
                          </div>

                          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px]">
                            {item.voteAverage !== null && (
                              <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
                                <Star
                                  className="h-3 w-3 fill-[#C9973E] text-[#C9973E]"
                                  strokeWidth={1.5}
                                />
                                <Ltr className="font-mono tabular-nums">
                                  {dict.search.tmdbRating}{" "}
                                  {formatRating(item.voteAverage)}
                                </Ltr>
                              </span>
                            )}

                            {localMatch.userRating !== null ? (
                              <span
                                className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-medium ${getToneBadge(
                                  getRatingSemanticTone(localMatch.userRating)
                                )}`}
                              >
                                <CheckCircle2 className="h-3 w-3 shrink-0" />
                                <span>{dict.search.ratedAs}:</span>
                                <Ltr className="font-mono tabular-nums">
                                  ★ {formatRating(localMatch.userRating)}
                                </Ltr>
                              </span>
                            ) : localMatch.isWatched ? (
                              <span className="inline-flex items-center gap-1 rounded bg-[#5B9A68]/15 px-1.5 py-0.5 font-medium text-[#3f754a] dark:text-[#7db989]">
                                <CheckCircle2 className="h-3 w-3 shrink-0" />
                                <span>{dict.search.alreadyWatched}</span>
                              </span>
                            ) : null}

                            {localMatch.isWatchlisted && (
                              <span className="inline-flex items-center gap-1 rounded bg-[var(--accent)]/15 px-1.5 py-0.5 font-medium text-[var(--accent)]">
                                <Bookmark className="h-3 w-3 shrink-0" />
                                <span>{dict.search.onWatchlist}</span>
                              </span>
                            )}
                          </div>
                        </div>

                        <span className="hidden shrink-0 rounded border border-[var(--border)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] sm:inline">
                          {dict.search.evaluateNow}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>

      {(!isCompact || isEvaluating) &&
        activeMovieTitle &&
        activeMatch &&
        (activeMatch.isWatched || activeMatch.isWatchlisted) && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <span className="font-medium text-[var(--text-secondary)]">
              <Ltr>{activeMovieTitle}</Ltr>:
            </span>
            {activeMatch.userRating !== null ? (
              <span
                className={`inline-flex items-center gap-1 rounded border border-[var(--border)] px-2 py-0.5 font-medium ${getToneBadge(
                  getRatingSemanticTone(activeMatch.userRating)
                )}`}
              >
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {dict.search.alreadyWatched} · {dict.search.ratedAs}
                </span>
                <Ltr className="font-mono tabular-nums">
                  ★ {formatRating(activeMatch.userRating)}
                </Ltr>
              </span>
            ) : activeMatch.isWatched ? (
              <span className="inline-flex items-center gap-1 rounded bg-[#5B9A68]/12 px-2 py-0.5 font-medium text-[#3f754a] dark:text-[#7db989]">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span>{dict.search.alreadyWatched}</span>
              </span>
            ) : null}
            {activeMatch.isWatchlisted && (
              <span className="inline-flex items-center gap-1 rounded bg-[var(--accent)]/12 px-2 py-0.5 font-medium text-[var(--accent)]">
                <Bookmark className="h-3.5 w-3.5 shrink-0" />
                <span>{dict.search.onWatchlist}</span>
              </span>
            )}
          </div>
        )}

      {isEvaluating && (
        <div className="mt-5 space-y-4 rounded-lg border border-[var(--border)] bg-[var(--bg-canvas)]/70 p-4">
          <div className="flex items-center gap-2.5 text-sm font-medium text-[var(--text-primary)]">
            <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
            <span>{dict.search.evaluating}</span>
          </div>
          <p className="text-xs text-[var(--text-secondary)]">
            {dict.search.evaluatingSteps[stepIndex] ?? dict.search.evaluatingHint}
          </p>
          <div className="flex gap-4">
            <div className="skeleton-shimmer aspect-[2/3] w-20 shrink-0 rounded bg-gradient-to-r from-[var(--bg-surface)] via-[var(--bg-elevated)] to-[var(--bg-surface)]" />
            <div className="flex-1 space-y-2.5 py-1">
              <div className="skeleton-shimmer h-5 w-2/3 rounded bg-gradient-to-r from-[var(--bg-surface)] via-[var(--bg-elevated)] to-[var(--bg-surface)]" />
              <div className="skeleton-shimmer h-4 w-full rounded bg-gradient-to-r from-[var(--bg-surface)] via-[var(--bg-elevated)] to-[var(--bg-surface)]" />
              <div className="skeleton-shimmer h-4 w-4/5 rounded bg-gradient-to-r from-[var(--bg-surface)] via-[var(--bg-elevated)] to-[var(--bg-surface)]" />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
