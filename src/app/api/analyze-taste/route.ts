import { NextRequest, NextResponse } from "next/server";
import { GeminiApiError, generateTasteProfile } from "@/lib/gemini";
import type { ApiErrorResponse, Lang, TasteSignalPayload } from "@/types";

interface AnalyzeTasteRequestBody {
  payload?: TasteSignalPayload;
  lang?: Lang;
}

export async function POST(request: NextRequest) {
  let body: AnalyzeTasteRequestBody;
  try {
    body = (await request.json()) as AnalyzeTasteRequestBody;
  } catch {
    const err: ApiErrorResponse = {
      error: "BAD_REQUEST",
      message: "Invalid JSON request body.",
    };
    return NextResponse.json(err, { status: 400 });
  }

  const lang: Lang = body.lang === "ar" ? "ar" : "en";
  const payload = body.payload;

  if (
    !payload ||
    typeof payload !== "object" ||
    !Array.isArray(payload.highRated) ||
    !Array.isArray(payload.lowRated) ||
    !payload.statsSummary
  ) {
    const err: ApiErrorResponse = {
      error: "BAD_REQUEST",
      message: "Missing required taste signal payload.",
    };
    return NextResponse.json(err, { status: 400 });
  }

  try {
    const profile = await generateTasteProfile(payload, lang);
    return NextResponse.json({ profile });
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
      message: "Unexpected error while generating taste profile.",
    };
    return NextResponse.json(err, { status: 500 });
  }
}
