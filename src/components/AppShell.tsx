"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, Clock, Film, Fingerprint } from "lucide-react";
import { ApiKeyModal } from "@/components/ApiKeyModal";
import { Ltr } from "@/components/BidiText";
import { CinematicBackground } from "@/components/CinematicBackground";
import { EvaluationHistory } from "@/components/EvaluationHistory";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { MovieSearchEvaluator } from "@/components/MovieSearchEvaluator";
import { OnboardingUpload } from "@/components/OnboardingUpload";
import { TasteProfilePanel } from "@/components/TasteProfilePanel";
import { VerdictCard } from "@/components/VerdictCard";
import { getDictionary } from "@/i18n/dictionary";
import { formatYear } from "@/i18n/format";
import {
  clearAppState,
  clearUserGeminiKey,
  clearUserGeminiModel,
  loadAppState,
  loadSavedLang,
  loadSavedTheme,
  loadUserGeminiKey,
  loadUserGeminiModel,
  saveAppState,
  saveLang,
  saveTheme,
  saveUserGeminiKey,
  saveUserGeminiModel,
  upsertEvaluationHistory,
} from "@/lib/storage";
import {
  buildCompactRatedCatalog,
  lookupMovieInLibrary,
  selectRelevantAnchors,
  type BuiltTasteArtifacts,
} from "@/lib/taste-filter";
import type {
  ApiErrorResponse,
  Lang,
  LibraryMatchStatus,
  QuotaStatus,
  SavedEvaluation,
  StoredAppState,
  TasteProfile,
  Theme,
  TmdbMovieDetails,
  TmdbSearchResult,
  MovieEvaluation,
  UserGeminiModel,
} from "@/types";

interface PendingUpload {
  fileName: string;
  artifacts: BuiltTasteArtifacts;
}

