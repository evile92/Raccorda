"use client";

import Image from "next/image";
import { Clock, Film, Trash2 } from "lucide-react";
import { Ltr } from "@/components/BidiText";
import type { Dictionary } from "@/i18n/dictionary";
import {
  formatDate,
  formatScore,
  formatYear,
} from "@/i18n/format";
import type { EvaluationVerdict, Lang, SavedEvaluation } from "@/types";

interface EvaluationHistoryProps {
  items: SavedEvaluation[];
  activeId: string | null;
  dict: Dictionary;
  lang: Lang;
  onSelect: (item: SavedEvaluation) => void;
  onRemove: (id: string) => void;
  onClearAll: () => void;
}

const TMDB_POSTER_SMALL = "https://image.tmdb.org/t/p/w92";

function getScoreBadgeClass(verdict: EvaluationVerdict): string {
  switch (verdict) {
    case "strong_match":
    case "worth_watching":
      return "border-[#5B9A68]/30 bg-[#5B9A68]/12 text-[#3f754a] dark:text-[#7db989]";
    case "mixed_risk":
      return "border-[#C9973E]/35 bg-[#C9973E]/12 text-[#8f6720] dark:text-[#ddb366]";
    case "likely_skip":
      return "border-[#B84A46]/35 bg-[#B84A46]/12 text-[#913330] dark:text-[#de827f]";
  }
}

export function EvaluationHistory({
  items,
  activeId,
  dict,
  lang,
  onSelect,
  onRemove,
  onClearAll,
}: EvaluationHistoryProps) {
  return (
    <section className="overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--bg-surface)]">
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] px-5 py-4">
        <div className="flex items-center gap-2.5">
          <Clock
            className="h-4 w-4 shrink-0 text-[var(--accent)]"
            strokeWidth={1.6}
          />
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            {dict.history.heading}
          </h2>
          {items.length > 0 && (
            <Ltr className="rounded bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--text-secondary)] tabular-nums">
              {formatYear(items.length)}
            </Ltr>
          )}
        </div>
        {items.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="text-xs font-medium text-[var(--text-secondary)] transition hover:text-[#B84A46]"
          >
            {dict.history.clearAll}
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="px-6 py-12 text-center text-sm text-[var(--text-secondary)]">
          {dict.history.empty}
        </div>
      ) : (
        <ul className="divide-y divide-[var(--border)]">
          {items.map((item) => {
            const isSelected = activeId === item.id;
            return (
              <li
                key={item.id}
                className={`flex items-center gap-3 px-4 py-3 transition sm:px-5 ${
                  isSelected
                    ? "bg-[var(--accent)]/[0.06]"
                    : "hover:bg-[var(--bg-elevated)]/60"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelect(item)}
                  className="group flex min-w-0 flex-1 items-center gap-3.5 text-start"
                >
                  <div className="relative aspect-[2/3] w-10 shrink-0 overflow-hidden rounded border border-[var(--border)] bg-[var(--bg-elevated)]">
                    {item.movie.posterPath ? (
                      <Image
                        src={`${TMDB_POSTER_SMALL}${item.movie.posterPath}`}
                        alt={item.movie.title}
                        fill
                        sizes="40px"
                        className="object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[var(--text-secondary)]">
                        <Film className="h-4 w-4" strokeWidth={1.4} />
                      </div>
                    )}
                    <span
                      className="poster-sheen pointer-events-none absolute inset-0 group-hover:opacity-100"
                      aria-hidden="true"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                      <Ltr>
                        {item.movie.title}
                        {item.movie.releaseYear
                          ? ` (${formatYear(item.movie.releaseYear)})`
                          : ""}
                      </Ltr>
                    </p>
                    <p className="mt-0.5 truncate text-xs text-[var(--text-secondary)]">
                      {dict.verdict.verdictLabels[item.evaluation.verdict]} ·{" "}
                      {formatDate(item.evaluatedAt, lang)}
                    </p>
                  </div>

                  <Ltr
                    className={`shrink-0 rounded border px-2.5 py-1 font-mono text-sm font-semibold tabular-nums ${getScoreBadgeClass(
                      item.evaluation.verdict
                    )}`}
                  >
                    {formatScore(item.evaluation.compatibilityScore)}
                  </Ltr>
                </button>

                <button
                  type="button"
                  onClick={() => onRemove(item.id)}
                  className="shrink-0 rounded-md p-1.5 text-[var(--text-secondary)] transition hover:bg-[#B84A46]/10 hover:text-[#B84A46]"
                  aria-label={dict.history.clearItem}
                  title={dict.history.clearItem}
                >
                  <Trash2 className="h-4 w-4" strokeWidth={1.6} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
