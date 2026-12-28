import { NextRequest, NextResponse } from "next/server";
import { searchTmdbMovies, TmdbApiError } from "@/lib/tmdb";
import type { ApiErrorResponse } from "@/types";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("query")?.trim() ?? "";
  if (query.length < 2) {
    return NextResponse.json({ results: [] });
  }

  try {
    const results = await searchTmdbMovies(query);
    return NextResponse.json({ results });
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
      message: "Unexpected error while searching movies.",
    };
    return NextResponse.json(body, { status: 500 });
  }
}
