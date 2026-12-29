export type Lang = "en" | "ar";
export type Theme = "dark" | "light";
export type DataSource = "letterboxd" | "imdb" | "google_takeout";
export type UserGeminiModel =
  | "gemini-3.1-flash-lite"
  | "gemini-helium"
  | "gemini-4-hydrogen"
  | "gemini-4-neon";

export interface LetterboxdFilmRow {
  title: string;
  year: number | null;
  letterboxdUri: string;
  date: string | null;
}

export interface LetterboxdRatingRow extends LetterboxdFilmRow {
  rating: number;
}

export interface LetterboxdReviewRow extends LetterboxdFilmRow {
  rating: number | null;
  rewatch: boolean;
  review: string;
  watchedDate: string | null;
}

export interface LetterboxdDiaryRow extends LetterboxdFilmRow {
  rating: number | null;
  rewatch: boolean;
  watchedDate: string | null;
}

export interface LetterboxdProfile {
  username: string | null;
  displayName: string | null;
  favoriteFilmUris: string[];
}

export interface ParsedLetterboxdData {
  sourceType: DataSource;
  sourceFileName: string;
  ratings: LetterboxdRatingRow[];
  watched: LetterboxdFilmRow[];
  reviews: LetterboxdReviewRow[];
  diary: LetterboxdDiaryRow[];
  profile: LetterboxdProfile | null;
  likes: LetterboxdFilmRow[];
  watchlist: LetterboxdFilmRow[];
  binaryLikes: LetterboxdFilmRow[];
  binaryDislikes: LetterboxdFilmRow[];
  extraSignals?: {
    topGenres: string[];
    topDirectors: string[];
  };
  detectedFiles: string[];
}

export type ParserErrorCode =
  | "FILE_TOO_LARGE"
  | "UNSUPPORTED_FILE_TYPE"
  | "CORRUPTED_ZIP"
  | "INVALID_CSV_FORMAT"
  | "INVALID_JSON_FORMAT"
  | "NO_WATCHED_OR_RATINGS"
  | "ZIP_BOMB_LIMIT";

export interface RatingBucket {
  rating: number;
  count: number;
}

export interface DecadeStat {
  decade: string;
  count: number;
  avgRating: number | null;
}

export interface LocalStats {
  sourceType?: DataSource;
  totalWatched: number;
  totalRated: number;
  averageRating: number | null;
  ratingDistribution: RatingBucket[];
  decadeBreakdown: DecadeStat[];
  reviewCount: number;
  rewatchCount: number;
  watchlistCount: number;
  likesCount: number;
  thumbsUpCount?: number;
  thumbsDownCount?: number;
}

export type AnchorSource =
  | "favorite"
  | "rewatch"
  | "high"
  | "low"
  | "mid"
  | "liked"
  | "watched";

export interface AnchorFilm {
  title: string;
  year: number | null;
  rating: number | null;
  source: AnchorSource;
}

export interface ReviewSignal {
  title: string;
  year: number | null;
  rating: number | null;
  excerpt: string;
}

export interface TasteSignalPayload {
  sourceType?: DataSource;
  favorites: AnchorFilm[];
  rewatched: AnchorFilm[];
  liked: AnchorFilm[];
  highRated: AnchorFilm[];
  lowRated: AnchorFilm[];
  midRated: AnchorFilm[];
  reviews: ReviewSignal[];
  watchedSample: AnchorFilm[];
  thumbsUp?: AnchorFilm[];
  thumbsDown?: AnchorFilm[];
  imdbTopGenres?: string[];
  imdbTopDirectors?: string[];
  statsSummary: {
    totalWatched: number;
    totalRated: number;
    averageRating: number | null;
    lowRatedCount: number;
    highRatedCount: number;
    reviewCount: number;
    rewatchCount: number;
    topDecades: string[];
  };
}

export interface RatedMapEntry {
  title: string;
  year: number | null;
  rating: number;
}

export interface LocalLibraryIndex {
  watchedKeys: string[];
  watchedTitles?: string[];
  ratedMap: Record<string, RatedMapEntry>;
  watchlistKeys: string[];
  anchorFilms: AnchorFilm[];
}

export type ConfidenceLevel = "high" | "medium" | "low";

export interface SignatureFilm {
  title: string;
  year: number | null;
  rating: number | null;
  role: "high" | "low";
  reason: string;
}

export interface TastePatternFilm {
  title: string;
  rating: number | null;
}

export interface StructuredTastePattern {
  heading?: string | null;
  description: string;
  films: TastePatternFilm[];
}

export type TastePatternEntry = string | StructuredTastePattern;

export interface TasteProfile {
  summary: string;
  corePreferences: TastePatternEntry[];
  dealbreakers: TastePatternEntry[];
  emotionalDrivers: TastePatternEntry[];
  confidenceLevel: ConfidenceLevel;
  confidenceReason: string;
  signatureFilms: SignatureFilm[];
  generatedAt: string;
  lang: Lang;
}

export interface TmdbSearchResult {
  id: number;
  title: string;
  originalTitle: string;
  releaseYear: number | null;
  posterPath: string | null;
  voteAverage: number | null;
}

export interface TmdbCastMember {
  name: string;
  character: string;
}

export interface TmdbMovieDetails {
  id: number;
  title: string;
  originalTitle: string;
  releaseYear: number | null;
  runtime: number | null;
  genres: string[];
  overview: string;
  tagline: string;
  spokenLanguages: string[];
  productionCountries: string[];
  directors: string[];
  writers: string[];
  cast: TmdbCastMember[];
  keywords: string[];
  posterPath: string | null;
  backdropPath: string | null;
  voteAverage: number | null;
  voteCount: number | null;
}

export type EvaluationVerdict =
  | "strong_match"
  | "worth_watching"
  | "mixed_risk"
  | "likely_skip";

export interface HistoryComparison {
  title: string;
  year: number | null;
  userRating: number | null;
  comparison: string;
}

export interface MovieEvaluation {
  compatibilityScore: number;
  verdict: EvaluationVerdict;
  headline: string;
  whyItMatches: TastePatternEntry[];
  potentialDealbreakers: TastePatternEntry[];
  historyComparisons: HistoryComparison[];
  bestMoodToWatch: string;
}

export interface SavedEvaluation {
  id: string;
  evaluatedAt: string;
  lang: Lang;
  movie: TmdbMovieDetails;
  evaluation: MovieEvaluation;
}

export interface StoredAppState {
  schemaVersion: 1;
  uploadedAt: string;
  sourceFileName: string;
  localStats: LocalStats;
  signalPayload: TasteSignalPayload;
  libraryIndex: LocalLibraryIndex;
  tasteProfiles: Partial<Record<Lang, TasteProfile>>;
  evaluationHistory: SavedEvaluation[];
}

export type ApiErrorCode =
  | "MISSING_GEMINI_KEY"
  | "MISSING_TMDB_KEY"
  | "RATE_LIMITED"
  | "DAILY_LIMIT_REACHED"
  | "INVALID_USER_GEMINI_KEY"
  | "AI_PARSE_ERROR"
  | "BAD_REQUEST"
  | "TMDB_ERROR"
  | "INTERNAL_ERROR";

export interface QuotaBucket {
  used: number;
  remaining: number;
  limit: number;
}

export interface QuotaStatus {
  analyze: QuotaBucket;
  evaluate: QuotaBucket;
}

export interface ApiErrorResponse {
  error: ApiErrorCode;
  message: string;
  quota?: QuotaStatus;
}

export interface LibraryMatchStatus {
  isWatched: boolean;
  userRating: number | null;
  isWatchlisted: boolean;
}
