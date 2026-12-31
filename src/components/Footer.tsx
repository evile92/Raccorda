"use client";

import { ArrowUpRight } from "lucide-react";
import { BidiProse, Ltr } from "@/components/BidiText";
import { RaccordaMark } from "@/components/RaccordaMark";
import type { Dictionary } from "@/i18n/dictionary";

interface FooterProps {
  dict: Dictionary;
  dir: "rtl" | "ltr";
}

const STELLARLABS_URL = "https://stellarlabs.pages.dev";
const GITHUB_URL = "https://github.com/evile92";
const SUBTITLE_STUDIO_URL = "https://subtitle-studio-xi.vercel.app";
const CINEHARVEST_URL = "https://cineharvest.streamlit.app";

export function Footer({ dict, dir }: FooterProps) {
  return (
    <footer className="relative z-10 mt-auto border-t border-[var(--border)]/60 bg-gradient-to-b from-transparent to-[var(--bg-canvas)]/80">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[1fr_1.35fr] lg:items-start">
        {/* Brand & Credit Column */}
        <div className="flex flex-col gap-3.5">
          <Ltr className="inline-flex w-fit items-center gap-2.5">
            <RaccordaMark className="h-4 w-auto text-[var(--text-primary)]" />
            <span className="text-base font-semibold tracking-tight text-[var(--text-primary)]">
              {dict.appName}
            </span>
          </Ltr>

          <p className="max-w-xs text-xs leading-relaxed text-[var(--text-secondary)]">
            {dict.tagline}
          </p>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pt-1 text-xs text-[var(--text-secondary)]">
            <span>
              {dict.footer.developedBy}{" "}
              <a
                href={STELLARLABS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[var(--text-primary)] underline decoration-[var(--border)] underline-offset-4 transition hover:text-[var(--accent)] hover:decoration-[var(--accent)]"
              >
                <Ltr>Stellarlabs</Ltr>
              </a>
            </span>

            <span className="text-[var(--border)]" aria-hidden="true">
              |
            </span>

            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-medium text-[var(--text-secondary)] transition hover:text-[var(--accent)]"
            >
              <svg
                width={15}
                height={15}
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
                className="shrink-0"
              >
                <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.27-.01-1.17-.02-2.12-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.29 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.16 1.18a10.96 10.96 0 0 1 5.76 0c2.2-1.49 3.16-1.18 3.16-1.18.62 1.59.23 2.76.11 3.05.74.8 1.18 1.83 1.18 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14 0 1.54-.01 2.79-.01 3.17 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
              </svg>
              <Ltr>{dict.footer.githubLabel}</Ltr>
            </a>
          </div>
        </div>

        {/* Useful Cinema Tools Column */}
        <div className="space-y-3">
          <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)]">
            {dict.footer.toolsHeading}
          </p>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <a
              href={SUBTITLE_STUDIO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col gap-1.5 rounded-md border border-[var(--border)] bg-[var(--bg-canvas)]/70 p-3.5 transition hover:border-[var(--accent)]/60 hover:bg-[var(--bg-elevated)]/60"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[var(--text-primary)] transition group-hover:text-[var(--accent)]">
                  <Ltr>{dict.footer.subtitleStudioName}</Ltr>
                </span>
                <ArrowUpRight
                  className="h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)] transition group-hover:text-[var(--accent)] rtl:-scale-x-100"
                  strokeWidth={1.6}
                />
              </div>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                {dict.footer.subtitleStudioDesc}
              </p>
            </a>

            <a
              href={CINEHARVEST_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col gap-1.5 rounded-md border border-[var(--border)] bg-[var(--bg-canvas)]/70 p-3.5 transition hover:border-[var(--accent)]/60 hover:bg-[var(--bg-elevated)]/60"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[var(--text-primary)] transition group-hover:text-[var(--accent)]">
                  <Ltr>{dict.footer.cineHarvestName}</Ltr>
                </span>
                <ArrowUpRight
                  className="h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)] transition group-hover:text-[var(--accent)] rtl:-scale-x-100"
                  strokeWidth={1.6}
                />
              </div>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                {dict.footer.cineHarvestDesc}
              </p>
            </a>
          </div>
        </div>
      </div>

      {/* Bottom Attribution Bar */}
      <div className="border-t border-[var(--border)]/60">
        <div className="mx-auto flex max-w-6xl items-center justify-start px-4 py-3.5 sm:px-6">
          <p className="text-start text-[11px] text-[var(--text-secondary)]">
            <BidiProse text={dict.tmdbAttribution} dir={dir} />
          </p>
        </div>
      </div>
    </footer>
  );
}
