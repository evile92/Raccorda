import type {
  ApiErrorCode,
  TmdbCastMember,
  TmdbMovieDetails,
  TmdbSearchResult,
} from "@/types";

const TMDB_BASE_URL = "https://api.themoviedb.org/3";

export class TmdbApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;

  constructor(code: ApiErrorCode, status: number, message: string) {
    super(message);
    this.name = "TmdbApiError";
    this.code = code;
    this.status = status;
  }
}

function getTmdbAuth(): { urlSuffix: string; headers: HeadersInit } {
  const apiKey = process.env.TMDB_API_KEY?.trim();
  if (!apiKey) {
    throw new TmdbApiError(
      "MISSING_TMDB_KEY",
      503,
      "TMDB_API_KEY is not configured on the server."
    );
  }

  // Support both TMDB v4 Read Access Tokens (JWT) and v3 API keys
  if (apiKey.startsWith("eyJ")) {
    return {
      urlSuffix: "",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: "application/json",
      },
    };
  }

  return {
    urlSuffix: `api_key=${encodeURIComponent(apiKey)}`,
    headers: {
      Accept: "application/json",
    },
  };
}

function parseReleaseYear(dateStr: unknown): number | null {
  if (typeof dateStr !== "string" || dateStr.length < 4) return null;
  const year = Number.parseInt(dateStr.slice(0, 4), 10);
  return Number.isNaN(year) ? null : year;
}

async function fetchTmdbJson<T>(
  path: string,
  params: Record<string, string>
): Promise<T> {
  const auth = getTmdbAuth();
  const query = new URLSearchParams(params);
  const queryStr = [query.toString(), auth.urlSuffix].filter(Boolean).join("&");
  const url = `${TMDB_BASE_URL}${path}?${queryStr}`;

  const response = await fetch(url, {
    headers: auth.headers,
    next: { revalidate: 3600 },
  });

  if (response.status === 429) {
    throw new TmdbApiError("RATE_LIMITED", 429, "TMDB rate limit exceeded.");
  }
  if (!response.ok) {
    throw new TmdbApiError(
      "TMDB_ERROR",
      response.status === 404 ? 404 : 502,
      `TMDB request failed with status ${response.status}.`
    );
  }

  return (await response.json()) as T;
}

interface RawTmdbSearchItem {
  id?: number;
  title?: string;
  original_title?: string;
  release_date?: string;
  poster_path?: string | null;
  vote_average?: number;
}

interface RawTmdbSearchResponse {
  results?: RawTmdbSearchItem[];
}

export async function searchTmdbMovies(
  query: string
): Promise<TmdbSearchResult[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const data = await fetchTmdbJson<RawTmdbSearchResponse>("/search/movie", {
    query: trimmed,
    include_adult: "false",
    language: "en-US",
    page: "1",
  });

  const items = Array.isArray(data.results) ? data.results : [];
  return items
    .filter(
      (item): item is RawTmdbSearchItem & { id: number; title: string } =>
        typeof item.id === "number" && typeof item.title === "string"
    )
    .slice(0, 8)
    .map((item) => ({
      id: item.id,
      title: item.title,
      originalTitle:
        typeof item.original_title === "string"
          ? item.original_title
          : item.title,
      releaseYear: parseReleaseYear(item.release_date),
      posterPath: typeof item.poster_path === "string" ? item.poster_path : null,
      voteAverage:
        typeof item.vote_average === "number" && item.vote_average > 0
          ? Math.round(item.vote_average * 10) / 10
          : null,
    }));
}

interface RawTmdbNamed {
  name?: string;
}

interface RawTmdbCrew {
  name?: string;
  job?: string;
  department?: string;
}

interface RawTmdbCast {
  name?: string;
  character?: string;
}

