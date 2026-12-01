import { validateRoster } from "@/lib/rosterEngine";

/**
 * Fetches all planning entities needed for roster generation, validation, and UI views.
 */
export async function fetchPlanningDataset(supabase) {
  const [
    podsRes,
    employeesRes,
    brandsRes,
    processesRes,
    brandProcessesRes,
    assignmentsRes,
    leavesRes,
    holidaysRes,
    rostersRes,
  ] = await Promise.all([
    supabase.from("pods").select("*").order("name"),
    supabase.from("employees").select("*").order("full_name"),
    supabase.from("brands").select("*").order("name"),
    supabase.from("processes").select("*").order("name"),
    supabase.from("brand_processes").select("*"),
    supabase.from("assignments").select("*"),
    supabase.from("leaves").select("*").order("leave_date"),
    supabase.from("public_holidays").select("*").order("holiday_date"),
    supabase
      .from("rosters")
      .select("*")
      .order("year", { ascending: false })
      .order("month", { ascending: false }),
  ]);

  const responses = [
    podsRes,
    employeesRes,
    brandsRes,
    processesRes,
    brandProcessesRes,
    assignmentsRes,
    leavesRes,
    holidaysRes,
    rostersRes,
  ];
  const firstError = responses.find((r) => r.error)?.error;
  if (firstError) {
    throw new Error(firstError.message);
  }

  return {
    pods: podsRes.data ?? [],
    employees: employeesRes.data ?? [],
    brands: brandsRes.data ?? [],
    processes: processesRes.data ?? [],
    brandProcesses: brandProcessesRes.data ?? [],
    assignments: assignmentsRes.data ?? [],
    leaves: leavesRes.data ?? [],
    publicHolidays: holidaysRes.data ?? [],
    rosters: rostersRes.data ?? [],
  };
}

/**
 * Replaces persisted roster_entries and conflicts for a roster ID.
 */
export async function persistRosterEntriesAndConflicts(
  supabase,
  rosterId,
  entries,
  conflicts
) {
  const { error: delEntriesErr } = await supabase
    .from("roster_entries")
    .delete()
    .eq("roster_id", rosterId);
  if (delEntriesErr) throw new Error(delEntriesErr.message);

  const { error: delConflictsErr } = await supabase
    .from("conflicts")
    .delete()
    .eq("roster_id", rosterId);
  if (delConflictsErr) throw new Error(delConflictsErr.message);

  if (entries.length > 0) {
    const chunkSize = 500;
    for (let i = 0; i < entries.length; i += chunkSize) {
      const chunk = entries.slice(i, i + chunkSize).map((e) => ({
        roster_id: rosterId,
        employee_id: e.employee_id,
        work_date: e.work_date,
        status: e.status,
      }));
      const { error: insertEntriesErr } = await supabase
        .from("roster_entries")
        .insert(chunk);
      if (insertEntriesErr) throw new Error(insertEntriesErr.message);
    }
  }

  await persistConflictsOnly(supabase, rosterId, conflicts);
}

/**
 * Replaces only the conflicts table rows for a roster ID.
 */
export async function persistConflictsOnly(supabase, rosterId, conflicts) {
  const { error: delErr } = await supabase
    .from("conflicts")
    .delete()
    .eq("roster_id", rosterId);
  if (delErr) throw new Error(delErr.message);

  if (conflicts.length > 0) {
    const chunkSize = 500;
    for (let i = 0; i < conflicts.length; i += chunkSize) {
      const chunk = conflicts.slice(i, i + chunkSize).map((c) => ({
        roster_id: rosterId,
        brand_id: c.brand_id ?? null,
        process_id: c.process_id ?? null,
        conflict_date: c.conflict_date,
        conflict_type: c.conflict_type,
        message: c.message,
        severity: c.severity,
      }));
      const { error: insertErr } = await supabase
        .from("conflicts")
        .insert(chunk);
      if (insertErr) throw new Error(insertErr.message);
    }
  }
}

/**
 * Loads a single roster and computes live validation + daily coverage + backup hints.
 */
export async function fetchValidatedRosterDetail(supabase, rosterId) {
  const [rosterRes, entriesRes, dataset] = await Promise.all([
    supabase.from("rosters").select("*").eq("id", rosterId).single(),
    supabase
      .from("roster_entries")
      .select("*")
      .eq("roster_id", rosterId)
      .order("work_date"),
    fetchPlanningDataset(supabase),
  ]);

  if (rosterRes.error) {
    return { notFound: true, error: rosterRes.error.message };
  }
  if (entriesRes.error) {
    throw new Error(entriesRes.error.message);
  }

  const roster = rosterRes.data;
  const validation = validateRoster({
    year: roster.year,
    month: roster.month,
    ...dataset,
    entries: entriesRes.data ?? [],
  });

  return {
    roster,
    dataset,
    ...validation,
  };
}
