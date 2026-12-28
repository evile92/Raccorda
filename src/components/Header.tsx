"use client";

import { useEffect, useRef, useState } from "react";
import { Database, KeyRound, Moon, RefreshCw, Sun, Trash2 } from "lucide-react";
import { Ltr } from "@/components/BidiText";
import { RaccordaMark } from "@/components/RaccordaMark";
import type { Dictionary } from "@/i18n/dictionary";
import type { Lang, Theme } from "@/types";

interface HeaderProps {
  dict: Dictionary;
  lang: Lang;
  theme: Theme;
  hasData: boolean;
  hasUserKey: boolean;
  onToggleLang: (next: Lang) => void;
  onToggleTheme: () => void;
  onOpenApiKeyModal: () => void;
  onUpdateExport: () => void;
  onClearData: () => void;
}

export function Header({
  dict,
  lang,
  theme,
  hasData,
  hasUserKey,
  onToggleLang,
  onToggleTheme,
  onOpenApiKeyModal,
  onUpdateExport,
  onClearData,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmingClear, setConfirmingClear] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
        setConfirmingClear(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setConfirmingClear(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)]/60 bg-[var(--bg-canvas)]/60 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Ltr className="inline-flex shrink-0 items-center gap-2.5">
            <RaccordaMark className="h-[17px] w-auto text-[var(--text-primary)]" />
            <span className="truncate text-lg font-semibold tracking-tight text-[var(--text-primary)]">
              {dict.appName}
            </span>
          </Ltr>
          <span className="hidden truncate text-xs text-[var(--text-secondary)] md:inline">
            {dict.tagline}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <div
            className="inline-flex items-center rounded-md border border-[var(--border)] bg-[var(--bg-surface)] p-0.5 font-mono text-[11px]"
            role="group"
            aria-label="Language"
          >
            <button
              type="button"
              onClick={() => onToggleLang("ar")}
              className={`rounded px-2 py-1 font-medium transition ${
                lang === "ar"
                  ? "bg-[var(--accent)] text-white"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
              aria-pressed={lang === "ar"}
            >
              AR
            </button>
            <button
              type="button"
              onClick={() => onToggleLang("en")}
              className={`rounded px-2 py-1 font-medium transition ${
                lang === "en"
                  ? "bg-[var(--accent)] text-white"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
              aria-pressed={lang === "en"}
            >
              EN
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            aria-label={
              theme === "dark" ? dict.switchToLight : dict.switchToDark
            }
            title={theme === "dark" ? dict.switchToLight : dict.switchToDark}
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" strokeWidth={1.6} />
            ) : (
              <Moon className="h-4 w-4" strokeWidth={1.6} />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenApiKeyModal}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-md border transition ${
              hasUserKey
                ? "border-[#5B9A68]/45 bg-[#5B9A68]/12 text-[#3f754a] hover:bg-[#5B9A68]/20 dark:text-[#7db989]"
                : "border-[var(--border)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            }`}
            aria-label={
              hasUserKey ? dict.byok.activeShort : dict.byok.buttonLabel
            }
            title={hasUserKey ? dict.byok.activeShort : dict.byok.buttonLabel}
          >
            <KeyRound className="h-4 w-4" strokeWidth={1.6} />
          </button>

          {hasData && (
            <div ref={menuRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen((prev) => !prev);
                  setConfirmingClear(false);
                }}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-md border transition ${
                  menuOpen
                    ? "border-[var(--accent)] bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                    : "border-[var(--border)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                }`}
                aria-label={dict.dataMenu}
                title={dict.dataMenu}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
              >
                <Database className="h-4 w-4" strokeWidth={1.6} />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute end-0 top-full z-40 mt-2 w-60 overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-1.5 shadow-xl"
                >
                  <p className="px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
                    {dict.dataMenu}
                  </p>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      setConfirmingClear(false);
                      onUpdateExport();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-start text-xs font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-elevated)]"
                  >
                    <RefreshCw
                      className="h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)]"
                      strokeWidth={1.6}
                    />
                    <span>{dict.updateExportMenu}</span>
                  </button>

                  <div className="my-1 border-t border-[var(--border)]" />

                  {confirmingClear ? (
                    <div className="flex items-center justify-between gap-1.5 px-1.5 py-1">
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmingClear(false);
                          setMenuOpen(false);
                          onClearData();
                        }}
                        className="flex-1 rounded-md bg-[#B84A46] px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-[#a33f3b]"
                      >
                        {dict.confirmClear}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmingClear(false)}
                        className="rounded-md border border-[var(--border)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                      >
                        {dict.cancel}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => setConfirmingClear(true)}
                      className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-start text-xs font-medium text-[#B84A46] transition hover:bg-[#B84A46]/10"
                    >
                      <Trash2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
                      <span>{dict.clearData}</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
