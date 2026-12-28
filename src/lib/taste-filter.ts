import type {
  AnchorFilm,
  DecadeStat,
  LetterboxdFilmRow,
  LibraryMatchStatus,
  LocalLibraryIndex,
  LocalStats,
  ParsedLetterboxdData,
  RatedMapEntry,
  RatingBucket,
  ReviewSignal,
  TasteSignalPayload,
  TmdbMovieDetails,
} from "@/types";

const MAX_FAVORITES = 4;
const MAX_REWATCHED = 25;
const MAX_LIKED = 30;
const MAX_HIGH_RATED = 80;
const MAX_LOW_RATED = 55;
const MAX_MID_RATED = 30;
const MAX_REVIEWS_TOTAL = 30;
const MAX_REVIEWS_HIGH = 15;
const MAX_REVIEWS_LOW = 15;
const MAX_REVIEW_EXCERPT_CHARS = 280;
const MAX_WATCHED_SAMPLE = 60;

const RATING_STEPS = [0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0, 4.5, 5.0];

export function normalizeTitle(title: string): string {
  return title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeFilmKey(title: string, year?: number | null): string {
  const cleanTitle = normalizeTitle(title);
  if (typeof year === "number" && Number.isFinite(year)) {
    return `${cleanTitle}::${year}`;
  }
  return `${cleanTitle}::unknown`;
}

function normalizeUri(uri: string): string {
  return uri.trim().toLowerCase().replace(/\/+$/, "");
}

function truncateExcerpt(text: string, maxLen: number): string {
  const collapsed = text.replace(/\s+/g, " ").trim();
  if (collapsed.length <= maxLen) return collapsed;
  const sliced = collapsed.slice(0, maxLen);
  const lastSpace = sliced.lastIndexOf(" ");
  if (lastSpace > maxLen * 0.7) {
    return `${sliced.slice(0, lastSpace).trim()}…`;
  }
  return `${sliced.trim()}…`;
}

function dedupeByKey(films: AnchorFilm[]): AnchorFilm[] {
  const seen = new Set<string>();
  const out: AnchorFilm[] = [];
  for (const film of films) {
    const key = normalizeFilmKey(film.title, film.year);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(film);
  }
  return out;
}

function sampleEvenly<T>(items: T[], limit: number): T[] {
  if (items.length <= limit) return items;
  if (limit <= 0) return [];
  const step = items.length / limit;
  const out: T[] = [];
  for (let i = 0; i < limit; i++) {
    out.push(items[Math.floor(i * step)]);
  }
  return out;
}

function sampleBalancedByDecade<T extends { year: number | null }>(
  items: T[],
  limit: number
): T[] {
  if (items.length <= limit) return items;
  if (limit <= 0) return [];

  const buckets = new Map<number, T[]>();
  for (const item of items) {
    const decade =
      item.year !== null && Number.isFinite(item.year)
        ? Math.floor(item.year / 10) * 10
        : -1;
    const bucket = buckets.get(decade);
    if (bucket) {
      bucket.push(item);
    } else {
      buckets.set(decade, [item]);
    }
  }

  const sortedKeys = Array.from(buckets.keys()).sort((a, b) => {
    if (a === -1) return 1;
    if (b === -1) return -1;
    return b - a;
  });

  const out: T[] = [];
  let round = 0;
  while (out.length < limit) {
    let addedInRound = false;
    for (const key of sortedKeys) {
      const bucket = buckets.get(key);
      if (!bucket || round >= bucket.length) continue;
      out.push(bucket[round]);
      addedInRound = true;
      if (out.length >= limit) break;
    }
    if (!addedInRound) break;
    round += 1;
  }

  return out;
}

function sortByDateDesc<T extends { date: string | null }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const da = a.date ?? "";
    const db = b.date ?? "";
    return db.localeCompare(da);
  });
}

export interface BuiltTasteArtifacts {
  localStats: LocalStats;
  signalPayload: TasteSignalPayload;
  libraryIndex: LocalLibraryIndex;
}

