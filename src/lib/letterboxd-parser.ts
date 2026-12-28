import JSZip from "jszip";
import Papa from "papaparse";
import type {
  DataSource,
  LetterboxdDiaryRow,
  LetterboxdFilmRow,
  LetterboxdProfile,
  LetterboxdRatingRow,
  LetterboxdReviewRow,
  ParsedLetterboxdData,
  ParserErrorCode,
} from "@/types";

export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB total
const MAX_UNCOMPRESSED_BYTES = 20 * 1024 * 1024; // 20 MB zip-bomb safety cap
const MAX_FALLBACK_ZIP_ENTRIES = 10;

const WHITELISTED_PATHS = [
  "ratings.csv",
  "watched.csv",
  "reviews.csv",
  "diary.csv",
  "profile.csv",
  "likes/films.csv",
  "watchlist.csv",
] as const;

type WhitelistedPath = (typeof WHITELISTED_PATHS)[number];

const WHITELIST_SET = new Set<string>(WHITELISTED_PATHS);

const NON_MOVIE_IMDB_TYPES = new Set<string>([
  "tvseries",
  "tvminiseries",
  "tvepisode",
  "podcastseries",
  "podcastepisode",
  "videogame",
]);

export class LetterboxdParseError extends Error {
  readonly code: ParserErrorCode;

  constructor(code: ParserErrorCode) {
    super(code);
    this.name = "LetterboxdParseError";
    this.code = code;
  }
}

type CsvRecord = Record<string, string | undefined>;

function parseCsvRecords(csvText: string): {
  fields: string[];
  rows: CsvRecord[];
} {
  const cleaned = csvText.replace(/^\uFEFF/, "");
  const result = Papa.parse<CsvRecord>(cleaned, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (header) => header.trim(),
  });

  const fields = (result.meta.fields ?? []).map((f) => f.trim());
  return {
    fields,
    rows: result.data.filter(
      (row): row is CsvRecord => typeof row === "object" && row !== null
    ),
  };
}

function getField(row: CsvRecord, ...keys: string[]): string {
  for (const key of keys) {
    const val = row[key];
    if (typeof val === "string") {
      return val.trim();
    }
  }
  return "";
}

function parseYear(raw: string): number | null {
  if (!raw) return null;
  const num = Number.parseInt(raw, 10);
  if (Number.isNaN(num) || num < 1880 || num > 2100) return null;
  return num;
}

function parseRating(raw: string): number | null {
  if (!raw) return null;
  const num = Number.parseFloat(raw);
  if (Number.isNaN(num) || num < 0.5 || num > 5) return null;
  return Math.round(num * 2) / 2;
}

function parseImdbRatingToFiveStar(raw: string): number | null {
  if (!raw) return null;
  const num = Number.parseFloat(raw);
  if (Number.isNaN(num) || num < 1 || num > 10) return null;
  return Math.max(0.5, Math.min(5, Math.round((num / 2) * 2) / 2));
}

function cleanGoogleTitle(rawTitle: string): string {
  return rawTitle
    .replace(/\s+/g, " ")
    .replace(/\s*[-–—:]\s*Season\s+\d+$/i, "")
    .trim();
}

function normalizeTitleKey(title: string): string {
  return title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function parseGoogleDate(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith("1970-")) return null;
  return trimmed;
}

function dedupeFilmRows(rows: LetterboxdFilmRow[]): LetterboxdFilmRow[] {
  const seen = new Set<string>();
  const out: LetterboxdFilmRow[] = [];
  for (const row of rows) {
    const titleKey = normalizeTitleKey(row.title);
    if (!titleKey) continue;
    const key = row.year !== null ? `${titleKey}::${row.year}` : titleKey;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(row);
  }
  return out;
}

function parseBaseFilmRows(rows: CsvRecord[]): LetterboxdFilmRow[] {
  const out: LetterboxdFilmRow[] = [];
  for (const row of rows) {
    const title = getField(row, "Name", "Title");
    if (!title) continue;
    out.push({
      title,
      year: parseYear(getField(row, "Year")),
      letterboxdUri: getField(row, "Letterboxd URI", "URI"),
      date: getField(row, "Date") || null,
    });
  }
  return out;
}

