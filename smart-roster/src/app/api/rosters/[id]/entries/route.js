import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { ENTRY_STATUS, evaluateRosterChange } from "@/lib/rosterEngine";
import {
  fetchValidatedRosterDetail,
  persistConflictsOnly,
} from "@/lib/rosterData";

const ALLOWED_STATUSES = new Set(Object.values(ENTRY_STATUS));

export async function PATCH(request, context) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const { employeeId, workDate, status, dryRun = false } = body || {};

    if (!employeeId || !workDate || !ALLOWED_STATUSES.has(status)) {
      return NextResponse.json(
        {
          error:
            "employeeId, workDate (YYYY-MM-DD), and valid status are required.",
        },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const detail = await fetchValidatedRosterDetail(supabase, id);
    if (detail.notFound) {
      return NextResponse.json({ error: "Roster not found" }, { status: 404 });
    }

    const impact = evaluateRosterChange(
      {
        year: detail.roster.year,
        month: detail.roster.month,
        ...detail.dataset,
        entries: detail.entries,
      },
      { employeeId, workDate, newStatus: status }
    );

    if (dryRun) {
      return NextResponse.json({
        dryRun: true,
        impact,
      });
    }

    const { error: upsertErr } = await supabase
      .from("roster_entries")
      .upsert(
        {
          roster_id: id,
          employee_id: employeeId,
          work_date: workDate,
          status,
        },
        { onConflict: "roster_id,employee_id,work_date" }
      );

    if (upsertErr) {
      return NextResponse.json({ error: upsertErr.message }, { status: 500 });
    }

    await persistConflictsOnly(supabase, id, impact.allConflicts);
    const refreshed = await fetchValidatedRosterDetail(supabase, id);

    return NextResponse.json({
      ...refreshed,
      impact,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update entry" },
      { status: 500 }
    );
  }
}