export function buildTasteArtifacts(
  parsed: ParsedLetterboxdData
): BuiltTasteArtifacts {
  // Build lookup maps by normalized key and URI
  const uriToFilm = new Map<string, { title: string; year: number | null; rating: number | null }>();
  const ratedByKey = new Map<string, RatedMapEntry>();
  const watchedKeySet = new Set<string>();
  const watchedTitleSet = new Set<string>();
  const watchedMetaByKey = new Map<string, { title: string; year: number | null }>();
  const watchlistKeySet = new Set<string>();

  const registerUri = (film: LetterboxdFilmRow, rating: number | null) => {
    if (!film.letterboxdUri) return;
    const norm = normalizeUri(film.letterboxdUri);
    const existing = uriToFilm.get(norm);
    uriToFilm.set(norm, {
      title: film.title,
      year: film.year ?? existing?.year ?? null,
      rating: rating ?? existing?.rating ?? null,
    });
  };

  for (const row of parsed.watched) {
    const key = normalizeFilmKey(row.title, row.year);
    watchedKeySet.add(key);
    if (row.year === null) {
      const nt = normalizeTitle(row.title);
      if (nt) watchedTitleSet.add(nt);
    }
    watchedMetaByKey.set(key, { title: row.title, year: row.year });
    registerUri(row, null);
  }

  for (const row of parsed.ratings) {
    const key = normalizeFilmKey(row.title, row.year);
    watchedKeySet.add(key);
    watchedMetaByKey.set(key, { title: row.title, year: row.year });
    ratedByKey.set(key, {
      title: row.title,
      year: row.year,
      rating: row.rating,
    });
    registerUri(row, row.rating);
  }

  for (const row of parsed.diary) {
    const key = normalizeFilmKey(row.title, row.year);
    watchedKeySet.add(key);
    if (!watchedMetaByKey.has(key)) {
      watchedMetaByKey.set(key, { title: row.title, year: row.year });
    }
    if (row.rating !== null && !ratedByKey.has(key)) {
      ratedByKey.set(key, {
        title: row.title,
        year: row.year,
        rating: row.rating,
      });
    }
    registerUri(row, row.rating);
  }

  for (const row of parsed.reviews) {
    const key = normalizeFilmKey(row.title, row.year);
    watchedKeySet.add(key);
    if (!watchedMetaByKey.has(key)) {
      watchedMetaByKey.set(key, { title: row.title, year: row.year });
    }
    if (row.rating !== null && !ratedByKey.has(key)) {
      ratedByKey.set(key, {
        title: row.title,
        year: row.year,
        rating: row.rating,
      });
    }
    registerUri(row, row.rating);
  }

  for (const row of parsed.likes) {
    registerUri(row, ratedByKey.get(normalizeFilmKey(row.title, row.year))?.rating ?? null);
  }

  for (const row of parsed.watchlist) {
    watchlistKeySet.add(normalizeFilmKey(row.title, row.year));
  }

  // Exact local statistics
  const allRatedEntries = Array.from(ratedByKey.values());
  const bucketCounts = new Map<number, number>();
  for (const step of RATING_STEPS) {
    bucketCounts.set(step, 0);
  }

  let ratingSum = 0;
  for (const entry of allRatedEntries) {
    const snapped = Math.round(entry.rating * 2) / 2;
    bucketCounts.set(snapped, (bucketCounts.get(snapped) ?? 0) + 1);
    ratingSum += entry.rating;
  }

  const ratingDistribution: RatingBucket[] = RATING_STEPS.map((step) => ({
    rating: step,
    count: bucketCounts.get(step) ?? 0,
  }));

  const averageRating =
    allRatedEntries.length > 0
      ? Math.round((ratingSum / allRatedEntries.length) * 100) / 100
      : null;

  // Decade breakdown across all watched unique films
  const decadeAccumulator = new Map<
    string,
    { count: number; ratingSum: number; ratedCount: number }
  >();
  for (const [key, meta] of watchedMetaByKey.entries()) {
    if (!meta.year) continue;
    const decadeStart = Math.floor(meta.year / 10) * 10;
    const label = `${decadeStart}s`;
    const bucket = decadeAccumulator.get(label) ?? {
      count: 0,
      ratingSum: 0,
      ratedCount: 0,
    };
    bucket.count += 1;
    const rated = ratedByKey.get(key);
    if (rated) {
      bucket.ratingSum += rated.rating;
      bucket.ratedCount += 1;
    }
    decadeAccumulator.set(label, bucket);
  }

  const decadeBreakdown: DecadeStat[] = Array.from(decadeAccumulator.entries())
    .map(([decade, data]) => ({
      decade,
      count: data.count,
      avgRating:
        data.ratedCount > 0
          ? Math.round((data.ratingSum / data.ratedCount) * 100) / 100
          : null,
    }))
    .sort((a, b) => a.decade.localeCompare(b.decade));

  // 1. Top 4 favorites from profile.csv
  const favorites: AnchorFilm[] = [];
  if (parsed.profile?.favoriteFilmUris.length) {
    for (const rawUri of parsed.profile.favoriteFilmUris.slice(0, MAX_FAVORITES)) {
      const found = uriToFilm.get(normalizeUri(rawUri));
      if (found) {
        favorites.push({
          title: found.title,
          year: found.year,
          rating: found.rating,
          source: "favorite",
        });
      }
    }
  }

  // 2. Rewatched films from diary.csv
  const rewatchedRaw: AnchorFilm[] = parsed.diary
    .filter((entry) => entry.rewatch)
    .map((entry) => {
      const key = normalizeFilmKey(entry.title, entry.year);
      return {
        title: entry.title,
        year: entry.year,
        rating: entry.rating ?? ratedByKey.get(key)?.rating ?? null,
        source: "rewatch" as const,
      };
    });
  const rewatched = dedupeByKey(rewatchedRaw).slice(0, MAX_REWATCHED);

  // 3. Liked films from likes/films.csv (top 30 most recent / highest rated)
  const sortedLikes = sortByDateDesc(parsed.likes)
    .map((row) => {
      const key = normalizeFilmKey(row.title, row.year);
      return {
        title: row.title,
        year: row.year,
        rating: ratedByKey.get(key)?.rating ?? null,
        source: "liked" as const,
        date: row.date ?? "",
      };
    })
    .sort((a, b) => {
      const ratingDiff = (b.rating ?? -1) - (a.rating ?? -1);
      if (ratingDiff !== 0) return ratingDiff;
      return b.date.localeCompare(a.date);
    });
  const liked = dedupeByKey(
    sortedLikes.map(({ title, year, rating, source }) => ({
      title,
      year,
      rating,
      source,
    }))
  ).slice(0, MAX_LIKED);

  // 4. High-rated films (4.5 - 5.0 prioritized + 4.0 stars included, balanced by decade)
  const topHighAll = allRatedEntries
    .filter((entry) => entry.rating >= 4.5)
    .sort((a, b) => b.rating - a.rating || a.title.localeCompare(b.title))
    .map((entry): AnchorFilm => ({
      title: entry.title,
      year: entry.year,
      rating: entry.rating,
      source: "high",
    }));
  const fourStarAll = allRatedEntries
    .filter((entry) => entry.rating === 4.0)
    .sort((a, b) => a.title.localeCompare(b.title))
    .map((entry): AnchorFilm => ({
      title: entry.title,
      year: entry.year,
      rating: entry.rating,
      source: "high",
    }));
  const topSample = sampleBalancedByDecade(topHighAll, 55);
  const fourStarSample = sampleBalancedByDecade(
    fourStarAll,
    MAX_HIGH_RATED - topSample.length
  );
  const highRated = [...topSample, ...fourStarSample];

  // 5. Low-rated films (0.5 - 2.0 stars, balanced by decade)
  const lowAll = allRatedEntries
    .filter((entry) => entry.rating <= 2.0)
    .sort((a, b) => a.rating - b.rating || a.title.localeCompare(b.title))
    .map((entry): AnchorFilm => ({
      title: entry.title,
      year: entry.year,
      rating: entry.rating,
      source: "low",
    }));
  const lowRated = sampleBalancedByDecade(lowAll, MAX_LOW_RATED);

  // 6. Mid-rated sample (2.5 - 3.5 stars, balanced by decade)
  const midAll = allRatedEntries
    .filter((entry) => entry.rating >= 2.5 && entry.rating <= 3.5)
    .sort((a, b) => a.rating - b.rating || a.title.localeCompare(b.title))
    .map((entry): AnchorFilm => ({
      title: entry.title,
      year: entry.year,
      rating: entry.rating,
      source: "mid",
    }));
  const midRated = sampleBalancedByDecade(midAll, MAX_MID_RATED);

  // 7. Reviews prioritized by substantial text, split high/low, cap 30
  const substantialReviews = parsed.reviews
    .map((entry) => {
      const key = normalizeFilmKey(entry.title, entry.year);
      const effectiveRating = entry.rating ?? ratedByKey.get(key)?.rating ?? null;
      return {
        title: entry.title,
        year: entry.year,
        rating: effectiveRating,
        excerpt: truncateExcerpt(entry.review, MAX_REVIEW_EXCERPT_CHARS),
        rawLength: entry.review.trim().length,
      };
    })
    .filter((entry) => entry.rawLength >= 25)
    .sort((a, b) => b.rawLength - a.rawLength);

  const highReviews = substantialReviews.filter(
    (entry) => entry.rating !== null && entry.rating >= 4.0
  );
  const lowReviews = substantialReviews.filter(
    (entry) => entry.rating !== null && entry.rating <= 2.5
  );
  const neutralReviews = substantialReviews.filter(
    (entry) => entry.rating === null || (entry.rating > 2.5 && entry.rating < 4.0)
  );

  const selectedReviewsRaw = [
    ...highReviews.slice(0, MAX_REVIEWS_HIGH),
    ...lowReviews.slice(0, MAX_REVIEWS_LOW),
  ];

  const remainingSlots = MAX_REVIEWS_TOTAL - selectedReviewsRaw.length;
  if (remainingSlots > 0) {
    const usedKeys = new Set(
      selectedReviewsRaw.map((r) => normalizeFilmKey(r.title, r.year))
    );
    const backfill = [...lowReviews, ...highReviews, ...neutralReviews].filter(
      (r) => !usedKeys.has(normalizeFilmKey(r.title, r.year))
    );
    selectedReviewsRaw.push(...backfill.slice(0, remainingSlots));
  }

  const reviews: ReviewSignal[] = selectedReviewsRaw
    .slice(0, MAX_REVIEWS_TOTAL)
    .map(({ title, year, rating, excerpt }) => ({
      title,
      year,
      rating,
      excerpt,
    }));

  // 8. Binary feedback signals for Google Takeout
  const thumbsUp: AnchorFilm[] =
    parsed.binaryLikes.length > 0
      ? dedupeByKey(
          parsed.binaryLikes.map((row): AnchorFilm => ({
            title: row.title,
            year: row.year,
            rating: null,
            source: "liked",
          }))
        ).slice(0, 60)
      : [];

  const thumbsDown: AnchorFilm[] =
    parsed.binaryDislikes.length > 0
      ? dedupeByKey(
          parsed.binaryDislikes.map((row): AnchorFilm => ({
            title: row.title,
            year: row.year,
            rating: null,
            source: "low",
          }))
        ).slice(0, 50)
      : [];

  // 9. Watched-only fallback sample when totalRated < 5
  const watchedSample: AnchorFilm[] =
    allRatedEntries.length < 5
      ? sampleEvenly(
          Array.from(watchedMetaByKey.values()).map((meta): AnchorFilm => ({
            title: meta.title,
            year: meta.year,
            rating: ratedByKey.get(normalizeFilmKey(meta.title, meta.year))?.rating ?? null,
            source: "watched",
          })),
          MAX_WATCHED_SAMPLE
        )
      : [];

  const topDecades = [...decadeBreakdown]
    .sort((a, b) => b.count - a.count)
    .slice(0, 4)
    .map((d) => d.decade);

  const localStats: LocalStats = {
    sourceType: parsed.sourceType,
    totalWatched: watchedKeySet.size,
    totalRated: allRatedEntries.length,
    averageRating,
    ratingDistribution,
    decadeBreakdown,
    reviewCount: parsed.reviews.length,
    rewatchCount: rewatched.length,
    watchlistCount: watchlistKeySet.size,
    likesCount: parsed.likes.length,
    thumbsUpCount: thumbsUp.length,
    thumbsDownCount: thumbsDown.length,
  };

  const signalPayload: TasteSignalPayload = {
    sourceType: parsed.sourceType,
    favorites,
    rewatched,
    liked,
    highRated,
    lowRated,
    midRated,
    reviews,
    watchedSample,
    ...(thumbsUp.length > 0 ? { thumbsUp } : {}),
    ...(thumbsDown.length > 0 ? { thumbsDown } : {}),
    ...(parsed.extraSignals?.topGenres.length
      ? { imdbTopGenres: parsed.extraSignals.topGenres }
      : {}),
    ...(parsed.extraSignals?.topDirectors.length
      ? { imdbTopDirectors: parsed.extraSignals.topDirectors }
      : {}),
    statsSummary: {
      totalWatched: localStats.totalWatched,
      totalRated: localStats.totalRated,
      averageRating: localStats.averageRating,
      lowRatedCount:
        parsed.sourceType === "google_takeout"
          ? thumbsDown.length
          : lowAll.length,
      highRatedCount:
        parsed.sourceType === "google_takeout"
          ? thumbsUp.length
          : topHighAll.length,
      reviewCount: localStats.reviewCount,
      rewatchCount: localStats.rewatchCount,
      topDecades,
    },
  };

  // Compact anchor pool for movie evaluation (favorites, rewatched, highs, lows, thumbs, watched sample)
  const anchorFilms = dedupeByKey([
    ...favorites,
    ...rewatched,
    ...sampleBalancedByDecade(highRated, 65),
    ...thumbsUp.slice(0, 35),
    ...lowRated.slice(0, 50),
    ...thumbsDown.slice(0, 35),
    ...midRated.slice(0, 20),
    ...watchedSample.slice(0, 20),
  ]);

  const ratedMap: Record<string, RatedMapEntry> = {};
  for (const [key, entry] of ratedByKey.entries()) {
    ratedMap[key] = entry;
  }

  const libraryIndex: LocalLibraryIndex = {
    watchedKeys: Array.from(watchedKeySet),
    ...(watchedTitleSet.size > 0
      ? { watchedTitles: Array.from(watchedTitleSet) }
      : {}),
    ratedMap,
    watchlistKeys: Array.from(watchlistKeySet),
    anchorFilms,
  };

  return {
    localStats,
    signalPayload,
    libraryIndex,
  };
}

