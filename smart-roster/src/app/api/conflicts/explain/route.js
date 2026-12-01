import { NextResponse } from "next/server";
import { explainConflictWithGemini } from "@/utils/gemini";

export async function POST(request) {
  try {
    const body = await request.json();
    if (!body?.conflict) {
      return NextResponse.json(
        { error: "conflict payload is required." },
        { status: 400 }
      );
    }

    const explanation = await explainConflictWithGemini(body.conflict);
    return NextResponse.json({ explanation });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to generate conflict explanation",
      },
      { status: 500 }
    );
  }
}