function parseRatingsRows(rows: CsvRecord[]): LetterboxdRatingRow[] {
  const out: LetterboxdRatingRow[] = [];
  for (const row of rows) {
    const title = getField(row, "Name", "Title");
    const rating = parseRating(getField(row, "Rating"));
    if (!title || rating === null) continue;
    out.push({
      title,
      year: parseYear(getField(row, "Year")),
      letterboxdUri: getField(row, "Letterboxd URI", "URI"),
      date: getField(row, "Date") || null,
      rating,
    });
  }
  return out;
}

function parseReviewsRows(rows: CsvRecord[]): LetterboxdReviewRow[] {
  const out: LetterboxdReviewRow[] = [];
  for (const row of rows) {
    const title = getField(row, "Name", "Title");
    if (!title) continue;
    const review = getField(row, "Review");
    if (!review) continue;
    const rewatchRaw = getField(row, "Rewatch").toLowerCase();
    out.push({
      title,
      year: parseYear(getField(row, "Year")),
      letterboxdUri: getField(row, "Letterboxd URI", "URI"),
      date: getField(row, "Date") || null,
      watchedDate: getField(row, "Watched Date") || null,
      rating: parseRating(getField(row, "Rating")),
      rewatch: rewatchRaw === "yes" || rewatchRaw === "true",
      review,
    });
  }
  return out;
}

function parseDiaryRows(rows: CsvRecord[]): LetterboxdDiaryRow[] {
  const out: LetterboxdDiaryRow[] = [];
  for (const row of rows) {
    const title = getField(row, "Name", "Title");
    if (!title) continue;
    const rewatchRaw = getField(row, "Rewatch").toLowerCase();
    out.push({
      title,
      year: parseYear(getField(row, "Year")),
      letterboxdUri: getField(row, "Letterboxd URI", "URI"),
      date: getField(row, "Date") || null,
      watchedDate: getField(row, "Watched Date") || null,
      rating: parseRating(getField(row, "Rating")),
      rewatch: rewatchRaw === "yes" || rewatchRaw === "true",
    });
  }
  return out;
}

function parseProfileRows(rows: CsvRecord[]): LetterboxdProfile | null {
  if (rows.length === 0) return null;
  const row = rows[0];
  const username = getField(row, "Username") || null;
  const givenName = getField(row, "Given Name");
  const familyName = getField(row, "Family Name");
  const fullName = `${givenName} ${familyName}`.trim() || null;
  const favRaw = getField(row, "Favorite Films");
  const favoriteFilmUris = favRaw
    ? favRaw
        .split(",")
        .map((item) => item.trim())
        .filter((item) => item.length > 0)
        .slice(0, 4)
    : [];

  return {
    username,
    displayName: fullName,
    favoriteFilmUris,
  };
}

function isImdbCsv(lowerFields: Set<string>): boolean {
  const hasConst = lowerFields.has("const");
  const hasTitle =
    lowerFields.has("title") || lowerFields.has("original title");
  const hasImdbMarker =
    lowerFields.has("your rating") ||
    lowerFields.has("title type") ||
    lowerFields.has("imdb rating");
  return hasConst && hasTitle && hasImdbMarker;
}

function mergeTopCounts(
  target: Map<string, number>,
  rawCsvList: string
): void {
  if (!rawCsvList) return;
  for (const part of rawCsvList.split(",")) {
    const clean = part.trim();
    if (!clean) continue;
    target.set(clean, (target.get(clean) ?? 0) + 1);
  }
}

function topEntries(counts: Map<string, number>, limit: number): string[] {
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([label]) => label);
}