export function AppShell() {
  const [hydrated, setHydrated] = useState(false);
  const [lang, setLang] = useState<Lang>("en");
  const [theme, setTheme] = useState<Theme>("dark");
  const [appState, setAppState] = useState<StoredAppState | null>(null);
  const [showUploader, setShowUploader] = useState(false);
  const [activeWorkspaceTab, setActiveWorkspaceTab] = useState<
    "check" | "profile" | "history"
  >("check");

  const [busyStage, setBusyStage] = useState<"idle" | "parsing" | "analyzing">("idle");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [pendingUpload, setPendingUpload] = useState<PendingUpload | null>(null);

  const [isEvaluating, setIsEvaluating] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [dashboardError, setDashboardError] = useState<string | null>(null);
  const [activeEvaluation, setActiveEvaluation] =
    useState<SavedEvaluation | null>(null);
  const [activeMatch, setActiveMatch] = useState<LibraryMatchStatus | null>(null);
  const [activeMovieTitle, setActiveMovieTitle] = useState<string | null>(null);

  const [userGeminiKey, setUserGeminiKey] = useState("");
  const [userGeminiModel, setUserGeminiModel] = useState<UserGeminiModel>(
    "gemini-3.1-flash-lite"
  );
  const [quotaStatus, setQuotaStatus] = useState<QuotaStatus | null>(null);
  const [apiKeyModalOpen, setApiKeyModalOpen] = useState(false);
  const [apiKeyLimitTriggered, setApiKeyLimitTriggered] = useState(false);

  const currentLangRef = useRef<Lang>(lang);
  const inFlightProfileLangRef = useRef<Lang | null>(null);
  const failedProfileLangsRef = useRef<Set<Lang>>(new Set());
  const inFlightEvalKeyRef = useRef<string | null>(null);
  const failedEvalKeysRef = useRef<Set<string>>(new Set());
  const hasManualThemeRef = useRef<boolean>(false);

  const dict = getDictionary(lang);

  const buildAiHeaders = useCallback((): HeadersInit => {
    const trimmed = userGeminiKey.trim();
    if (trimmed) {
      return {
        "Content-Type": "application/json",
        "x-gemini-api-key": trimmed,
        "x-gemini-model": userGeminiModel,
      };
    }
    return { "Content-Type": "application/json" };
  }, [userGeminiKey, userGeminiModel]);

  const fetchQuotaStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/quota", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { quota?: QuotaStatus };
      if (data.quota) {
        setQuotaStatus(data.quota);
      }
    } catch {
      // ignore background quota fetch failures
    }
  }, []);

  useEffect(() => {
    currentLangRef.current = lang;
  }, [lang]);

  // Hydrate persisted state and preferences on mount
  useEffect(() => {
    const savedLang = loadSavedLang();
    const savedTheme = loadSavedTheme();
    const savedState = loadAppState();
    const savedUserKey = loadUserGeminiKey();
    const savedUserModel = loadUserGeminiModel();
    setLang(savedLang);
    setUserGeminiKey(savedUserKey);
    setUserGeminiModel(savedUserModel);
    void fetchQuotaStatus();

    const mediaQuery =
      typeof window !== "undefined" && window.matchMedia
        ? window.matchMedia("(prefers-color-scheme: dark)")
        : null;

    if (savedTheme !== null) {
      hasManualThemeRef.current = true;
      setTheme(savedTheme);
    } else if (mediaQuery) {
      hasManualThemeRef.current = false;
      setTheme(mediaQuery.matches ? "dark" : "light");
    }

    setAppState(savedState);
    if (savedState && savedState.evaluationHistory.length > 0) {
      const latest = savedState.evaluationHistory[0];
      setActiveEvaluation(latest);
      setActiveMovieTitle(latest.movie.title);
      setActiveMatch(
        lookupMovieInLibrary(
          savedState.libraryIndex,
          latest.movie.title,
          latest.movie.originalTitle,
          latest.movie.releaseYear
        )
      );
    }
    setHydrated(true);

    if (!mediaQuery) return;
    const handleSystemThemeChange = (event: MediaQueryListEvent) => {
      if (!hasManualThemeRef.current) {
        setTheme(event.matches ? "dark" : "light");
      }
    };
    mediaQuery.addEventListener("change", handleSystemThemeChange);
    return () => {
      mediaQuery.removeEventListener("change", handleSystemThemeChange);
    };
  }, [fetchQuotaStatus]);

  // Sync <html lang dir> and dark class
  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    saveLang(lang);
  }, [hydrated, lang]);

  useEffect(() => {
    if (!hydrated) return;
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    if (hasManualThemeRef.current) {
      saveTheme(theme);
    }
  }, [hydrated, theme]);

  const activeProfile: TasteProfile | null = appState
    ? (appState.tasteProfiles[lang] ??
      appState.tasteProfiles.en ??
      appState.tasteProfiles.ar ??
      null)
    : null;

  const persistState = useCallback((next: StoredAppState) => {
    setAppState(next);
    saveAppState(next);
  }, []);

  const updateAppState = useCallback(
    (updater: (prev: StoredAppState) => StoredAppState) => {
      setAppState((prev) => {
        if (!prev) return prev;
        const next = updater(prev);
        saveAppState(next);
        return next;
      });
    },
    []
  );

  const runAnalyzeTaste = useCallback(
    async (upload: PendingUpload, targetLang: Lang) => {
      setBusyStage("analyzing");
      setUploadError(null);
      try {
        const ratedCatalog = buildCompactRatedCatalog(
          upload.artifacts.libraryIndex.ratedMap
        );
        const res = await fetch("/api/analyze-taste", {
          method: "POST",
          headers: buildAiHeaders(),
          body: JSON.stringify({
            payload: upload.artifacts.signalPayload,
            lang: targetLang,
            ...(ratedCatalog ? { ratedCatalog } : {}),
          }),
        });
        const data = (await res.json()) as {
          profile?: TasteProfile;
          quota?: QuotaStatus;
          error?: ApiErrorResponse["error"];
        };
        if (data.quota) {
          setQuotaStatus(data.quota);
        }
        if (!res.ok || !data.profile) {
          const code = data.error ?? "INTERNAL_ERROR";
          setUploadError(getDictionary(targetLang).apiErrors[code]);
          if (code === "DAILY_LIMIT_REACHED") {
            setApiKeyLimitTriggered(true);
            setApiKeyModalOpen(true);
          }
          setBusyStage("idle");
          return;
        }

        const nextState: StoredAppState = {
          schemaVersion: 1,
          uploadedAt: new Date().toISOString(),
          sourceFileName: upload.fileName,
          localStats: upload.artifacts.localStats,
          signalPayload: upload.artifacts.signalPayload,
          libraryIndex: upload.artifacts.libraryIndex,
          tasteProfiles: { [targetLang]: data.profile },
          evaluationHistory: [],
        };

        failedProfileLangsRef.current.clear();
        failedEvalKeysRef.current.clear();
        persistState(nextState);
        setActiveEvaluation(null);
        setActiveMatch(null);
        setActiveMovieTitle(null);
        setPendingUpload(null);
        setShowUploader(false);
        setActiveWorkspaceTab("check");
        setDashboardError(null);
        setBusyStage("idle");
      } catch {
        setUploadError(getDictionary(targetLang).apiErrors.INTERNAL_ERROR);
        setBusyStage("idle");
      }
    },
    [buildAiHeaders, persistState]
  );

  const handleFileParsed = useCallback(
    (fileName: string, artifacts: BuiltTasteArtifacts) => {
      const upload: PendingUpload = { fileName, artifacts };
      setPendingUpload(upload);
      void runAnalyzeTaste(upload, lang);
    },
    [lang, runAnalyzeTaste]
  );

  const handleRetryAnalyze = useCallback(() => {
    if (pendingUpload) {
      void runAnalyzeTaste(pendingUpload, lang);
    }
  }, [lang, pendingUpload, runAnalyzeTaste]);

  const handleRegenerateForLang = useCallback(
    async (targetLang: Lang, isManualRetry = false) => {
      if (!appState) return;
      if (inFlightProfileLangRef.current === targetLang) return;
      if (isManualRetry) {
        failedProfileLangsRef.current.delete(targetLang);
      }

      inFlightProfileLangRef.current = targetLang;
      setIsRegenerating(true);
      setDashboardError(null);
      try {
        const ratedCatalog = buildCompactRatedCatalog(
          appState.libraryIndex.ratedMap
        );
        const res = await fetch("/api/analyze-taste", {
          method: "POST",
          headers: buildAiHeaders(),
          body: JSON.stringify({
            payload: appState.signalPayload,
            lang: targetLang,
            ...(ratedCatalog ? { ratedCatalog } : {}),
          }),
        });
        const data = (await res.json()) as {
          profile?: TasteProfile;
          quota?: QuotaStatus;
          error?: ApiErrorResponse["error"];
        };
        if (data.quota) {
          setQuotaStatus(data.quota);
        }
        if (!res.ok || !data.profile) {
          const code = data.error ?? "INTERNAL_ERROR";
          failedProfileLangsRef.current.add(targetLang);
          if (currentLangRef.current === targetLang) {
            setDashboardError(getDictionary(targetLang).apiErrors[code]);
          }
          if (code === "DAILY_LIMIT_REACHED") {
            setApiKeyLimitTriggered(true);
            setApiKeyModalOpen(true);
          }
          return;
        }
        const generatedProfile = data.profile;
        failedProfileLangsRef.current.delete(targetLang);
        updateAppState((prev) => ({
          ...prev,
          tasteProfiles: {
            ...prev.tasteProfiles,
            [targetLang]: generatedProfile,
          },
        }));
      } catch {
        failedProfileLangsRef.current.add(targetLang);
        if (currentLangRef.current === targetLang) {
          setDashboardError(getDictionary(targetLang).apiErrors.INTERNAL_ERROR);
        }
      } finally {
        if (inFlightProfileLangRef.current === targetLang) {
          inFlightProfileLangRef.current = null;
        }
        setIsRegenerating(false);
      }
    },
    [appState, buildAiHeaders, updateAppState]
  );

  // Auto-generate Taste Profile in active UI language when missing
  useEffect(() => {
    if (!hydrated || !appState || showUploader) return;
    if (appState.tasteProfiles[lang]) return;
    if (failedProfileLangsRef.current.has(lang)) return;
    if (inFlightProfileLangRef.current === lang) return;

    void handleRegenerateForLang(lang);
  }, [appState, handleRegenerateForLang, hydrated, lang, showUploader]);

  // Auto-sync active movie evaluation to active UI language (use cache or generate)
  useEffect(() => {
    if (!hydrated || !appState || !activeEvaluation || isEvaluating) return;
    if (activeEvaluation.lang === lang) return;

    const cached = appState.evaluationHistory.find(
      (item) => item.movie.id === activeEvaluation.movie.id && item.lang === lang
    );
    if (cached) {
      setActiveEvaluation(cached);
      return;
    }

    const evalKey = `${activeEvaluation.movie.id}-${lang}`;
    if (failedEvalKeysRef.current.has(evalKey)) return;
    if (inFlightEvalKeyRef.current === evalKey) return;

    const profileForEval = appState.tasteProfiles[lang] ?? activeProfile;
    if (!profileForEval) return;

    const movieToEvaluate = activeEvaluation.movie;
    const anchors = selectRelevantAnchors(appState.libraryIndex, movieToEvaluate);
    const ratedCatalog = buildCompactRatedCatalog(appState.libraryIndex.ratedMap);
    inFlightEvalKeyRef.current = evalKey;
    setIsEvaluating(true);
    setDashboardError(null);

    void (async () => {
      try {
        const evalRes = await fetch("/api/evaluate-movie", {
          method: "POST",
          headers: buildAiHeaders(),
          body: JSON.stringify({
            movie: movieToEvaluate,
            profile: profileForEval,
            anchors,
            lang,
            ...(ratedCatalog ? { ratedCatalog } : {}),
          }),
        });
        const evalData = (await evalRes.json()) as {
          evaluation?: MovieEvaluation;
          quota?: QuotaStatus;
          error?: ApiErrorResponse["error"];
        };
        if (evalData.quota) {
          setQuotaStatus(evalData.quota);
        }
        if (!evalRes.ok || !evalData.evaluation) {
          const code = evalData.error ?? "INTERNAL_ERROR";
          failedEvalKeysRef.current.add(evalKey);
          if (currentLangRef.current === lang) {
            setDashboardError(getDictionary(lang).apiErrors[code]);
          }
          if (code === "DAILY_LIMIT_REACHED") {
            setApiKeyLimitTriggered(true);
            setApiKeyModalOpen(true);
          }
          return;
        }

        const saved: SavedEvaluation = {
          id: `${movieToEvaluate.id}-${lang}-${Date.now()}`,
          evaluatedAt: new Date().toISOString(),
          lang,
          movie: movieToEvaluate,
          evaluation: evalData.evaluation,
        };
        failedEvalKeysRef.current.delete(evalKey);
        updateAppState((prev) => ({
          ...prev,
          evaluationHistory: upsertEvaluationHistory(prev.evaluationHistory, saved),
        }));
        if (currentLangRef.current === lang) {
          setActiveEvaluation(saved);
        }
      } catch {
        failedEvalKeysRef.current.add(evalKey);
        if (currentLangRef.current === lang) {
          setDashboardError(getDictionary(lang).apiErrors.INTERNAL_ERROR);
        }
      } finally {
        if (inFlightEvalKeyRef.current === evalKey) {
          inFlightEvalKeyRef.current = null;
        }
        setIsEvaluating(false);
      }
    })();
  }, [activeEvaluation, activeProfile, appState, buildAiHeaders, hydrated, isEvaluating, lang, updateAppState]);

  const handleSelectMovie = useCallback(
    async (result: TmdbSearchResult, match: LibraryMatchStatus) => {
      if (!appState || !activeProfile) return;
      failedEvalKeysRef.current.delete(`${result.id}-${lang}`);
      setDashboardError(null);
      setIsEvaluating(true);
      setActiveMatch(match);
      setActiveMovieTitle(result.title);

      try {
        const detailRes = await fetch(`/api/tmdb/movie/${result.id}`);
        const detailData = (await detailRes.json()) as {
          movie?: TmdbMovieDetails;
          error?: ApiErrorResponse["error"];
        };
        if (!detailRes.ok || !detailData.movie) {
          const code = detailData.error ?? "TMDB_ERROR";
          setDashboardError(dict.apiErrors[code]);
          return;
        }

        const movie = detailData.movie;
        const refinedMatch = lookupMovieInLibrary(
          appState.libraryIndex,
          movie.title,
          movie.originalTitle,
          movie.releaseYear
        );
        setActiveMatch(refinedMatch);
        setActiveMovieTitle(movie.title);

        const anchors = selectRelevantAnchors(appState.libraryIndex, movie);
        const ratedCatalog = buildCompactRatedCatalog(
          appState.libraryIndex.ratedMap
        );
        const evalRes = await fetch("/api/evaluate-movie", {
          method: "POST",
          headers: buildAiHeaders(),
          body: JSON.stringify({
            movie,
            profile: activeProfile,
            anchors,
            lang,
            ...(ratedCatalog ? { ratedCatalog } : {}),
          }),
        });
        const evalData = (await evalRes.json()) as {
          evaluation?: MovieEvaluation;
          quota?: QuotaStatus;
          error?: ApiErrorResponse["error"];
        };
        if (evalData.quota) {
          setQuotaStatus(evalData.quota);
        }
        if (!evalRes.ok || !evalData.evaluation) {
          const code = evalData.error ?? "INTERNAL_ERROR";
          setDashboardError(dict.apiErrors[code]);
          if (code === "DAILY_LIMIT_REACHED") {
            setApiKeyLimitTriggered(true);
            setApiKeyModalOpen(true);
          }
          return;
        }

        const saved: SavedEvaluation = {
          id: `${movie.id}-${lang}-${Date.now()}`,
          evaluatedAt: new Date().toISOString(),
          lang,
          movie,
          evaluation: evalData.evaluation,
        };

        updateAppState((prev) => ({
          ...prev,
          evaluationHistory: upsertEvaluationHistory(prev.evaluationHistory, saved),
        }));
        if (currentLangRef.current === lang) {
          setActiveEvaluation(saved);
        }
      } catch {
        setDashboardError(dict.apiErrors.INTERNAL_ERROR);
      } finally {
        setIsEvaluating(false);
      }
    },
    [activeProfile, appState, buildAiHeaders, dict.apiErrors, lang, updateAppState]
  );

  const handleClearData = useCallback(() => {
    clearAppState();
    failedProfileLangsRef.current.clear();
    failedEvalKeysRef.current.clear();
    inFlightProfileLangRef.current = null;
    inFlightEvalKeyRef.current = null;
    setAppState(null);
    setActiveEvaluation(null);
    setActiveMatch(null);
    setActiveMovieTitle(null);
    setPendingUpload(null);
    setUploadError(null);
    setDashboardError(null);
    setShowUploader(false);
    setActiveWorkspaceTab("check");
  }, []);

  const handleSelectHistory = useCallback(
    (item: SavedEvaluation) => {
      if (!appState) return;
      const localized =
        appState.evaluationHistory.find(
          (entry) => entry.movie.id === item.movie.id && entry.lang === lang
        ) ?? item;
      setActiveEvaluation(localized);
      setActiveMovieTitle(localized.movie.title);
      setActiveMatch(
        lookupMovieInLibrary(
          appState.libraryIndex,
          localized.movie.title,
          localized.movie.originalTitle,
          localized.movie.releaseYear
        )
      );
      setActiveWorkspaceTab("check");
      setDashboardError(null);
    },
    [appState, lang]
  );

  const handleRemoveHistory = useCallback(
    (id: string) => {
      if (!appState) return;
      const nextHistory = appState.evaluationHistory.filter(
        (item) => item.id !== id
      );
      persistState({
        ...appState,
        evaluationHistory: nextHistory,
      });
      if (activeEvaluation?.id === id) {
        setActiveEvaluation(nextHistory[0] ?? null);
      }
    },
    [activeEvaluation?.id, appState, persistState]
  );

  const handleClearHistory = useCallback(() => {
    if (!appState) return;
    persistState({
      ...appState,
      evaluationHistory: [],
    });
    setActiveEvaluation(null);
  }, [appState, persistState]);

  const handleApiError = useCallback(
    (err: ApiErrorResponse) => {
      setDashboardError(dict.apiErrors[err.error]);
    },
    [dict.apiErrors]
  );

  const handleSaveUserKey = useCallback(
    (nextKey: string) => {
      saveUserGeminiKey(nextKey);
      setUserGeminiKey(nextKey);
      failedProfileLangsRef.current.clear();
      failedEvalKeysRef.current.clear();
      setDashboardError(null);
      setUploadError(null);
      setApiKeyLimitTriggered(false);
      void fetchQuotaStatus();
    },
    [fetchQuotaStatus]
  );

  const handleRemoveUserKey = useCallback(() => {
    clearUserGeminiKey();
    clearUserGeminiModel();
    setUserGeminiKey("");
    setUserGeminiModel("gemini-3.1-flash-lite");
    failedProfileLangsRef.current.clear();
    failedEvalKeysRef.current.clear();
    setDashboardError(null);
    setUploadError(null);
    void fetchQuotaStatus();
  }, [fetchQuotaStatus]);

  const handleSelectUserModel = useCallback((nextModel: UserGeminiModel) => {
    saveUserGeminiModel(nextModel);
    setUserGeminiModel(nextModel);
    failedProfileLangsRef.current.clear();
    failedEvalKeysRef.current.clear();
    setDashboardError(null);
    setUploadError(null);
  }, []);

  const showOnboarding = !appState || !activeProfile || showUploader;

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip">
      <CinematicBackground
        activeBackdropPath={
          showOnboarding
            ? null
            : (activeEvaluation?.movie.backdropPath ?? null)
        }
      />

      <Header
        dict={dict}
        lang={lang}
        theme={theme}
        hasData={Boolean(appState && activeProfile)}
        hasUserKey={userGeminiKey.trim().length > 0}
        onToggleLang={setLang}
        onToggleTheme={() => {
          hasManualThemeRef.current = true;
          setTheme((prev) => (prev === "dark" ? "light" : "dark"));
        }}
        onOpenApiKeyModal={() => {
          setApiKeyLimitTriggered(false);
          setApiKeyModalOpen(true);
          void fetchQuotaStatus();
        }}
        onUpdateExport={() => {
          setUploadError(null);
          setPendingUpload(null);
          setShowUploader(true);
        }}
        onClearData={handleClearData}
      />

      <ApiKeyModal
        open={apiKeyModalOpen}
        limitReached={apiKeyLimitTriggered}
        userKey={userGeminiKey}
        selectedModel={userGeminiModel}
        quota={quotaStatus}
        dict={dict}
        onClose={() => setApiKeyModalOpen(false)}
        onSaveKey={handleSaveUserKey}
        onRemoveKey={handleRemoveUserKey}
        onSelectModel={handleSelectUserModel}
      />

      <main className="relative z-10 flex-1">
        {!hydrated ? (
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
            <div className="skeleton-shimmer h-40 w-full rounded-lg bg-gradient-to-r from-[var(--bg-surface)] via-[var(--bg-elevated)] to-[var(--bg-surface)]" />
          </div>
        ) : showOnboarding ? (
          <OnboardingUpload
            dict={dict}
            isBusy={busyStage !== "idle"}
            busyStage={busyStage}
            errorMessage={uploadError}
            pendingStats={pendingUpload?.artifacts.localStats ?? null}
            canCancel={Boolean(appState && activeProfile)}
            onCancel={() => {
              setUploadError(null);
              setPendingUpload(null);
              setShowUploader(false);
            }}
            onClearError={() => setUploadError(null)}
            onFileParsed={handleFileParsed}
            onRetryAnalyze={handleRetryAnalyze}
            onBusyStageChange={setBusyStage}
            onLocalError={setUploadError}
          />
        ) : (
          appState &&
          activeProfile && (
            <>
              {/* Editorial Underline Workspace Tabs */}
              <nav
                className="border-b border-[var(--border)] bg-transparent"
                aria-label="Workspace sections"
              >
                <div className="mx-auto flex max-w-6xl items-center gap-6 overflow-x-auto px-4 sm:px-6">
                  <button
                    type="button"
                    onClick={() => setActiveWorkspaceTab("check")}
                    className={`relative inline-flex shrink-0 items-center gap-2 border-b-2 py-3 text-sm font-medium transition ${
                      activeWorkspaceTab === "check"
                        ? "border-[var(--accent)] text-[var(--text-primary)]"
                        : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                    aria-current={
                      activeWorkspaceTab === "check" ? "page" : undefined
                    }
                  >
                    <Film className="h-4 w-4" strokeWidth={1.6} />
                    <span>{dict.tabs.movieCheck}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveWorkspaceTab("profile")}
                    className={`relative inline-flex shrink-0 items-center gap-2 border-b-2 py-3 text-sm font-medium transition ${
                      activeWorkspaceTab === "profile"
                        ? "border-[var(--accent)] text-[var(--text-primary)]"
                        : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                    aria-current={
                      activeWorkspaceTab === "profile" ? "page" : undefined
                    }
                  >
                    <Fingerprint className="h-4 w-4" strokeWidth={1.6} />
                    <span>{dict.tabs.tasteProfile}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveWorkspaceTab("history")}
                    className={`relative inline-flex shrink-0 items-center gap-2 border-b-2 py-3 text-sm font-medium transition ${
                      activeWorkspaceTab === "history"
                        ? "border-[var(--accent)] text-[var(--text-primary)]"
                        : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                    aria-current={
                      activeWorkspaceTab === "history" ? "page" : undefined
                    }
                  >
                    <Clock className="h-4 w-4" strokeWidth={1.6} />
                    <span>{dict.tabs.history}</span>
                    {appState.evaluationHistory.length > 0 && (
                      <Ltr className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[var(--text-secondary)] tabular-nums">
                        {formatYear(appState.evaluationHistory.length)}
                      </Ltr>
                    )}
                  </button>
                </div>
              </nav>

              <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
                {dashboardError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-lg border border-[#B84A46]/40 bg-[#B84A46]/[0.08] px-4 py-3 text-sm text-[#B84A46] dark:text-[#e18581]"
                  >
                    <AlertCircle
                      className="mt-0.5 h-4 w-4 shrink-0"
                      strokeWidth={1.6}
                    />
                    <p className="leading-relaxed">{dashboardError}</p>
                  </div>
                )}

                {activeWorkspaceTab === "check" && (
                  <div
                    className={`flex flex-col ${
                      activeEvaluation ? "gap-4" : "gap-6"
                    }`}
                  >
                    <MovieSearchEvaluator
                      dict={dict}
                      libraryIndex={appState.libraryIndex}
                      isEvaluating={isEvaluating}
                      isCompact={Boolean(activeEvaluation)}
                      activeMatch={activeMatch}
                      activeMovieTitle={activeMovieTitle}
                      onSelectMovie={handleSelectMovie}
                      onApiError={handleApiError}
                    />

                    {activeEvaluation && !isEvaluating && (
                      <VerdictCard
                        movie={activeEvaluation.movie}
                        evaluation={activeEvaluation.evaluation}
                        matchStatus={activeMatch}
                        dict={dict}
                        lang={lang}
                        evaluationLang={activeEvaluation.lang}
                      />
                    )}
                  </div>
                )}

                {activeWorkspaceTab === "profile" && (
                  <TasteProfilePanel
                    profile={activeProfile}
                    localStats={appState.localStats}
                    sourceFileName={appState.sourceFileName}
                    dict={dict}
                    lang={lang}
                    isRegenerating={isRegenerating}
                    onRegenerateForLang={() =>
                      void handleRegenerateForLang(lang, true)
                    }
                  />
                )}

                {activeWorkspaceTab === "history" && (
                  <EvaluationHistory
                    items={appState.evaluationHistory}
                    activeId={activeEvaluation?.id ?? null}
                    dict={dict}
                    lang={lang}
                    onSelect={handleSelectHistory}
                    onRemove={handleRemoveHistory}
                    onClearAll={handleClearHistory}
                  />
                )}
              </div>
            </>
          )
        )}
      </main>

      <Footer dict={dict} dir={lang === "ar" ? "rtl" : "ltr"} />
    </div>
  );
}
