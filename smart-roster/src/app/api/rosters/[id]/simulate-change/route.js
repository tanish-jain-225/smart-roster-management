import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { ENTRY_STATUS, evaluateRosterChange } from "@/lib/rosterEngine";
import {
  fetchValidatedRosterDetail,
  persistConflictsOnly,
} from "@/lib/rosterData";

export async function POST(request, context) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const { changeType } = body || {};

    const supabase = await createClient();
    const detail = await fetchValidatedRosterDetail(supabase, id);
    if (detail.notFound) {
      return NextResponse.json({ error: "Roster not found" }, { status: 404 });
    }

    if (changeType === "add_leave") {
      const {
        employeeId,
        leaveDate,
        leaveType = ENTRY_STATUS.PLANNED_LEAVE,
      } = body;

      if (!employeeId || !leaveDate) {
        return NextResponse.json(
          { error: "employeeId and leaveDate are required." },
          { status: 400 }
        );
      }

      const impact = evaluateRosterChange(
        {
          year: detail.roster.year,
          month: detail.roster.month,
          ...detail.dataset,
          entries: detail.entries,
        },
        { employeeId, workDate: leaveDate, newStatus: leaveType }
      );

      const { error: leaveErr } = await supabase
        .from("leaves")
        .upsert(
          {
            employee_id: employeeId,
            leave_date: leaveDate,
            leave_type: leaveType,
          },
          { onConflict: "employee_id,leave_date" }
        );
      if (leaveErr) {
        return NextResponse.json({ error: leaveErr.message }, { status: 500 });
      }

      const { error: entryErr } = await supabase
        .from("roster_entries")
        .upsert(
          {
            roster_id: id,
            employee_id: employeeId,
            work_date: leaveDate,
            status: leaveType,
          },
          { onConflict: "roster_id,employee_id,work_date" }
        );
      if (entryErr) {
        return NextResponse.json({ error: entryErr.message }, { status: 500 });
      }

      await persistConflictsOnly(supabase, id, impact.allConflicts);
      const refreshed = await fetchValidatedRosterDetail(supabase, id);
      return NextResponse.json({ ...refreshed, impact });
    }

    if (changeType === "assign_backup") {
      const { employeeId, brandId, processId, workDate } = body;
      if (!employeeId || !brandId || !processId) {
        return NextResponse.json(
          { error: "employeeId, brandId, and processId are required." },
          { status: 400 }
        );
      }

      const { error: assignErr } = await supabase
        .from("assignments")
        .upsert(
          {
            employee_id: employeeId,
            brand_id: brandId,
            process_id: processId,
          },
          { onConflict: "employee_id,brand_id,process_id" }
        );
      if (assignErr) {
        return NextResponse.json({ error: assignErr.message }, { status: 500 });
      }

      if (workDate) {
        const { error: entryErr } = await supabase
          .from("roster_entries")
          .upsert(
            {
              roster_id: id,
              employee_id: employeeId,
              work_date: workDate,
              status: ENTRY_STATUS.WORKING,
            },
            { onConflict: "roster_id,employee_id,work_date" }
          );
        if (entryErr) {
          return NextResponse.json(
            { error: entryErr.message },
            { status: 500 }
          );
        }
      }

      const refreshedBeforePersist = await fetchValidatedRosterDetail(
        supabase,
        id
      );
      await persistConflictsOnly(
        supabase,
        id,
        refreshedBeforePersist.conflicts
      );
      return NextResponse.json(refreshedBeforePersist);
    }

    if (changeType === "update_rule") {
      const { brandProcessId, working_rule, min_staff } = body;
      if (!brandProcessId) {
        return NextResponse.json(
          { error: "brandProcessId is required." },
          { status: 400 }
        );
      }

      const updates = {};
      if (working_rule) updates.working_rule = working_rule;
      if (min_staff != null) updates.min_staff = Math.max(1, Number(min_staff));

      const { error: ruleErr } = await supabase
        .from("brand_processes")
        .update(updates)
        .eq("id", brandProcessId);
      if (ruleErr) {
        return NextResponse.json({ error: ruleErr.message }, { status: 500 });
      }

      const refreshed = await fetchValidatedRosterDetail(supabase, id);
      await persistConflictsOnly(supabase, id, refreshed.conflicts);
      return NextResponse.json(refreshed);
    }

    return NextResponse.json(
      {
        error:
          "Invalid changeType. Supported: 'add_leave', 'assign_backup', 'update_rule'.",
      },
      { status: 400 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to apply roster change",
      },
      { status: 500 }
    );
  }
}