function applyImdbCsv(
  rows: CsvRecord[],
  lowerFields: Set<string>,
  target: ParsedLetterboxdData,
  genreCounts: Map<string, number>,
  directorCounts: Map<string, number>,
  label: string
): void {
  const movieFiltered = rows.filter((row) => {
    const typeVal = getField(row, "Title Type").toLowerCase();
    if (!typeVal) return true;
    return !NON_MOVIE_IMDB_TYPES.has(typeVal);
  });
  const effectiveRows = movieFiltered.length > 0 ? movieFiltered : rows;
  const hasYourRating = lowerFields.has("your rating");

  if (!hasYourRating) {
    for (const row of effectiveRows) {
      const title = getField(row, "Title", "Original Title");
      if (!title) continue;
      target.watchlist.push({
        title,
        year: parseYear(getField(row, "Year")),
        letterboxdUri: getField(row, "URL", "Const"),
        date: getField(row, "Created", "Date Rated") || null,
      });
    }
    target.detectedFiles.push(label);
    return;
  }

  let ratedAdded = 0;
  for (const row of effectiveRows) {
    const title = getField(row, "Title", "Original Title");
    if (!title) continue;
    const year = parseYear(getField(row, "Year"));
    const uri = getField(row, "URL", "Const");
    const date = getField(row, "Date Rated", "Created") || null;
    const normalized = parseImdbRatingToFiveStar(getField(row, "Your Rating"));

    if (normalized !== null) {
      ratedAdded += 1;
      target.ratings.push({
        title,
        year,
        letterboxdUri: uri,
        date,
        rating: normalized,
      });
      target.watched.push({
        title,
        year,
        letterboxdUri: uri,
        date,
      });
      if (normalized >= 4.0) {
        mergeTopCounts(genreCounts, getField(row, "Genres"));
        mergeTopCounts(directorCounts, getField(row, "Directors"));
      }
    } else {
      target.watchlist.push({
        title,
        year,
        letterboxdUri: uri,
        date,
      });
    }
  }

  if (ratedAdded === 0 && label.toLowerCase().includes("watchlist")) {
    target.detectedFiles.push(label);
    return;
  }
  target.detectedFiles.push(label);
}

function applyGoogleTakeoutJson(
  rawText: string,
  target: ParsedLetterboxdData,
  label: string
): { recognisedMedia: boolean; ignoredProvidersOnly: boolean } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText.replace(/^\uFEFF/, ""));
  } catch {
    throw new LetterboxdParseError("INVALID_JSON_FORMAT");
  }

  if (!Array.isArray(parsed)) {
    throw new LetterboxdParseError("INVALID_JSON_FORMAT");
  }

  let foundSearchQuery = false;
  let foundProviderOnly = false;

  for (const item of parsed) {
    if (typeof item !== "object" || item === null || Array.isArray(item)) {
      continue;
    }
    const rec = item as Record<string, unknown>;
    const rawQuery =
      typeof rec["Search Query"] === "string" ? rec["Search Query"] : "";
    const hasProvider = typeof rec["Provider Name"] === "string";

    if (!rawQuery.trim()) {
      if (hasProvider) {
        foundProviderOnly = true;
      }
      continue;
    }

    const cleanedTitle = cleanGoogleTitle(rawQuery);
    if (!cleanedTitle) continue;
    foundSearchQuery = true;

    const date =
      parseGoogleDate(rec["Published"]) ?? parseGoogleDate(rec["Updated"]);
    const thumbsRaw =
      typeof rec["Thumbs Rating"] === "string"
        ? rec["Thumbs Rating"].trim().toLowerCase()
        : "";

    const filmRow: LetterboxdFilmRow = {
      title: cleanedTitle,
      year: null,
      letterboxdUri: "",
      date,
    };

    target.watched.push(filmRow);

    if (thumbsRaw === "thumbs up") {
      target.binaryLikes.push(filmRow);
      target.likes.push(filmRow);
    } else if (thumbsRaw === "thumbs down") {
      target.binaryDislikes.push(filmRow);
    }
  }

  if (foundSearchQuery) {
    target.detectedFiles.push(label);
  }

  return {
    recognisedMedia: foundSearchQuery,
    ignoredProvidersOnly: !foundSearchQuery && foundProviderOnly,
  };
}

function normalizeZipEntryPath(rawPath: string): WhitelistedPath | null {
  const clean = rawPath.replace(/\\/g, "/").replace(/^\/+/, "");
  if (!clean || clean.includes("..")) return null;
  if (clean.toLowerCase().startsWith("__macosx/")) return null;

  const lower = clean.toLowerCase();
  if (WHITELIST_SET.has(lower)) {
    return lower as WhitelistedPath;
  }

  const parts = lower.split("/");
  if (parts.length >= 2) {
    const stripped = parts.slice(1).join("/");
    if (WHITELIST_SET.has(stripped)) {
      return stripped as WhitelistedPath;
    }
  }

  return null;
}

interface JSZipStreamHelper {
  on(event: "data", cb: (chunk: Uint8Array) => void): JSZipStreamHelper;
  on(event: "error", cb: (err: unknown) => void): JSZipStreamHelper;
  on(event: "end", cb: () => void): JSZipStreamHelper;
  pause(): JSZipStreamHelper;
  resume(): JSZipStreamHelper;
}

