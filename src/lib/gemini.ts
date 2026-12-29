import { GoogleGenAI, Type, type Schema } from "@google/genai";
import type {
  AnchorFilm,
  ApiErrorCode,
  ConfidenceLevel,
  EvaluationVerdict,
  HistoryComparison,
  Lang,
  MovieEvaluation,
  SignatureFilm,
  StructuredTastePattern,
  TastePatternFilm,
  TasteProfile,
  TasteSignalPayload,
  TmdbMovieDetails,
  UserGeminiModel,
} from "@/types";

export const DEFAULT_MODEL: UserGeminiModel = "gemini-3.1-flash-lite";
export const ALLOWED_USER_MODELS: readonly UserGeminiModel[] = [
  "gemini-3.1-flash-lite",
  "gemini-helium",
  "gemini-4-hydrogen",
  "gemini-4-neon",
];

export function isAllowedUserModel(
  value: string | null | undefined
): value is UserGeminiModel {
  if (!value) return false;
  return (ALLOWED_USER_MODELS as readonly string[]).includes(value.trim());
}

function supportsTemperature(model: string): boolean {
  const lower = model.trim().toLowerCase();
  if (
    lower === "gemini-helium" ||
    lower.startsWith("gemini-4-") ||
    lower.startsWith("gemini-3.5-") ||
    lower.startsWith("gemini-3.6-") ||
    lower.startsWith("gemini-3.8-")
  ) {
    return false;
  }
  return true;
}

export class GeminiApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;

  constructor(code: ApiErrorCode, status: number, message: string) {
    super(message);
    this.name = "GeminiApiError";
    this.code = code;
    this.status = status;
  }
}

function getClient(
  overrideApiKey?: string,
  overrideModel?: UserGeminiModel
): { ai: GoogleGenAI; model: string } {
  const trimmedUserKey = overrideApiKey?.trim();
  const apiKey = trimmedUserKey || process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new GeminiApiError(
      "MISSING_GEMINI_KEY",
      503,
      "GEMINI_API_KEY is not configured on the server."
    );
  }
  const model =
    trimmedUserKey && isAllowedUserModel(overrideModel)
      ? overrideModel
      : process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
  return {
    ai: new GoogleGenAI({ apiKey }),
    model,
  };
}

function mapGeminiError(error: unknown, isUserKey = false): GeminiApiError {
  if (error instanceof GeminiApiError) return error;
  const message =
    error instanceof Error ? error.message : "Unknown Gemini error";
  const lower = message.toLowerCase();
  if (
    isUserKey &&
    (lower.includes("api_key_invalid") ||
      lower.includes("api key") ||
      lower.includes("unauthorized") ||
      lower.includes("permission_denied") ||
      lower.includes("401") ||
      lower.includes("403"))
  ) {
    return new GeminiApiError(
      "INVALID_USER_GEMINI_KEY",
      401,
      "Personal Gemini API key was rejected."
    );
  }
  if (
    lower.includes("429") ||
    lower.includes("quota") ||
    lower.includes("rate limit") ||
    lower.includes("resource_exhausted")
  ) {
    return new GeminiApiError("RATE_LIMITED", 429, "Gemini rate limit reached.");
  }
  if (lower.includes("api key") || lower.includes("unauthorized")) {
    return new GeminiApiError(
      "MISSING_GEMINI_KEY",
      503,
      "Invalid or missing GEMINI_API_KEY."
    );
  }
  return new GeminiApiError("AI_PARSE_ERROR", 502, message);
}

const tastePatternItemSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    heading: { type: Type.STRING, nullable: true },
    description: { type: Type.STRING },
    films: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          rating: { type: Type.NUMBER, nullable: true },
        },
        required: ["title"],
      },
    },
  },
  required: ["description", "films"],
};

const tasteProfileSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    summary: { type: Type.STRING },
    corePreferences: {
      type: Type.ARRAY,
      items: tastePatternItemSchema,
    },
    dealbreakers: {
      type: Type.ARRAY,
      items: tastePatternItemSchema,
    },
    emotionalDrivers: {
      type: Type.ARRAY,
      items: tastePatternItemSchema,
    },
    confidenceLevel: {
      type: Type.STRING,
      enum: ["high", "medium", "low"],
    },
    confidenceReason: { type: Type.STRING },
    signatureFilms: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          year: { type: Type.INTEGER, nullable: true },
          rating: { type: Type.NUMBER, nullable: true },
          role: { type: Type.STRING, enum: ["high", "low"] },
          reason: { type: Type.STRING },
        },
        required: ["title", "role", "reason"],
      },
    },
  },
  required: [
    "summary",
    "corePreferences",
    "dealbreakers",
    "emotionalDrivers",
    "confidenceLevel",
    "confidenceReason",
    "signatureFilms",
  ],
};

const movieEvaluationSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    compatibilityScore: { type: Type.INTEGER },
    verdict: {
      type: Type.STRING,
      enum: ["strong_match", "worth_watching", "mixed_risk", "likely_skip"],
    },
    headline: { type: Type.STRING },
    whyItMatches: {
      type: Type.ARRAY,
      items: tastePatternItemSchema,
    },
    potentialDealbreakers: {
      type: Type.ARRAY,
      items: tastePatternItemSchema,
    },
    historyComparisons: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          year: { type: Type.INTEGER, nullable: true },
          userRating: { type: Type.NUMBER, nullable: true },
          comparison: { type: Type.STRING },
        },
        required: ["title", "comparison"],
      },
    },
    bestMoodToWatch: { type: Type.STRING },
  },
  required: [
    "compatibilityScore",
    "verdict",
    "headline",
    "whyItMatches",
    "potentialDealbreakers",
    "historyComparisons",
    "bestMoodToWatch",
  ],
};

const TRAILING_YEAR_RE = /\s*\((?:19|20)\d{2}\)\s*$/;

function normalizeHalfStarRating(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  if (value < 0.5 || value > 5.0) return null;
  return Math.round(value * 2) / 2;
}

function cleanTastePatternList(
  value: unknown,
  max: number
): StructuredTastePattern[] {
  if (!Array.isArray(value)) return [];
  const results: StructuredTastePattern[] = [];

  for (const item of value) {
    if (typeof item === "string") {
      const trimmed = item.trim();
      if (trimmed) {
        results.push({ heading: null, description: trimmed, films: [] });
      }
      continue;
    }

    if (typeof item !== "object" || item === null || Array.isArray(item)) {
      continue;
    }

    const rec = item as Record<string, unknown>;
    const rawHeading =
      typeof rec.heading === "string"
        ? rec.heading.trim().replace(/[:：]+$/, "").trim()
        : "";
    const heading = rawHeading.length > 0 ? rawHeading : null;
    const description =
      typeof rec.description === "string" ? rec.description.trim() : "";

    if (!heading && !description) continue;

    const byKey = new Map<string, TastePatternFilm>();
    if (Array.isArray(rec.films)) {
      for (const rawFilm of rec.films) {
        if (typeof rawFilm !== "object" || rawFilm === null) continue;
        const f = rawFilm as Record<string, unknown>;
        const rawTitle =
          typeof f.title === "string"
            ? f.title.trim().replace(TRAILING_YEAR_RE, "").trim()
            : "";
        if (!rawTitle) continue;
        const rating = normalizeHalfStarRating(f.rating);
        const key = rawTitle.toLowerCase().replace(/\s+/g, " ");
        const existing = byKey.get(key);
        if (!existing) {
          byKey.set(key, { title: rawTitle, rating });
        } else if (existing.rating === null && rating !== null) {
          byKey.set(key, { title: existing.title, rating });
        }
      }
    }

    results.push({
      heading,
      description,
      films: Array.from(byKey.values()).slice(0, 10),
    });
  }

  return results.slice(0, max);
}

function safeParseJson(rawText: string | undefined): Record<string, unknown> {
  if (!rawText || !rawText.trim()) {
    throw new GeminiApiError(
      "AI_PARSE_ERROR",
      502,
      "Empty response from Gemini."
    );
  }
  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();

  try {
    const parsed: unknown = JSON.parse(cleaned);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      throw new Error("Response root is not an object");
    }
    return parsed as Record<string, unknown>;
  } catch {
    throw new GeminiApiError(
      "AI_PARSE_ERROR",
      502,
      "Gemini returned malformed JSON."
    );
  }
}

