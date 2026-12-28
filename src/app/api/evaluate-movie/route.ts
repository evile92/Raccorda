import { NextRequest, NextResponse } from "next/server";
import {
  evaluateMovieCompatibility,
  GeminiApiError,
  isAllowedUserModel,
} from "@/lib/gemini";
import { checkRateLimit, consumeRateLimit } from "@/lib/rate-limit";
import type {
  AnchorFilm,
  ApiErrorResponse,
  Lang,
  TasteProfile,
  TmdbMovieDetails,
} from "@/types";

const MAX_RATED_CATALOG_CHARS = 120_000;

interface EvaluateMovieRequestBody {
  movie?: TmdbMovieDetails;
  profile?: TasteProfile;
  anchors?: AnchorFilm[];
  lang?: Lang;
  ratedCatalog?: string;
}

export async function POST(request: NextRequest) {
  let body: EvaluateMovieRequestBody;
  try {
    body = (await request.json()) as EvaluateMovieRequestBody;
  } catch {
    const err: ApiErrorResponse = {
      error: "BAD_REQUEST",
      message: "Invalid JSON request body.",
    };
    return NextResponse.json(err, { status: 400 });
  }

  const lang: Lang = body.lang === "ar" ? "ar" : "en";
  const { movie, profile } = body;
  const anchors = Array.isArray(body.anchors) ? body.anchors.slice(0, 120) : [];
  const ratedCatalog =
    typeof body.ratedCatalog === "string"
      ? body.ratedCatalog.slice(0, MAX_RATED_CATALOG_CHARS)
      : undefined;

  if (
    !movie ||
    typeof movie.id !== "number" ||
    typeof movie.title !== "string" ||
    !profile ||
    typeof profile.summary !== "string"
  ) {
    const err: ApiErrorResponse = {
      error: "BAD_REQUEST",
      message: "Missing required movie or taste profile data.",
    };
    return NextResponse.json(err, { status: 400 });
  }

  const userApiKey = request.headers.get("x-gemini-api-key")?.trim() || undefined;
  const rawUserModel = request.headers.get("x-gemini-model")?.trim();
  const userModel =
    userApiKey && isAllowedUserModel(rawUserModel) ? rawUserModel : undefined;

  if (!userApiKey) {
    const { allowed, quota } = await checkRateLimit(request, "evaluate");
    if (!allowed) {
      const err: ApiErrorResponse = {
        error: "DAILY_LIMIT_REACHED",
        message: "Daily free movie evaluation limit reached.",
        quota,
      };
      return NextResponse.json(err, { status: 429 });
    }
  }

  try {
    const evaluation = await evaluateMovieCompatibility(
      movie,
      profile,
      anchors,
      lang,
      userApiKey,
      userModel,
      ratedCatalog
    );
    if (!userApiKey) {
      const quota = await consumeRateLimit(request, "evaluate");
      return NextResponse.json({ evaluation, quota });
    }
    return NextResponse.json({ evaluation });
  } catch (error) {
    if (error instanceof GeminiApiError) {
      const err: ApiErrorResponse = {
        error: error.code,
        message: error.message,
      };
      return NextResponse.json(err, { status: error.status });
    }
    const err: ApiErrorResponse = {
      error: "INTERNAL_ERROR",
      message: "Unexpected error while evaluating movie compatibility.",
    };
    return NextResponse.json(err, { status: 500 });
  }
}