interface JSZipStreamableObject extends JSZip.JSZipObject {
  internalStream(type: "uint8array"): JSZipStreamHelper;
}

function readZipEntryWithLimit(
  entry: JSZip.JSZipObject,
  remainingBytes: number
): Promise<{ text: string; byteLength: number }> {
  const streamable = entry as JSZipStreamableObject;
  return new Promise((resolve, reject) => {
    const chunks: Uint8Array[] = [];
    let total = 0;
    let settled = false;

    const fail = (err: unknown) => {
      if (!settled) {
        settled = true;
        reject(err);
      }
    };

    const internalStream = streamable.internalStream("uint8array");
    internalStream
      .on("data", (chunk: Uint8Array) => {
        if (settled) return;
        total += chunk.byteLength;
        if (total > remainingBytes) {
          settled = true;
          try {
            internalStream.pause();
          } catch {
            // ignore pause errors
          }
          reject(new LetterboxdParseError("ZIP_BOMB_LIMIT"));
          return;
        }
        chunks.push(chunk);
      })
      .on("error", (err: unknown) => fail(err))
      .on("end", () => {
        if (settled) return;
        settled = true;
        const merged = new Uint8Array(total);
        let offset = 0;
        for (const chunk of chunks) {
          merged.set(chunk, offset);
          offset += chunk.byteLength;
        }
        const decoder = new TextDecoder("utf-8", { fatal: false });
        resolve({
          text: decoder.decode(merged),
          byteLength: total,
        });
      })
      .resume();
  });
}

function createEmptyParsed(
  sourceFileName: string,
  sourceType: DataSource = "letterboxd"
): ParsedLetterboxdData {
  return {
    sourceType,
    sourceFileName,
    ratings: [],
    watched: [],
    reviews: [],
    diary: [],
    profile: null,
    likes: [],
    watchlist: [],
    binaryLikes: [],
    binaryDislikes: [],
    detectedFiles: [],
  };
}

function hasUsableData(parsed: ParsedLetterboxdData): boolean {
  return (
    parsed.ratings.length > 0 ||
    parsed.watched.length > 0 ||
    parsed.binaryLikes.length > 0 ||
    parsed.binaryDislikes.length > 0
  );
}

function finalizeParsed(
  parsed: ParsedLetterboxdData,
  genreCounts: Map<string, number>,
  directorCounts: Map<string, number>
): ParsedLetterboxdData {
  if (parsed.sourceType === "google_takeout") {
    parsed.watched = dedupeFilmRows(parsed.watched);
    parsed.binaryLikes = dedupeFilmRows(parsed.binaryLikes);
    parsed.binaryDislikes = dedupeFilmRows(parsed.binaryDislikes);
    parsed.likes = dedupeFilmRows(parsed.likes);
  } else if (parsed.sourceType === "imdb") {
    parsed.extraSignals = {
      topGenres: topEntries(genreCounts, 8),
      topDirectors: topEntries(directorCounts, 8),
    };
  }
  return parsed;
}