function languageDirective(lang: Lang): string {
  if (lang === "ar") {
    return "Write ALL prose fields in sharp, natural editorial Arabic film-criticism style (العربية الفصحى النقدية الواضحة والسلسة بدون حشو أو مبالغة). AVOID literal English-to-Arabic calques such as 'احتراق بطيء' (use 'إيقاع متمهّل' or 'بناء هادئ'), 'رهانات عالية' (use 'صراع مصيري' or 'توتر عالٍ'), or 'دفع سردي' (use 'مردود درامي' or 'خاتمة مُقنعة'). Keep original English movie titles, directors, and years intact in Latin script so they remain exact. Use ONLY Western Arabic numerals (0-9), never Eastern Arabic digits (٠١٢٣).";
  }
  return "Write ALL prose fields in crisp, direct, objective English. Avoid marketing clichés or flattery.";
}

function normalizeConfidence(value: unknown): ConfidenceLevel {
  if (value === "high" || value === "medium" || value === "low") return value;
  return "medium";
}

function normalizeVerdict(
  rawVerdict: unknown,
  score: number
): EvaluationVerdict {
  if (
    rawVerdict === "strong_match" ||
    rawVerdict === "worth_watching" ||
    rawVerdict === "mixed_risk" ||
    rawVerdict === "likely_skip"
  ) {
    return rawVerdict;
  }
  if (score >= 80) return "strong_match";
  if (score >= 60) return "worth_watching";
  if (score >= 40) return "mixed_risk";
  return "likely_skip";
}