function buildCandidateKeys(
  title: string,
  originalTitle: string,
  releaseYear: number | null
): string[] {
  const titles = new Set<string>([normalizeTitle(title)]);
  if (originalTitle) {
    titles.add(normalizeTitle(originalTitle));
  }
  const keys: string[] = [];
  for (const t of titles) {
    if (!t) continue;
    if (releaseYear) {
      keys.push(`${t}::${releaseYear}`);
      keys.push(`${t}::${releaseYear - 1}`);
      keys.push(`${t}::${releaseYear + 1}`);
    } else {
      keys.push(`${t}::unknown`);
    }
  }
  return keys;
}

export function lookupMovieInLibrary(
  index: LocalLibraryIndex,
  title: string,
  originalTitle: string,
  releaseYear: number | null
): LibraryMatchStatus {
  const candidateKeys = buildCandidateKeys(title, originalTitle, releaseYear);
  const watchedSet = new Set(index.watchedKeys);
  const watchlistSet = new Set(index.watchlistKeys);

  let isWatched = false;
  let userRating: number | null = null;
  let isWatchlisted = false;

  for (const key of candidateKeys) {
    if (watchedSet.has(key)) {
      isWatched = true;
    }
    const rated = index.ratedMap[key];
    if (rated && userRating === null) {
      userRating = rated.rating;
      isWatched = true;
    }
    if (watchlistSet.has(key)) {
      isWatchlisted = true;
    }
  }

  if (!isWatched && index.watchedTitles && index.watchedTitles.length > 0) {
    const titleSet = new Set(index.watchedTitles);
    const normTitle = normalizeTitle(title);
    const normOrig = originalTitle ? normalizeTitle(originalTitle) : "";
    if (
      (normTitle && titleSet.has(normTitle)) ||
      (normOrig && titleSet.has(normOrig))
    ) {
      isWatched = true;
    }
  }

  return { isWatched, userRating, isWatchlisted };
}

