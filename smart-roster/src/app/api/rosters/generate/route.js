import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { generateMonthlyRoster } from "@/lib/rosterEngine";
import {
  fetchPlanningDataset,
  fetchValidatedRosterDetail,
  persistRosterEntriesAndConflicts,
} from "@/lib/rosterData";

export async function POST(request) {
  try {
    const body = await request.json();
    const year = Number(body?.year);
    const month = Number(body?.month);
    const respectWeeklyOffsAsHard = Boolean(body?.respectWeeklyOffsAsHard);

    if (
      !Number.isInteger(year) ||
      year < 2020 ||
      year > 2100 ||
      !Number.isInteger(month) ||
      month < 1 ||
      month > 12
    ) {
      return NextResponse.json(
        { error: "Valid integer year (2020-2100) and month (1-12) are required." },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const dataset = await fetchPlanningDataset(supabase);

    const generated = generateMonthlyRoster({
      year,
      month,
      ...dataset,
      respectWeeklyOffsAsHard,
    });

    const nowIso = new Date().toISOString();
    const { data: existingRoster, error: lookupErr } = await supabase
      .from("rosters")
      .select("*")
      .eq("year", year)
      .eq("month", month)
      .maybeSingle();

    if (lookupErr) {
      return NextResponse.json({ error: lookupErr.message }, { status: 500 });
    }

    let rosterId;
    if (existingRoster) {
      const { error: updateErr } = await supabase
        .from("rosters")
        .update({ generated_at: nowIso, status: "draft" })
        .eq("id", existingRoster.id);
      if (updateErr) {
        return NextResponse.json({ error: updateErr.message }, { status: 500 });
      }
      rosterId = existingRoster.id;
    } else {
      const { data: inserted, error: insertErr } = await supabase
        .from("rosters")
        .insert({ year, month, generated_at: nowIso, status: "draft" })
        .select()
        .single();
      if (insertErr) {
        return NextResponse.json({ error: insertErr.message }, { status: 500 });
      }
      rosterId = inserted.id;
    }

    await persistRosterEntriesAndConflicts(
      supabase,
      rosterId,
      generated.entries,
      generated.conflicts
    );

    const detail = await fetchValidatedRosterDetail(supabase, rosterId);
    return NextResponse.json(detail, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to generate roster" },
      { status: 500 }
    );
  }
}