export async function generateTasteProfile(
  payload: TasteSignalPayload,
  lang: Lang,
  userApiKey?: string,
  userModel?: UserGeminiModel,
  ratedCatalog?: string
): Promise<TasteProfile> {
  const isUserKey = Boolean(userApiKey?.trim());
  const { ai, model } = getClient(userApiKey, userModel);
  const trimmedCatalog = ratedCatalog?.trim() ?? "";

  const sourceContextDirective =
    payload.sourceType === "google_takeout"
      ? "SOURCE NOTE: This data comes from Google Takeout media history (binary Thumbs Up / Thumbs Down signals only—no 0.5-5.0 star scale, no reviews, and no release years). The watchedSample may also include some TV series or documentaries alongside films. Infer dealbreakers strictly from thumbsDown titles, and calibrate confidenceLevel realistically (typically medium or low when thumbsDown is small)."
      : payload.sourceType === "imdb"
        ? "SOURCE NOTE: This data comes from an IMDb CSV export (original 1-10 ratings normalized to 0.5-5.0 scale). Use imdbTopGenres and imdbTopDirectors as supporting evidence alongside rated films."
        : "";

  const catalogNote = trimmedCatalog
    ? "When a COMPLETE RATED FILM CATALOG is supplied, analyze patterns across EVERY tier of that full catalog rather than only the highlighted samples."
    : "";

  const systemInstruction = [
    "You are an objective, analytical film critic and taste profiler.",
    "Analyze the user's film signal data strictly from evidence (ratings, favorites, rewatches, likes, thumbs up/down, and review excerpts).",
    "Do NOT flatter the user or use generic praise like 'eclectic taste' or 'passionate cinephile' unless concretely justified.",
    "Produce concrete, falsifiable patterns—not vague statements that could apply to anyone. Explicitly contrast what separates the viewer's 4.0-5.0 favorites/likes from their 0.5-2.0 dislikes and 2.5-3.5 lukewarm baseline.",
    "MULTI-LANE TASTE MODELING: Do NOT collapse a multi-dimensional viewer into a single 'serious-only' persona. Identify distinct taste lanes / viewing moods when supported by the data (for example: high-tension drama/thriller/action vs. lighthearted family, animation, or nostalgic slapstick comedy).",
    "Treat 4.0-star films as genuine likes alongside 4.5-5.0 films. Examine 2.5-3.5 films to spot lukewarm patterns (for example: acclaimed or classic slow-paced linear dramas that underperformed relative to their reputation).",
    "Infer dealbreakers strictly from low-rated films (0.5-2.0), thumbsDown items, and critical reviews. Frame each dealbreaker with clear genre/tone context (e.g., distinguishing annoying/badly executed comedy from well-loved nostalgic slapstick, or explicitly noting impatience with slow, linear classic pacing even in prestigious war/historical films), and incorporate explicit preferences stated in review excerpts. If the user has fewer than 5 low-rated/thumbsDown films and no negative reviews, explicitly state low confidence for dealbreakers.",
    "For signatureFilms, choose 5 to 8 real anchor movies from the provided payload ONLY (mix of high and low anchors when available).",
    catalogNote,
    sourceContextDirective,
    languageDirective(lang),
  ]
    .filter(Boolean)
    .join(" ");

  const compactData = JSON.stringify(payload);
  const catalogSection = trimmedCatalog
    ? `\n\nCOMPLETE RATED FILM CATALOG (every rated film in the viewer's library, grouped by star rating):\n${trimmedCatalog}`
    : "";
  const prompt = `Build a reusable Cinematic Taste Profile from this filtered Letterboxd data:\n${compactData}${catalogSection}\n\nField guidelines:\n- summary: 2-3 sharp sentences defining this viewer's cinematic identity.\n- corePreferences: 4-6 structured objects { heading, description, films } covering specific patterns (themes, pacing, structure, tone, visual style, eras, directors/regions).\n- dealbreakers: 3-5 structured objects { heading, description, films } tied to low ratings/reviews (or clearly state insufficient low-rated evidence).\n- emotionalDrivers: 3-5 structured objects { heading, description, films } capturing concrete qualities they reward most.\n- Rules for every object in corePreferences, dealbreakers, and emotionalDrivers:\n  * heading: short, sharp 3-7 word pattern label in the output language (no trailing colon).\n  * description: 1-2 concise analytical sentences explaining the pattern in the output language — do NOT list film titles, years, or star ratings inline inside description.\n  * films: 2-8 supporting example films from the viewer's data using exact original Latin title (without release year appended) and exact numeric rating (0.5-5.0, or null if unrated/binary).\n- confidenceLevel: "high" (large rated set + solid low ratings + reviews), "medium" (moderate ratings or sparse reviews), or "low" (very few ratings or almost no low ratings).\n- confidenceReason: 1 short sentence citing the actual sample counts.\n- signatureFilms: 5-8 anchor films strictly from the data above with concise reason.`;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: tasteProfileSchema,
        ...(supportsTemperature(model) ? { temperature: 0.35 } : {}),
      },
    });

    const data = safeParseJson(response.text);
    const rawSig = Array.isArray(data.signatureFilms) ? data.signatureFilms : [];
    const signatureFilms: SignatureFilm[] = rawSig
      .map((item): SignatureFilm | null => {
        if (typeof item !== "object" || item === null) return null;
        const rec = item as Record<string, unknown>;
        const title = typeof rec.title === "string" ? rec.title.trim() : "";
        const reason = typeof rec.reason === "string" ? rec.reason.trim() : "";
        if (!title || !reason) return null;
        return {
          title,
          year:
            typeof rec.year === "number" && Number.isFinite(rec.year)
              ? Math.round(rec.year)
              : null,
          rating:
            typeof rec.rating === "number" && Number.isFinite(rec.rating)
              ? rec.rating
              : null,
          role: rec.role === "low" ? "low" : "high",
          reason,
        };
      })
      .filter((item): item is SignatureFilm => item !== null)
      .slice(0, 8);

    const summary =
      typeof data.summary === "string" ? data.summary.trim() : "";
    if (!summary) {
      throw new GeminiApiError(
        "AI_PARSE_ERROR",
        502,
        "Taste profile summary was empty."
      );
    }

    return {
      summary,
      corePreferences: cleanTastePatternList(data.corePreferences, 8),
      dealbreakers: cleanTastePatternList(data.dealbreakers, 6),
      emotionalDrivers: cleanTastePatternList(data.emotionalDrivers, 6),
      confidenceLevel: normalizeConfidence(data.confidenceLevel),
      confidenceReason:
        typeof data.confidenceReason === "string"
          ? data.confidenceReason.trim()
          : "",
      signatureFilms,
      generatedAt: new Date().toISOString(),
      lang,
    };
  } catch (err) {
    throw mapGeminiError(err, isUserKey);
  }
}

