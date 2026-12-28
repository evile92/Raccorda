"use client";

import { useState } from "react";
import { Ltr } from "@/components/BidiText";
import type { Dictionary } from "@/i18n/dictionary";
import { formatInt, formatRating } from "@/i18n/format";
import type { RatingBucket } from "@/types";

interface RatingDistributionChartProps {
  distribution: RatingBucket[];
  dict: Dictionary;
}

export function RatingDistributionChart({
  distribution,
  dict,
}: RatingDistributionChartProps) {
  const [hoveredBucket, setHoveredBucket] = useState<RatingBucket | null>(null);
  const totalCount = distribution.reduce((sum, b) => sum + b.count, 0);
  const maxCount = Math.max(1, ...distribution.map((b) => b.count));

  if (totalCount === 0) {
    return (
      <div className="rounded-md border border-[var(--border)] bg-[var(--bg-canvas)]/70 px-4 py-8 text-center text-xs text-[var(--text-secondary)]">
        {dict.profile.stats.noRatingsChart}
      </div>
    );
  }

  const width = 460;
  const height = 180;
  const padX = 16;
  const padTop = 24;
  const padBottom = 30;
  const plotW = width - padX * 2;
  const plotH = height - padTop - padBottom;
  const slotW = plotW / distribution.length;
  const barW = Math.min(28, slotW - 10);

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-[var(--text-secondary)]">
          {dict.profile.stats.ratingDistribution}
        </span>
        {hoveredBucket ? (
          <span className="inline-flex items-center gap-1.5 rounded border border-[var(--accent)]/35 bg-[var(--accent)]/12 px-2 py-0.5 font-medium text-[var(--accent)]">
            <Ltr className="font-mono tabular-nums">
              ★ {formatRating(hoveredBucket.rating)}
            </Ltr>
            <span>—</span>
            <Ltr className="font-mono tabular-nums">
              {formatInt(hoveredBucket.count)}
            </Ltr>
            <span>{dict.profile.stats.filmsCount}</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
            <Ltr className="font-mono tabular-nums">
              {formatInt(totalCount)}
            </Ltr>
            <span>{dict.profile.stats.filmsCount}</span>
          </span>
        )}
      </div>

      <div
        dir="ltr"
        className="w-full overflow-hidden rounded-md border border-[var(--border)] bg-[var(--bg-canvas)]/70 p-2.5"
      >
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full"
          role="img"
          aria-label={dict.profile.stats.ratingDistribution}
        >
          <line
            x1={padX}
            y1={padTop + plotH}
            x2={width - padX}
            y2={padTop + plotH}
            stroke="var(--border)"
            strokeWidth={1}
          />

          {distribution.map((bucket, idx) => {
            const ratio = bucket.count / maxCount;
            const barH = bucket.count > 0 ? Math.max(4, ratio * plotH) : 0;
            const x = padX + idx * slotW + (slotW - barW) / 2;
            const y = padTop + plotH - barH;
            const isActive = hoveredBucket?.rating === bucket.rating;

            const fillColor = isActive
              ? "#D97736"
              : bucket.rating >= 4.0
                ? "#5B9A68"
                : bucket.rating >= 2.5
                  ? "#C9973E"
                  : "#B84A46";

            return (
              <g
                key={bucket.rating}
                tabIndex={0}
                onMouseEnter={() => setHoveredBucket(bucket)}
                onMouseLeave={() => setHoveredBucket(null)}
                onFocus={() => setHoveredBucket(bucket)}
                onBlur={() => setHoveredBucket(null)}
                className="cursor-pointer outline-none"
                aria-label={`${formatRating(bucket.rating)} stars: ${formatInt(bucket.count)}`}
              >
                <rect
                  x={padX + idx * slotW}
                  y={padTop}
                  width={slotW}
                  height={plotH + padBottom}
                  fill="transparent"
                />
                {barH > 0 && (
                  <rect
                    x={x}
                    y={y}
                    width={barW}
                    height={barH}
                    rx={3}
                    fill={fillColor}
                    fillOpacity={isActive ? 1 : 0.85}
                    className="transition-opacity duration-150"
                  />
                )}
                {bucket.count > 0 && (
                  <text
                    x={x + barW / 2}
                    y={y - 6}
                    textAnchor="middle"
                    fontSize={9.5}
                    fill="var(--text-secondary)"
                    style={{
                      fontFamily:
                        "var(--font-mono-face), ui-monospace, monospace",
                    }}
                  >
                    {formatInt(bucket.count)}
                  </text>
                )}
                <text
                  x={x + barW / 2}
                  y={padTop + plotH + 17}
                  textAnchor="middle"
                  fontSize={10}
                  fill="var(--text-secondary)"
                  style={{
                    fontFamily:
                      "var(--font-mono-face), ui-monospace, monospace",
                  }}
                >
                  {formatRating(bucket.rating)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
