import type { TastePatternEntry } from "@/types";

export interface ParsedFilmChip {
  title: string;
  rating: number | null;
}

export interface ParsedTasteItem {
  heading: string | null;
  body: string;
  films: ParsedFilmChip[];
}

interface Span {
  start: number;
  end: number;
}

const CLOSING_PUNCT = /[\s.,;:!?،؛)\]]/;
const OPENING_PUNCT = /[\s([{:،؛—–-]/;

function isQuoteBoundaryOpen(text: string, index: number): boolean {
  if (index === 0) return true;
  return OPENING_PUNCT.test(text[index - 1]);
}

function isQuoteBoundaryClose(text: string, index: number): boolean {
  if (index === text.length - 1) return true;
  return CLOSING_PUNCT.test(text[index + 1]);
}

function stepQuoteState(
  text: string,
  index: number,
  activeQuote: string | null
): string | null {
  const ch = text[index];
  if (activeQuote === null) {
    if (ch === "«") return "»";
    if (ch === '"' && isQuoteBoundaryOpen(text, index)) return '"';
    if (ch === "'" && isQuoteBoundaryOpen(text, index)) return "'";
    if (ch === "“") return "”";
    if (ch === "‘" && isQuoteBoundaryOpen(text, index)) return "’";
    return null;
  }
  if (ch === activeQuote) {
    if (
      activeQuote === "'" ||
      activeQuote === "’" ||
      activeQuote === '"'
    ) {
      return isQuoteBoundaryClose(text, index) ? null : activeQuote;
    }
    return null;
  }
  return activeQuote;
}

function findHeadingColonIndex(raw: string): number {
  let parenDepth = 0;
  let activeQuote: string | null = null;

  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    activeQuote = stepQuoteState(raw, i, activeQuote);
    if (activeQuote !== null) continue;

    if (ch === "(") {
      parenDepth += 1;
    } else if (ch === ")" && parenDepth > 0) {
      parenDepth -= 1;
    } else if ((ch === ":" || ch === "：") && parenDepth === 0) {
      return i;
    }
  }
  return -1;
}

function findTopLevelParens(text: string): Span[] {
  const spans: Span[] = [];
  let depth = 0;
  let start = -1;
  let activeQuote: string | null = null;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    activeQuote = stepQuoteState(text, i, activeQuote);
    if (activeQuote !== null) continue;

    if (ch === "(") {
      if (depth === 0) start = i;
      depth += 1;
    } else if (ch === ")" && depth > 0) {
      depth -= 1;
      if (depth === 0 && start !== -1) {
        spans.push({ start, end: i + 1 });
        start = -1;
      }
    }
  }
  return spans;
}

function splitOutsideQuotes(inner: string): string[] {
  const parts: string[] = [];
  let activeQuote: string | null = null;
  let current = "";

  for (let i = 0; i < inner.length; i += 1) {
    const ch = inner[i];
    activeQuote = stepQuoteState(inner, i, activeQuote);

    if (
      activeQuote === null &&
      (ch === "," || ch === ";" || ch === "،" || ch === "؛")
    ) {
      const trimmed = current.trim();
      if (trimmed) parts.push(trimmed);
      current = "";
    } else {
      current += ch;
    }
  }
  const tail = current.trim();
  if (tail) parts.push(tail);
  return parts;
}

function parseRatingValue(token: string): number | null {
  const num = Number(token);
  if (!Number.isFinite(num)) return null;
  if (num < 0.5 || num > 5.0) return null;
  const twice = Math.round(num * 2);
  if (Math.abs(num * 2 - twice) > 0.001) return null;
  return twice / 2;
}

const PURE_NUMERIC_PAREN_RE =
  /^[\s\d.,–—\-/~★⭐sS]+$/;

const LIST_PREFIX_RE =
  /^(?:e\.g\.,?|such as|including|مثل\s*:|مثل)\s+/i;

const RATED_FILM_RE =
  /^(.+?)\s+(?:★\s*)?([0-5](?:\.[05])?)(?:\s+(?:each|لكل))?$/i;

const LEADING_RATED_REVIEW_RE =
  /^(.+?)\s+(?:★\s*)?([0-5](?:\.[05])?)\s+(?:review|مراجعة|ملاحظة)\b/i;

const REVIEW_OR_QUOTE_RE =
  /\breview\b|\breviews\b|مراجعة|تقييم/i;

function hasStandaloneQuote(text: string): boolean {
  let activeQuote: string | null = null;
  for (let i = 0; i < text.length; i += 1) {
    const next = stepQuoteState(text, i, activeQuote);
    if (next !== null && activeQuote === null) return true;
    activeQuote = next;
  }
  return false;
}

const LOWERCASE_CONT_RE =
  /^(?:the|and|of|to|a|an|in|on|for|with|or|at)\b/;

const SENTENCE_LIKE_RE =
  /\b(?:is|are|was|were|has|have|had|hits|makes|feels|shows|turns|keeps|asks|explains|flags|echoed|explicitly|separating|versus|compared|because|though|although|while|when|where|which|that|who)\b/i;

const TITLE_START_RE = /^[\p{Lu}\d]/u;

function isValidUnratedTitle(segment: string): boolean {
  const trimmed = segment.trim();
  if (trimmed.length < 2 || trimmed.length > 72) return false;
  if (!TITLE_START_RE.test(trimmed)) return false;
  if (/[?!؟]/.test(trimmed) && trimmed.split(/\s+/).length > 6) return false;
  const words = trimmed.split(/\s+/);
  if (words.length > 8) return false;
  if (SENTENCE_LIKE_RE.test(trimmed)) return false;
  if (/\d\.\d/.test(trimmed)) return false;
  return true;
}

function mergeTitleCommaContinuations(segments: string[]): string[] {
  const merged: string[] = [];
  for (const seg of segments) {
    if (
      merged.length > 0 &&
      LOWERCASE_CONT_RE.test(seg) &&
      !REVIEW_OR_QUOTE_RE.test(seg) &&
      !hasStandaloneQuote(seg)
    ) {
      const prev = merged[merged.length - 1];
      const prevIsRated = RATED_FILM_RE.test(prev);
      if (!prevIsRated) {
        merged[merged.length - 1] = `${prev}, ${seg}`;
        continue;
      }
    }
    merged.push(seg);
  }
  return merged;
}

function extractParenFilmList(
  innerRaw: string,
  precedingText: string
): {
  isFilmList: boolean;
  chips: ParsedFilmChip[];
  preservedNotes: string[];
} {
  const stripped = innerRaw.trim();
  if (!stripped || PURE_NUMERIC_PAREN_RE.test(stripped)) {
    return { isFilmList: false, chips: [], preservedNotes: [] };
  }

  const cleaned = stripped.replace(LIST_PREFIX_RE, "").trim();
  const rawSegments = splitOutsideQuotes(cleaned);
  const segments = mergeTitleCommaContinuations(rawSegments);

  if (segments.length === 0) {
    return { isFilmList: false, chips: [], preservedNotes: [] };
  }

  const chips: ParsedFilmChip[] = [];
  const preservedNotes: string[] = [];
  let ratedCount = 0;
  let unratedTitleCount = 0;
  let invalidCount = 0;

  for (const seg of segments) {
    const words = seg.split(/\s+/);
    const isReviewOrClause =
      REVIEW_OR_QUOTE_RE.test(seg) ||
      hasStandaloneQuote(seg) ||
      words.length > 10;

    if (isReviewOrClause) {
      const leadMatch = LEADING_RATED_REVIEW_RE.exec(seg);
      if (leadMatch) {
        const rating = parseRatingValue(leadMatch[2]);
        const title = leadMatch[1].trim();
        if (rating !== null && title.length >= 2) {
          chips.push({ title, rating });
          ratedCount += 1;
          preservedNotes.push(seg);
          continue;
        }
      }
      preservedNotes.push(seg);
      continue;
    }

    const ratedMatch = RATED_FILM_RE.exec(seg);
    if (ratedMatch) {
      const rating = parseRatingValue(ratedMatch[2]);
      const title = ratedMatch[1].trim();
      if (
        rating !== null &&
        title.length >= 2 &&
        TITLE_START_RE.test(title) &&
        title.split(/\s+/).length <= 9
      ) {
        chips.push({ title, rating });
        ratedCount += 1;
        continue;
      }
    }

    if (isValidUnratedTitle(seg)) {
      chips.push({ title: seg, rating: null });
      unratedTitleCount += 1;
      continue;
    }

    invalidCount += 1;
  }

  const precededByFilmNoun =
    /(?:crime|film|movie|drama|thriller|horror|comedy|classic|فيلم|أفلام)\s*$/i.test(
      precedingText
    );

  const isFilmList =
    ratedCount >= 1 ||
    (invalidCount === 0 &&
      preservedNotes.length === 0 &&
      (unratedTitleCount >= 2 ||
        (unratedTitleCount === 1 && precededByFilmNoun)));

  if (!isFilmList) {
    return { isFilmList: false, chips: [], preservedNotes: [] };
  }

  return { isFilmList: true, chips, preservedNotes };
}

function deduplicateChips(chips: ParsedFilmChip[]): ParsedFilmChip[] {
  const byKey = new Map<string, ParsedFilmChip>();
  for (const chip of chips) {
    const key = chip.title.trim().toLowerCase().replace(/\s+/g, " ");
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, { title: chip.title.trim(), rating: chip.rating });
    } else if (existing.rating === null && chip.rating !== null) {
      byKey.set(key, { title: existing.title, rating: chip.rating });
    }
  }
  return Array.from(byKey.values());
}