export async function evaluateMovieCompatibility(
  movie: TmdbMovieDetails,
  profile: TasteProfile,
  anchors: AnchorFilm[],
  lang: Lang,
  userApiKey?: string,
  userModel?: UserGeminiModel,
  ratedCatalog?: string
): Promise<MovieEvaluation> {
  const isUserKey = Boolean(userApiKey?.trim());
  const { ai, model } = getClient(userApiKey, userModel);
  const trimmedCatalog = ratedCatalog?.trim() ?? "";

  const isBinaryOnlyAnchors =
    !trimmedCatalog &&
    anchors.length > 0 &&
    anchors.every((a) => a.rating === null);
  const binaryAnchorNote = isBinaryOnlyAnchors
    ? "NOTE: User history anchors come from binary Thumbs Up / Thumbs Down feedback (no numerical star ratings). Leave userRating as null in historyComparisons and describe whether the user liked or disliked each anchor."
    : "";

  const systemInstruction = [
    "You are an anti-sycophancy movie compatibility evaluator.",
    "CRITICAL RULES:",
    "1. NEVER flatter the user or force-justify watching the movie just because it is famous, critically acclaimed, or popular.",
    "2. Actively search for friction points, tonal clashes, pacing mismatches, indulgence, sentimentality, or genre tropes that align with the user's dealbreakers and lowest-rated movies.",
    "3. IN-GENRE / IN-LANE CALIBRATION: Judge the target movie against the viewer's proven history in the SAME genre, tone, and viewing mood. NEVER penalize a lighthearted family/slapstick comedy, animation, or escapist film for lacking the moral weight, realism, or psychological depth of the viewer's favorite heavy dramas.",
    "4. PACING, STYLE & CREATOR TRACK RECORD OVER SURFACE GENRE LABELS: Do NOT inflate a score solely because a movie shares a broad genre label (like 'War', 'History', or 'Drama') or critical prestige with a favorite. Weigh actual pacing, narrative style (slow/linear vs. high-momentum/twist-driven), era affinity, and whether the movie's directors or writers are behind other films in completeRatedCatalog or userAnchors (e.g., a writer of a 5.0-rated comedy is a strong positive signal; a director whose acclaimed film only received 3.0 is a caution signal).",
    "5. SCORING RUBRIC (compute mentally before assigning compatibilityScore — DO NOT cluster scores in the safe 65-75 range):",
    "   - Thematic, tonal & entertainment alignment within the movie's own lane (corePreferences and emotionalDrivers): 35%",
    "   - Pacing, runtime, narrative structure, and era fit: 30%",
    "   - Creative sensibility (director, writers, regional cinema affinity, and track record in completeRatedCatalog or userAnchors): 15%",
    "   - Dealbreaker collision penalty: deduct heavily (up to -40 points) ONLY when the movie clearly collides with proven dislikes within its own lane OR triggers a universal pacing/structural dealbreaker the viewer consistently penalizes — NEVER merely because a fun/escapist film lacks dramatic seriousness (remaining 20% = clean baseline with no major friction).",
    "6. If the movie is a poor match for this specific viewer, score it honestly low (below 45) and explain plainly why they should skip it.",
    "7. Strict score-verdict alignment: 80-100 = strong_match, 60-79 = worth_watching, 40-59 = mixed_risk, 0-39 = likely_skip.",
    "8. ANTI-HALLUCINATION / METADATA-FIRST RULE: If the movie is recent, obscure, or you are not certain about its specifics, rely STRICTLY on the supplied TMDB metadata (overview, keywords, genres, directors, writers, runtimeMinutes, productionCountries, tagline). Do NOT invent plot beats, pacing claims, or ending twists not supported by certainty or the metadata.",
    "9. In historyComparisons, reference ONLY films that actually appear in the provided completeRatedCatalog or userAnchors, preserving their exact title, year, and userRating.",
    "10. Keep every bullet concrete, tied to actual movie traits vs actual taste evidence.",
    binaryAnchorNote,
    languageDirective(lang),
  ]
    .filter(Boolean)
    .join(" ");

  const highlightedAnchors = trimmedCatalog
    ? anchors.filter((a) => a.source === "favorite" || a.source === "rewatch")
    : anchors;

  const inputBundle = {
    movie: {
      title: movie.title,
      originalTitle: movie.originalTitle,
      releaseYear: movie.releaseYear,
      runtimeMinutes: movie.runtime,
      genres: movie.genres,
      directors: movie.directors,
      writers: movie.writers,
      topCast: movie.cast.map((c) => c.name),
      keywords: movie.keywords,
      spokenLanguages: movie.spokenLanguages,
      productionCountries: movie.productionCountries,
      tagline: movie.tagline,
      overview: movie.overview,
      tmdbRating: movie.voteAverage,
      tmdbVotes: movie.voteCount,
    },
    tasteProfile: {
      summary: profile.summary,
      corePreferences: profile.corePreferences,
      dealbreakers: profile.dealbreakers,
      emotionalDrivers: profile.emotionalDrivers,
      confidenceLevel: profile.confidenceLevel,
    },
    ...(trimmedCatalog ? { completeRatedCatalog: trimmedCatalog } : {}),
    userAnchors: highlightedAnchors,
  };

  const prompt = `Evaluate whether this specific viewer will genuinely enjoy the target movie. Be skeptical, fair, and brutally honest:\n${JSON.stringify(
    inputBundle
  )}\n\nOutput requirements:\n- compatibilityScore: integer 0-100 aligned strictly with verdict.\n- verdict: one of "strong_match", "worth_watching", "mixed_risk", "likely_skip".\n- headline: one sharp, direct verdict sentence.\n- whyItMatches: 2-4 structured objects { heading, description, films } linking specific movie elements to proven likes.\n- potentialDealbreakers: 2-4 structured objects { heading, description, films } identifying specific risks, flaws, or mismatches tied to proven dislikes.\n- Rules for every object in whyItMatches and potentialDealbreakers:\n  * heading: short, sharp 2-5 word label in the output language (no trailing colon).\n  * description: 1-2 concise sentences explaining the point in the output language — do NOT list film titles, years, or star ratings inline inside description.\n  * films: 0-5 supporting example films strictly from completeRatedCatalog or userAnchors using exact original Latin title (without release year appended) and exact numeric rating (0.5-5.0, or null if unrated/binary); use [] when a point has no specific reference film.\n- historyComparisons: 2-4 direct comparisons strictly using titles from completeRatedCatalog or userAnchors (include exact title, year, userRating, and why it's relevant).\n- bestMoodToWatch: 1 concise practical note on when/how this film lands best (or why to skip).`;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: movieEvaluationSchema,
        ...(supportsTemperature(model) ? { temperature: 0.3 } : {}),
      },
    });

    const data = safeParseJson(response.text);
    const rawScore =
      typeof data.compatibilityScore === "number" &&
      Number.isFinite(data.compatibilityScore)
        ? Math.round(data.compatibilityScore)
        : 50;
    const compatibilityScore = Math.max(0, Math.min(100, rawScore));

    const rawComparisons = Array.isArray(data.historyComparisons)
      ? data.historyComparisons
      : [];
    const historyComparisons: HistoryComparison[] = rawComparisons
      .map((item): HistoryComparison | null => {
        if (typeof item !== "object" || item === null) return null;
        const rec = item as Record<string, unknown>;
        const title = typeof rec.title === "string" ? rec.title.trim() : "";
        const comparison =
          typeof rec.comparison === "string" ? rec.comparison.trim() : "";
        if (!title || !comparison) return null;
        return {
          title,
          year:
            typeof rec.year === "number" && Number.isFinite(rec.year)
              ? Math.round(rec.year)
              : null,
          userRating:
            typeof rec.userRating === "number" &&
            Number.isFinite(rec.userRating)
              ? rec.userRating
              : null,
          comparison,
        };
      })
      .filter((item): item is HistoryComparison => item !== null)
      .slice(0, 4);

    const headline =
      typeof data.headline === "string" ? data.headline.trim() : "";
    if (!headline) {
      throw new GeminiApiError(
        "AI_PARSE_ERROR",
        502,
        "Movie evaluation headline was empty."
      );
    }

    return {
      compatibilityScore,
      verdict: normalizeVerdict(data.verdict, compatibilityScore),
      headline,
      whyItMatches: cleanTastePatternList(data.whyItMatches, 4),
      potentialDealbreakers: cleanTastePatternList(data.potentialDealbreakers, 4),
      historyComparisons,
      bestMoodToWatch:
        typeof data.bestMoodToWatch === "string"
          ? data.bestMoodToWatch.trim()
          : "",
    };
  } catch (err) {
    throw mapGeminiError(err, isUserKey);
  }
}
