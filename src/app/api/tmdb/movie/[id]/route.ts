import { NextRequest, NextResponse } from "next/server";
import { getTmdbMovieDetails, TmdbApiError } from "@/lib/tmdb";
import type { ApiErrorResponse } from "@/types";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  const movieId = Number.parseInt(id, 10);

  if (!Number.isInteger(movieId) || movieId <= 0 || String(movieId) !== id) {
    const body: ApiErrorResponse = {
      error: "BAD_REQUEST",
      message: "Invalid movie ID.",
    };
    return NextResponse.json(body, { status: 400 });
  }

  try {
    const movie = await getTmdbMovieDetails(movieId);
    return NextResponse.json({ movie });
  } catch (error) {
    if (error instanceof TmdbApiError) {
      const body: ApiErrorResponse = {
        error: error.code,
        message: error.message,
      };
      return NextResponse.json(body, { status: error.status });
    }
    const body: ApiErrorResponse = {
      error: "INTERNAL_ERROR",
      message: "Unexpected error while fetching movie details.",
    };
    return NextResponse.json(body, { status: 500 });
  }
}