interface RawTmdbMovieResponse {
  id?: number;
  title?: string;
  original_title?: string;
  release_date?: string;
  runtime?: number | null;
  genres?: RawTmdbNamed[];
  overview?: string;
  tagline?: string;
  spoken_languages?: { english_name?: string; name?: string }[];
  production_countries?: RawTmdbNamed[];
  poster_path?: string | null;
  backdrop_path?: string | null;
  vote_average?: number;
  vote_count?: number;
  credits?: {
    cast?: RawTmdbCast[];
    crew?: RawTmdbCrew[];
  };
  keywords?: {
    keywords?: RawTmdbNamed[];
  };
}

export async function getTmdbMovieDetails(
  id: number
): Promise<TmdbMovieDetails> {
  if (!Number.isInteger(id) || id <= 0) {
    throw new TmdbApiError("BAD_REQUEST", 400, "Invalid movie ID.");
  }

  const data = await fetchTmdbJson<RawTmdbMovieResponse>(`/movie/${id}`, {
    append_to_response: "credits,keywords",
    language: "en-US",
  });

  if (typeof data.id !== "number" || typeof data.title !== "string") {
    throw new TmdbApiError("TMDB_ERROR", 502, "Unexpected TMDB movie payload.");
  }

  const crew = Array.isArray(data.credits?.crew) ? data.credits.crew : [];
  const castRaw = Array.isArray(data.credits?.cast) ? data.credits.cast : [];

  const directors = Array.from(
    new Set(
      crew
        .filter((member) => member.job === "Director" && typeof member.name === "string")
        .map((member) => member.name as string)
    )
  ).slice(0, 4);

  const writerJobs = new Set(["Writer", "Screenplay", "Story", "Characters"]);
  const writers = Array.from(
    new Set(
      crew
        .filter(
          (member) =>
            (member.department === "Writing" || (member.job && writerJobs.has(member.job))) &&
            typeof member.name === "string"
        )
        .map((member) => member.name as string)
    )
  ).slice(0, 4);

  const cast: TmdbCastMember[] = castRaw
    .filter((member): member is RawTmdbCast & { name: string } => typeof member.name === "string")
    .slice(0, 6)
    .map((member) => ({
      name: member.name,
      character: typeof member.character === "string" ? member.character : "",
    }));

  const genres = (Array.isArray(data.genres) ? data.genres : [])
    .map((g) => g.name)
    .filter((n): n is string => typeof n === "string" && n.length > 0);

  const keywords = (
    Array.isArray(data.keywords?.keywords) ? data.keywords.keywords : []
  )
    .map((k) => k.name)
    .filter((n): n is string => typeof n === "string" && n.length > 0)
    .slice(0, 15);

  const spokenLanguages = (
    Array.isArray(data.spoken_languages) ? data.spoken_languages : []
  )
    .map((l) => l.english_name || l.name)
    .filter((n): n is string => typeof n === "string" && n.length > 0);

  const productionCountries = (
    Array.isArray(data.production_countries) ? data.production_countries : []
  )
    .map((c) => c.name)
    .filter((n): n is string => typeof n === "string" && n.length > 0);

  return {
    id: data.id,
    title: data.title,
    originalTitle:
      typeof data.original_title === "string" ? data.original_title : data.title,
    releaseYear: parseReleaseYear(data.release_date),
    runtime:
      typeof data.runtime === "number" && data.runtime > 0 ? data.runtime : null,
    genres,
    overview: typeof data.overview === "string" ? data.overview : "",
    tagline: typeof data.tagline === "string" ? data.tagline : "",
    spokenLanguages,
    productionCountries,
    directors,
    writers,
    cast,
    keywords,
    posterPath: typeof data.poster_path === "string" ? data.poster_path : null,
    backdropPath:
      typeof data.backdrop_path === "string" ? data.backdrop_path : null,
    voteAverage:
      typeof data.vote_average === "number" && data.vote_average > 0
        ? Math.round(data.vote_average * 10) / 10
        : null,
    voteCount:
      typeof data.vote_count === "number" && data.vote_count > 0
        ? data.vote_count
        : null,
  };
}