export function selectRelevantAnchors(
  index: LocalLibraryIndex,
  movie: TmdbMovieDetails
): AnchorFilm[] {
  const favorites = index.anchorFilms.filter((f) => f.source === "favorite");
  const rewatches = index.anchorFilms
    .filter((f) => f.source === "rewatch")
    .slice(0, 10);
  const watchedOnly = index.anchorFilms
    .filter((f) => f.source === "watched")
    .slice(0, 12);

  // Boost any film whose title appears in the movie title (e.g., sequels/franchises)
  const searchCorpus = `${normalizeTitle(movie.title)} ${normalizeTitle(movie.originalTitle)}`;
  const matchesTitle = (f: AnchorFilm): boolean => {
    const nt = normalizeTitle(f.title);
    if (nt.length < 4) return false;
    const baseWord = nt.split(" ")[0];
    return baseWord.length >= 4 && searchCorpus.includes(baseWord);
  };

  // Pull directly from full ratedMap so existing localStorage libraries also get 4.0s, 3.0s, and older decades
  const ratedEntries = Object.values(index.ratedMap ?? {});
  if (ratedEntries.length > 0) {
    const toAnchor = (entry: RatedMapEntry): AnchorFilm => ({
      title: entry.title,
      year: entry.year,
      rating: entry.rating,
      source:
        entry.rating >= 4.0 ? "high" : entry.rating <= 2.0 ? "low" : "mid",
    });

    const ratedTop = ratedEntries
      .filter((e) => e.rating >= 4.5)
      .sort((a, b) => b.rating - a.rating || a.title.localeCompare(b.title))
      .map(toAnchor);
    const ratedFour = ratedEntries
      .filter((e) => e.rating === 4.0)
      .sort((a, b) => a.title.localeCompare(b.title))
      .map(toAnchor);
    const ratedLow = ratedEntries
      .filter((e) => e.rating <= 2.0)
      .sort((a, b) => a.rating - b.rating || a.title.localeCompare(b.title))
      .map(toAnchor);
    const ratedMid = ratedEntries
      .filter((e) => e.rating >= 2.5 && e.rating <= 3.5)
      .sort((a, b) => a.rating - b.rating || a.title.localeCompare(b.title))
      .map(toAnchor);

    const allRatedAnchors = [...ratedTop, ...ratedFour, ...ratedLow, ...ratedMid];
    const franchiseMatches = dedupeByKey([
      ...allRatedAnchors.filter(matchesTitle),
      ...index.anchorFilms.filter(matchesTitle),
    ]);

    let eraPositive: AnchorFilm[] = [];
    let eraLow: AnchorFilm[] = [];
    let eraMid: AnchorFilm[] = [];

    if (movie.releaseYear !== null && Number.isFinite(movie.releaseYear)) {
      const targetYear = movie.releaseYear;
      const inWindow = (range: number) =>
        allRatedAnchors.filter(
          (f) => f.year !== null && Math.abs(f.year - targetYear) <= range
        );
      let eraPool = inWindow(8);
      if (eraPool.length < 12) {
        eraPool = inWindow(12);
      }

      eraPositive = eraPool
        .filter((f) => f.rating !== null && f.rating >= 4.0)
        .sort(
          (a, b) =>
            (b.rating ?? 0) - (a.rating ?? 0) ||
            a.title.localeCompare(b.title)
        )
        .slice(0, 12);
      eraLow = eraPool
        .filter((f) => f.rating !== null && f.rating <= 2.0)
        .sort(
          (a, b) =>
            (a.rating ?? 0) - (b.rating ?? 0) ||
            a.title.localeCompare(b.title)
        )
        .slice(0, 8);
      eraMid = eraPool
        .filter(
          (f) => f.rating !== null && f.rating >= 2.5 && f.rating <= 3.5
        )
        .sort(
          (a, b) =>
            (a.rating ?? 0) - (b.rating ?? 0) ||
            a.title.localeCompare(b.title)
        )
        .slice(0, 8);
    }

    return dedupeByKey([
      ...franchiseMatches.slice(0, 8),
      ...favorites,
      ...eraPositive,
      ...eraLow,
      ...eraMid,
      ...rewatches,
      ...sampleBalancedByDecade(ratedTop, 24),
      ...sampleBalancedByDecade(ratedFour, 14),
      ...sampleBalancedByDecade(ratedLow, 22),
      ...sampleBalancedByDecade(ratedMid, 10),
      ...watchedOnly,
    ]).slice(0, 110);
  }

  // Fallback for binary/watched-only libraries (e.g. Google Takeout)
  const allHighs = index.anchorFilms.filter(
    (f) => f.source === "high" || f.source === "liked"
  );
  const allLows = index.anchorFilms.filter((f) => f.source === "low");
  const highs = sampleEvenly(allHighs, 20);
  const lows = sampleEvenly(allLows, 20);
  const mids = index.anchorFilms
    .filter((f) => f.source === "mid")
    .slice(0, 8);

  const eraMatches = movie.releaseYear
    ? sampleEvenly(
        [...allHighs, ...allLows].filter(
          (f) =>
            f.year !== null &&
            Math.abs(f.year - (movie.releaseYear as number)) <= 10
        ),
        8
      )
    : [];

  const franchiseMatches = index.anchorFilms.filter(matchesTitle);

  return dedupeByKey([
    ...franchiseMatches.slice(0, 8),
    ...favorites,
    ...eraMatches,
    ...rewatches,
    ...highs,
    ...lows,
    ...mids,
    ...watchedOnly,
  ]).slice(0, 110);
}

