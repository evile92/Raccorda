import { NextRequest, NextResponse } from "next/server";
import { getQuotaStatus } from "@/lib/rate-limit";

export async function GET(request: NextRequest) {
  try {
    const quota = await getQuotaStatus(request);
    return NextResponse.json({ quota });
  } catch {
    return NextResponse.json(
      {
        error: "INTERNAL_ERROR",
        message: "Could not read daily quota status.",
      },
      { status: 500 }
    );
  }
}
