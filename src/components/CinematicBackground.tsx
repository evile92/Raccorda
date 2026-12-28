"use client";

import Image from "next/image";
import { memo } from "react";

const TMDB_AMBIENT_BACKDROP = "https://image.tmdb.org/t/p/w780";

interface CinematicBackgroundProps {
  activeBackdropPath?: string | null;
}

function CinematicBackgroundComponent({
  activeBackdropPath,
}: CinematicBackgroundProps) {
  const hasBackdrop =
    typeof activeBackdropPath === "string" && activeBackdropPath.length > 0;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 select-none overflow-hidden"
      aria-hidden="true"
    >
      {/* Layer 1: Top Ambient Projector Glow + Optional Dynamic TMDB Backdrop Bleed */}
      <div className="backdrop-fade-mask absolute inset-x-0 top-0 h-[640px] overflow-hidden">
        {/* Breathing cinema projector beam */}
        <div
          className={`projector-glow-light projector-breathe absolute inset-0 transition-opacity duration-700 ease-out motion-reduce:transition-none dark:hidden ${
            hasBackdrop ? "opacity-50" : "opacity-100"
          }`}
        />
        <div
          className={`projector-glow-dark projector-breathe absolute inset-0 hidden transition-opacity duration-700 ease-out motion-reduce:transition-none dark:block ${
            hasBackdrop ? "opacity-50" : "opacity-100"
          }`}
        />

        {/* Dynamic atmospheric movie backdrop bleed */}
        {hasBackdrop && (
          <div className="absolute inset-0 scale-110 opacity-[0.25] blur-[48px] saturate-[1.3] transition-opacity duration-700 ease-out motion-reduce:transition-none dark:opacity-[0.34]">
            <Image
              key={activeBackdropPath}
              src={`${TMDB_AMBIENT_BACKDROP}${activeBackdropPath}`}
              alt=""
              fill
              sizes="100vw"
              className="object-cover object-center"
              priority={false}
            />
          </div>
        )}
      </div>

      {/* Layer 2: Subtle Edge-Softening Cinema Vignette */}
      <div className="cinema-vignette-light absolute inset-0 dark:hidden" />
      <div className="cinema-vignette-dark absolute inset-0 hidden dark:block" />

      {/* Layer 3: Static 35mm Film Grain / Archival Paper Fiber Texture */}
      <div className="film-grain-layer absolute inset-0 opacity-[0.045] mix-blend-multiply dark:opacity-[0.05] dark:mix-blend-overlay" />

      {/* Layer 4: Desktop Vertical Framing Rails & 35mm Sprocket Strips */}
      <div className="absolute inset-y-0 inset-x-0 mx-auto hidden w-full max-w-6xl border-x border-[var(--border)]/50 lg:block" />
      <div className="film-sprocket-rail absolute inset-y-0 start-0 hidden border-e border-[var(--border)]/60 xl:block" />
      <div className="film-sprocket-rail absolute inset-y-0 end-0 hidden border-s border-[var(--border)]/60 xl:block" />
    </div>
  );
}

export const CinematicBackground = memo(CinematicBackgroundComponent);

export function ViewfinderCorners() {
  return (
    <div
      className="pointer-events-none absolute inset-0 select-none"
      aria-hidden="true"
    >
      <span className="absolute start-2 top-2 h-2 w-2 border-s border-t border-[var(--accent)]/40" />
      <span className="absolute end-2 top-2 h-2 w-2 border-e border-t border-[var(--accent)]/40" />
      <span className="absolute bottom-2 start-2 h-2 w-2 border-b border-s border-[var(--accent)]/40" />
      <span className="absolute bottom-2 end-2 h-2 w-2 border-b border-e border-[var(--accent)]/40" />
    </div>
  );
}