export const MAX_FULL_CATALOG_FILMS = 2500;

interface CatalogTier {
  label: string;
  weight: number;
  entries: RatedMapEntry[];
  includeExactRating?: boolean;
}

export function buildCompactRatedCatalog(
  ratedMap: Record<string, RatedMapEntry>,
  limit = MAX_FULL_CATALOG_FILMS
): string {
  const entries = Object.values(ratedMap ?? {});
  if (entries.length === 0 || limit <= 0) return "";

  const tiers: CatalogTier[] = [
    { label: "5.0", weight: 1.4, entries: [] },
    { label: "4.5", weight: 1.3, entries: [] },
    { label: "<=2.0", weight: 1.4, entries: [], includeExactRating: true },
    { label: "4.0", weight: 1.15, entries: [] },
    { label: "3.5", weight: 0.75, entries: [] },
    { label: "3.0", weight: 0.75, entries: [] },
    { label: "2.5", weight: 0.75, entries: [] },
  ];

  for (const entry of entries) {
    const snapped = Math.round(entry.rating * 2) / 2;
    if (snapped >= 5.0) tiers[0].entries.push(entry);
    else if (snapped === 4.5) tiers[1].entries.push(entry);
    else if (snapped <= 2.0) tiers[2].entries.push(entry);
    else if (snapped === 4.0) tiers[3].entries.push(entry);
    else if (snapped === 3.5) tiers[4].entries.push(entry);
    else if (snapped === 3.0) tiers[5].entries.push(entry);
    else tiers[6].entries.push(entry);
  }

  for (const tier of tiers) {
    if (tier.includeExactRating) {
      tier.entries.sort(
        (a, b) => a.rating - b.rating || a.title.localeCompare(b.title)
      );
    } else {
      tier.entries.sort(
        (a, b) => (b.year ?? 0) - (a.year ?? 0) || a.title.localeCompare(b.title)
      );
    }
  }

  let selectedByTier: RatedMapEntry[][];
  if (entries.length <= limit) {
    selectedByTier = tiers.map((tier) => tier.entries);
  } else {
    const totalWeighted = tiers.reduce(
      (sum, tier) => sum + tier.entries.length * tier.weight,
      0
    );
    const quotas = tiers.map((tier) => {
      if (tier.entries.length === 0 || totalWeighted === 0) return 0;
      const raw = Math.floor(
        ((tier.entries.length * tier.weight) / totalWeighted) * limit
      );
      return Math.min(tier.entries.length, raw);
    });
    let remaining = limit - quotas.reduce((sum, q) => sum + q, 0);
    while (remaining > 0) {
      let allocated = false;
      for (let i = 0; i < tiers.length && remaining > 0; i++) {
        if (quotas[i] < tiers[i].entries.length) {
          quotas[i] += 1;
          remaining -= 1;
          allocated = true;
        }
      }
      if (!allocated) break;
    }
    selectedByTier = tiers.map((tier, i) =>
      sampleBalancedByDecade(tier.entries, quotas[i])
    );
  }

  const outputOrder = [0, 1, 3, 4, 5, 6, 2]; // 5.0, 4.5, 4.0, 3.5, 3.0, 2.5, <=2.0
  const lines: string[] = [];

  for (const idx of outputOrder) {
    const tier = tiers[idx];
    const items = selectedByTier[idx];
    if (items.length === 0) continue;
    const formatted = items.map((entry) => {
      const base =
        entry.year !== null && Number.isFinite(entry.year)
          ? `${entry.title} (${entry.year})`
          : entry.title;
      return tier.includeExactRating ? `${base}:${entry.rating}` : base;
    });
    lines.push(`${tier.label}: ${formatted.join(", ")}`);
  }

  return lines.join("\n");
}
