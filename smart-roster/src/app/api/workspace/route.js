import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { fetchPlanningDataset } from "@/lib/rosterData";

export async function GET() {
  try {
    const supabase = await createClient();
    const dataset = await fetchPlanningDataset(supabase);
    return NextResponse.json(dataset);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load workspace" },
      { status: 500 }
    );
  }
}
