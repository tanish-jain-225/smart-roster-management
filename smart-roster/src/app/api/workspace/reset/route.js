import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { resetToSampleDataset } from "@/lib/sampleSeed";
import { fetchValidatedRosterDetail } from "@/lib/rosterData";

export async function POST() {
  try {
    const supabase = await createClient();
    const result = await resetToSampleDataset(supabase, { force: true });
    const detail = await fetchValidatedRosterDetail(supabase, result.rosterId);
    return NextResponse.json({ ...detail, resetCounts: result.counts });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to reset sample dataset",
      },
      { status: 500 }
    );
  }
}
