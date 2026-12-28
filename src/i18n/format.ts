import type { Lang } from "@/types";

const intFormatter = new Intl.NumberFormat("en-US", {
  numberingSystem: "latn",
  maximumFractionDigits: 0,
});

const yearFormatter = new Intl.NumberFormat("en-US", {
  numberingSystem: "latn",
  useGrouping: false,
  maximumFractionDigits: 0,
});

const oneDecimalFormatter = new Intl.NumberFormat("en-US", {
  numberingSystem: "latn",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const twoDecimalFormatter = new Intl.NumberFormat("en-US", {
  numberingSystem: "latn",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const percentFormatter = new Intl.NumberFormat("en-US", {
  numberingSystem: "latn",
  useGrouping: false,
  maximumFractionDigits: 0,
});

export type RatingSemanticTone = "positive" | "mixed" | "risk";

export function getRatingSemanticTone(rating: number): RatingSemanticTone {
  if (rating >= 4.0) return "positive";
  if (rating >= 2.5) return "mixed";
  return "risk";
}

export function formatInt(value: number): string {
  return intFormatter.format(value);
}

export function formatYear(year: number): string {
  return yearFormatter.format(Math.trunc(year));
}

export function formatRating(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return oneDecimalFormatter.format(rounded);
}

export function formatAverage(value: number): string {
  return twoDecimalFormatter.format(value);
}

export function formatScore(value: number): string {
  return percentFormatter.format(Math.max(0, Math.min(100, Math.round(value))));
}

export function formatRuntime(minutes: number | null, lang: Lang): string {
  if (!minutes || minutes <= 0) return lang === "ar" ? "غير محدد" : "N/A";
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (lang === "ar") {
    if (hrs === 0) return `${formatYear(mins)} د`;
    if (mins === 0) return `${formatYear(hrs)} س`;
    return `${formatYear(hrs)} س ${formatYear(mins)} د`;
  }
  if (hrs === 0) return `${formatYear(mins)}m`;
  if (mins === 0) return `${formatYear(hrs)}h`;
  return `${formatYear(hrs)}h ${formatYear(mins)}m`;
}

export function formatDate(isoDate: string, lang: Lang): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-US", {
    numberingSystem: "latn",
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}