function normalizeProse(text: string): string {
  return text
    .replace(/\s+([.,;:!?،؛])/g, "$1")
    .replace(/\s{2,}/g, " ")
    .replace(/^[.,;:،؛\s]+/, "")
    .trim();
}

function formatPreservedNote(note: string): string {
  const trimmed = note.trim();
  if (!trimmed) return "";
  return /[.!?؟](?:['"»”’])?$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

function capitalizeLeadingAscii(text: string): string {
  if (/^[a-z]/.test(text)) {
    return text[0].toUpperCase() + text.slice(1);
  }
  return text;
}

export function parseTasteItem(raw: string): ParsedTasteItem {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { heading: null, body: "", films: [] };
  }

  let heading: string | null = null;
  let rest = trimmed;

  const colonIdx = findHeadingColonIndex(trimmed);
  if (colonIdx >= 4 && colonIdx <= 140) {
    const afterColon = trimmed.slice(colonIdx + 1).trim();
    if (afterColon.length >= 12) {
      heading = trimmed.slice(0, colonIdx).trim();
      rest = capitalizeLeadingAscii(afterColon);
    }
  }

  const parenSpans = findTopLevelParens(rest);
  const extractedChips: ParsedFilmChip[] = [];
  const preservedNotes: string[] = [];
  const removals: Span[] = [];

  for (const span of parenSpans) {
    const inner = rest.slice(span.start + 1, span.end - 1);
    const preceding = rest.slice(Math.max(0, span.start - 24), span.start);
    const result = extractParenFilmList(inner, preceding);

    if (result.isFilmList) {
      removals.push(span);
      extractedChips.push(...result.chips);
      preservedNotes.push(...result.preservedNotes);
    }
  }

  let body = rest;
  if (removals.length > 0) {
    let rebuilt = "";
    let cursor = 0;
    for (const span of removals) {
      rebuilt += rest.slice(cursor, span.start);
      cursor = span.end;
    }
    rebuilt += rest.slice(cursor);
    body = normalizeProse(rebuilt);

    const formattedNotes = preservedNotes
      .map(formatPreservedNote)
      .filter((n) => n.length > 0);
    if (formattedNotes.length > 0) {
      const baseWithPeriod =
        body && !/[.!?؟]$/.test(body) ? `${body}.` : body;
      body = [baseWithPeriod, ...formattedNotes].filter(Boolean).join(" ");
    }
  }

  if (!body && heading === null) {
    body = trimmed;
  }

  return {
    heading,
    body,
    films: deduplicateChips(extractedChips),
  };
}

const TRAILING_YEAR_RE = /\s*\((?:19|20)\d{2}\)\s*$/;

function normalizeStructuredRating(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    if (value < 0.5 || value > 5.0) return null;
    return Math.round(value * 2) / 2;
  }
  if (typeof value === "string") {
    return parseRatingValue(value.trim());
  }
  return null;
}

export function normalizeTasteItem(entry: TastePatternEntry): ParsedTasteItem {
  if (typeof entry === "string") {
    return parseTasteItem(entry);
  }

  const rawHeading =
    typeof entry.heading === "string"
      ? entry.heading.trim().replace(/[:：]+$/, "").trim()
      : "";
  const heading = rawHeading.length > 0 ? rawHeading : null;
  const rawBody =
    typeof entry.description === "string" ? entry.description.trim() : "";

  const rawChips: ParsedFilmChip[] = [];
  if (Array.isArray(entry.films)) {
    for (const film of entry.films) {
      if (typeof film !== "object" || film === null) continue;
      const title =
        typeof film.title === "string"
          ? film.title.trim().replace(TRAILING_YEAR_RE, "").trim()
          : "";
      if (!title) continue;
      rawChips.push({
        title,
        rating: normalizeStructuredRating(film.rating),
      });
    }
  }

  const films = deduplicateChips(rawChips);
  if (films.length === 0 && rawBody) {
    const fallback = parseTasteItem(rawBody);
    if (fallback.films.length > 0) {
      return {
        heading: heading ?? fallback.heading,
        body:
          heading && fallback.heading
            ? `${fallback.heading}: ${fallback.body}`
            : fallback.body,
        films: fallback.films,
      };
    }
  }

  return {
    heading,
    body: rawBody,
    films,
  };
}
