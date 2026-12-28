import type {
  Lang,
  SavedEvaluation,
  StoredAppState,
  Theme,
} from "@/types";

const STORAGE_KEY = "raccorda_state_v1";
const LEGACY_STORAGE_KEY = "cinemetric_state_v1";
const LANG_KEY = "raccorda_lang_v1";
const LEGACY_LANG_KEY = "cinemetric_lang_v1";
const THEME_KEY = "raccorda_theme_v1";
const LEGACY_THEME_KEY = "cinemetric_theme_v1";
const USER_GEMINI_KEY = "raccorda_user_gemini_key_v1";
const CURRENT_SCHEMA_VERSION = 1;
const MAX_HISTORY_ITEMS = 25;

function canUseStorage(): boolean {
  return (
    typeof window !== "undefined" && typeof window.localStorage !== "undefined"
  );
}

function readWithMigration(newKey: string, legacyKey: string): string | null {
  const current = window.localStorage.getItem(newKey);
  if (current !== null) return current;
  const legacy = window.localStorage.getItem(legacyKey);
  if (legacy !== null) {
    try {
      window.localStorage.setItem(newKey, legacy);
    } catch {
      // ignore quota errors during silent migration
    }
    return legacy;
  }
  return null;
}

export function loadAppState(): StoredAppState | null {
  if (!canUseStorage()) return null;
  try {
    const raw = readWithMigration(STORAGE_KEY, LEGACY_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return null;
    const candidate = parsed as Partial<StoredAppState>;
    if (candidate.schemaVersion !== CURRENT_SCHEMA_VERSION) return null;
    if (
      !candidate.localStats ||
      !candidate.signalPayload ||
      !candidate.libraryIndex ||
      !candidate.tasteProfiles
    ) {
      return null;
    }
    return {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      uploadedAt:
        typeof candidate.uploadedAt === "string"
          ? candidate.uploadedAt
          : new Date().toISOString(),
      sourceFileName:
        typeof candidate.sourceFileName === "string"
          ? candidate.sourceFileName
          : "letterboxd-export",
      localStats: candidate.localStats,
      signalPayload: candidate.signalPayload,
      libraryIndex: candidate.libraryIndex,
      tasteProfiles: candidate.tasteProfiles,
      evaluationHistory: Array.isArray(candidate.evaluationHistory)
        ? candidate.evaluationHistory.slice(0, MAX_HISTORY_ITEMS)
        : [],
    };
  } catch {
    return null;
  }
}

export function saveAppState(state: StoredAppState): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Gracefully ignore storage quota errors
  }
}

export function clearAppState(): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    window.localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function upsertEvaluationHistory(
  existing: SavedEvaluation[],
  entry: SavedEvaluation
): SavedEvaluation[] {
  const filtered = existing.filter(
    (item) => !(item.movie.id === entry.movie.id && item.lang === entry.lang)
  );
  return [entry, ...filtered].slice(0, MAX_HISTORY_ITEMS);
}

export function loadSavedLang(): Lang {
  if (!canUseStorage()) return "en";
  try {
    const val = readWithMigration(LANG_KEY, LEGACY_LANG_KEY);
    return val === "ar" ? "ar" : "en";
  } catch {
    return "en";
  }
}

export function saveLang(lang: Lang): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(LANG_KEY, lang);
  } catch {
    // ignore
  }
}

export function loadSavedTheme(): Theme | null {
  if (!canUseStorage()) return null;
  try {
    const val = readWithMigration(THEME_KEY, LEGACY_THEME_KEY);
    if (val === "light" || val === "dark") return val;
    return null;
  } catch {
    return null;
  }
}

export function saveTheme(theme: Theme): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore
  }
}

export function loadUserGeminiKey(): string {
  if (!canUseStorage()) return "";
  try {
    return window.localStorage.getItem(USER_GEMINI_KEY)?.trim() ?? "";
  } catch {
    return "";
  }
}

export function saveUserGeminiKey(key: string): void {
  if (!canUseStorage()) return;
  try {
    const trimmed = key.trim();
    if (trimmed) {
      window.localStorage.setItem(USER_GEMINI_KEY, trimmed);
    } else {
      window.localStorage.removeItem(USER_GEMINI_KEY);
    }
  } catch {
    // ignore
  }
}

export function clearUserGeminiKey(): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.removeItem(USER_GEMINI_KEY);
  } catch {
    // ignore
  }
}