async function parseZipExport(file: File): Promise<ParsedLetterboxdData> {
  let zip: JSZip;
  try {
    const buffer = await file.arrayBuffer();
    zip = await JSZip.loadAsync(buffer);
  } catch {
    throw new LetterboxdParseError("CORRUPTED_ZIP");
  }

  // 1. Primary path: strict Letterboxd whitelist
  const matchedEntries = new Map<WhitelistedPath, JSZip.JSZipObject>();
  zip.forEach((relativePath, entry) => {
    if (entry.dir) return;
    const normalized = normalizeZipEntryPath(relativePath);
    if (normalized && !matchedEntries.has(normalized)) {
      matchedEntries.set(normalized, entry);
    }
  });

  const genreCounts = new Map<string, number>();
  const directorCounts = new Map<string, number>();
  let remainingBytes = MAX_UNCOMPRESSED_BYTES;

  if (matchedEntries.size > 0) {
    const parsed = createEmptyParsed(file.name, "letterboxd");
    for (const [whitelistedPath, entry] of matchedEntries.entries()) {
      const { text, byteLength } = await readZipEntryWithLimit(
        entry,
        remainingBytes
      );
      remainingBytes -= byteLength;
      const { fields, rows } = parseCsvRecords(text);
      const lowerFields = new Set(fields.map((f) => f.toLowerCase()));

      if (whitelistedPath === "ratings.csv" && isImdbCsv(lowerFields)) {
        parsed.sourceType = "imdb";
        applyImdbCsv(
          rows,
          lowerFields,
          parsed,
          genreCounts,
          directorCounts,
          whitelistedPath
        );
        continue;
      }

      parsed.detectedFiles.push(whitelistedPath);
      switch (whitelistedPath) {
        case "ratings.csv":
          parsed.ratings = parseRatingsRows(rows);
          break;
        case "watched.csv":
          parsed.watched = parseBaseFilmRows(rows);
          break;
        case "reviews.csv":
          parsed.reviews = parseReviewsRows(rows);
          break;
        case "diary.csv":
          parsed.diary = parseDiaryRows(rows);
          break;
        case "profile.csv":
          parsed.profile = parseProfileRows(rows);
          break;
        case "likes/films.csv":
          parsed.likes = parseBaseFilmRows(rows);
          break;
        case "watchlist.csv":
          parsed.watchlist = parseBaseFilmRows(rows);
          break;
      }
    }

    if (hasUsableData(parsed)) {
      return finalizeParsed(parsed, genreCounts, directorCounts);
    }
  }

  // 2. Fallback path: scan up to 10 .csv/.json entries inside ZIP for IMDb or Google Takeout
  const fallbackEntries: { path: string; entry: JSZip.JSZipObject }[] = [];
  zip.forEach((relativePath, entry) => {
    if (entry.dir) return;
    const clean = relativePath.replace(/\\/g, "/").replace(/^\/+/, "");
    if (!clean || clean.includes("..")) return;
    const lower = clean.toLowerCase();
    if (lower.startsWith("__macosx/")) return;
    if (lower.endsWith(".csv") || lower.endsWith(".json")) {
      fallbackEntries.push({ path: clean, entry });
    }
  });

  const parsedFallback = createEmptyParsed(file.name, "letterboxd");
  let detectedImdb = false;
  let detectedGoogle = false;

  for (const item of fallbackEntries.slice(0, MAX_FALLBACK_ZIP_ENTRIES)) {
    const { text, byteLength } = await readZipEntryWithLimit(
      item.entry,
      remainingBytes
    );
    remainingBytes -= byteLength;
    const lower = item.path.toLowerCase();

    if (lower.endsWith(".csv")) {
      const { fields, rows } = parseCsvRecords(text);
      const lowerFields = new Set(fields.map((f) => f.toLowerCase()));
      if (isImdbCsv(lowerFields)) {
        detectedImdb = true;
        applyImdbCsv(
          rows,
          lowerFields,
          parsedFallback,
          genreCounts,
          directorCounts,
          item.path
        );
      }
    } else if (lower.endsWith(".json")) {
      try {
        const res = applyGoogleTakeoutJson(text, parsedFallback, item.path);
        if (res.recognisedMedia) {
          detectedGoogle = true;
        }
      } catch {
        // Ignore unrelated JSON files inside a general Takeout archive
      }
    }
  }

  if (detectedImdb && !detectedGoogle) {
    parsedFallback.sourceType = "imdb";
  } else if (detectedGoogle) {
    parsedFallback.sourceType = "google_takeout";
  }

  if (!hasUsableData(parsedFallback)) {
    throw new LetterboxdParseError("NO_WATCHED_OR_RATINGS");
  }

  return finalizeParsed(parsedFallback, genreCounts, directorCounts);
}

function formatSourceFileLabel(files: File[]): string {
  if (files.length === 1) return files[0].name;
  return `${files[0].name} (+${files.length - 1})`;
}

export async function parseImportFiles(
  files: File[]
): Promise<ParsedLetterboxdData> {
  if (files.length === 0) {
    throw new LetterboxdParseError("NO_WATCHED_OR_RATINGS");
  }

  let totalSize = 0;
  for (const file of files) {
    totalSize += file.size;
  }
  if (totalSize > MAX_FILE_SIZE_BYTES) {
    throw new LetterboxdParseError("FILE_TOO_LARGE");
  }

  for (const file of files) {
    const lower = file.name.toLowerCase();
    if (
      !lower.endsWith(".zip") &&
      !lower.endsWith(".csv") &&
      !lower.endsWith(".json")
    ) {
      throw new LetterboxdParseError("UNSUPPORTED_FILE_TYPE");
    }
  }

  const zipFiles = files.filter((f) => f.name.toLowerCase().endsWith(".zip"));
  if (zipFiles.length > 0 && files.length === 1) {
    return parseZipExport(zipFiles[0]);
  }

  const parsed = createEmptyParsed(formatSourceFileLabel(files), "letterboxd");
  const genreCounts = new Map<string, number>();
  const directorCounts = new Map<string, number>();

  let sawImdb = false;
  let sawLetterboxd = false;
  let sawGoogle = false;
  let sawOnlyProvidersJson = false;

  for (const file of files) {
    const lower = file.name.toLowerCase();

    if (lower.endsWith(".zip")) {
      const zipParsed = await parseZipExport(file);
      if (zipParsed.sourceType === "imdb") sawImdb = true;
      if (zipParsed.sourceType === "google_takeout") sawGoogle = true;
      if (zipParsed.sourceType === "letterboxd") sawLetterboxd = true;
      parsed.ratings.push(...zipParsed.ratings);
      parsed.watched.push(...zipParsed.watched);
      parsed.reviews.push(...zipParsed.reviews);
      parsed.diary.push(...zipParsed.diary);
      parsed.likes.push(...zipParsed.likes);
      parsed.watchlist.push(...zipParsed.watchlist);
      parsed.binaryLikes.push(...zipParsed.binaryLikes);
      parsed.binaryDislikes.push(...zipParsed.binaryDislikes);
      if (!parsed.profile && zipParsed.profile) {
        parsed.profile = zipParsed.profile;
      }
      parsed.detectedFiles.push(...zipParsed.detectedFiles);
      continue;
    }

    if (lower.endsWith(".json")) {
      const text = await file.text();
      const result = applyGoogleTakeoutJson(text, parsed, file.name);
      if (result.recognisedMedia) {
        sawGoogle = true;
      } else if (result.ignoredProvidersOnly) {
        sawOnlyProvidersJson = true;
      }
      continue;
    }

    if (lower.endsWith(".csv")) {
      const text = await file.text();
      const { fields, rows } = parseCsvRecords(text);
      const lowerFields = new Set(fields.map((f) => f.toLowerCase()));

      if (isImdbCsv(lowerFields)) {
        sawImdb = true;
        applyImdbCsv(
          rows,
          lowerFields,
          parsed,
          genreCounts,
          directorCounts,
          file.name
        );
        continue;
      }

      const hasName = lowerFields.has("name") || lowerFields.has("title");
      if (!hasName) {
        throw new LetterboxdParseError("INVALID_CSV_FORMAT");
      }

      sawLetterboxd = true;
      const hasRating = lowerFields.has("rating");
      const hasReview = lowerFields.has("review");

      if (hasReview) {
        parsed.reviews.push(...parseReviewsRows(rows));
        parsed.ratings.push(...parseRatingsRows(rows));
        parsed.watched.push(...parseBaseFilmRows(rows));
        parsed.detectedFiles.push("reviews.csv");
      } else if (hasRating) {
        parsed.ratings.push(...parseRatingsRows(rows));
        parsed.detectedFiles.push("ratings.csv");
      } else {
        parsed.watched.push(...parseBaseFilmRows(rows));
        parsed.detectedFiles.push("watched.csv");
      }
    }
  }

  if (sawGoogle && !sawImdb && !sawLetterboxd) {
    parsed.sourceType = "google_takeout";
  } else if (sawImdb && !sawLetterboxd) {
    parsed.sourceType = "imdb";
  } else {
    parsed.sourceType = "letterboxd";
  }

  if (!hasUsableData(parsed)) {
    if (sawOnlyProvidersJson && !sawImdb && !sawLetterboxd) {
      throw new LetterboxdParseError("INVALID_JSON_FORMAT");
    }
    throw new LetterboxdParseError("NO_WATCHED_OR_RATINGS");
  }

  return finalizeParsed(parsed, genreCounts, directorCounts);
}

export async function parseLetterboxdFile(
  file: File
): Promise<ParsedLetterboxdData> {
  return parseImportFiles([file]);
}
