/**
 * Deterministic Monthly Roster Generator, Validator, and Change-Impact Analyzer.
 *
 * Designed as pure functions so both Next.js API routes and client-side
 * interactive previews/tests can run identical scheduling and validation logic.
 */

export const WORKING_RULES = {
  ALL_DAYS: "365_days",
  DAILY_EXCEPT_HOLIDAYS: "daily_except_holidays",
  NO_SUNDAYS_NO_HOLIDAYS: "no_sundays_no_holidays",
  WEEKDAYS_ONLY: "weekdays_only",
};

export const ENTRY_STATUS = {
  WORKING: "working",
  WEEKLY_OFF: "weekly_off",
  PUBLIC_HOLIDAY: "public_holiday",
  PLANNED_LEAVE: "planned_leave",
  COMP_OFF: "comp_off",
  SICK_LEAVE: "sick_leave",
  UNAVAILABLE: "unavailable",
};

export const HARD_UNAVAILABLE_STATUSES = new Set([
  ENTRY_STATUS.PLANNED_LEAVE,
  ENTRY_STATUS.COMP_OFF,
  ENTRY_STATUS.SICK_LEAVE,
  ENTRY_STATUS.UNAVAILABLE,
]);

export const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/**
 * Returns all ISO date strings (YYYY-MM-DD) in a 1-indexed month (1..12).
 */
export function getMonthDates(year, month) {
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const dates = [];
  const mm = String(month).padStart(2, "0");
  for (let d = 1; d <= daysInMonth; d++) {
    dates.push(`${year}-${mm}-${String(d).padStart(2, "0")}`);
  }
  return dates;
}

/**
 * Returns UTC day of week (0 = Sunday .. 6 = Saturday) for YYYY-MM-DD.
 */
export function getDayOfWeek(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/**
 * Determines whether a brand-process requires coverage on a given date.
 */
export function isBrandProcessOperating(brandProcess, dateStr, holiday) {
  const dow = getDayOfWeek(dateStr);
  const rule = brandProcess.working_rule || WORKING_RULES.DAILY_EXCEPT_HOLIDAYS;

  switch (rule) {
    case WORKING_RULES.ALL_DAYS:
      return true;
    case WORKING_RULES.DAILY_EXCEPT_HOLIDAYS:
      return !holiday;
    case WORKING_RULES.NO_SUNDAYS_NO_HOLIDAYS:
      return dow !== 0 && !holiday;
    case WORKING_RULES.WEEKDAYS_ONLY:
      return dow >= 1 && dow <= 5 && !holiday;
    default:
      return !holiday;
  }
}

/**
 * Returns required minimum staff for a brand-process on a date.
 */
export function getRequiredStaff(brandProcess, dateStr) {
  const dow = String(getDayOfWeek(dateStr));
  if (
    brandProcess.day_min_staff &&
    typeof brandProcess.day_min_staff === "object" &&
    brandProcess.day_min_staff[dow] != null
  ) {
    return Math.max(1, Number(brandProcess.day_min_staff[dow]));
  }
  return Math.max(1, Number(brandProcess.min_staff ?? 1));
}

function mapLeaveTypeToStatus(leaveType) {
  switch (leaveType) {
    case "comp_off":
      return ENTRY_STATUS.COMP_OFF;
    case "sick_leave":
      return ENTRY_STATUS.SICK_LEAVE;
    case "unavailable":
      return ENTRY_STATUS.UNAVAILABLE;
    case "planned_leave":
    default:
      return ENTRY_STATUS.PLANNED_LEAVE;
  }
}

function buildLookupMaps({
  pods = [],
  employees = [],
  brands = [],
  processes = [],
  brandProcesses = [],
  assignments = [],
  leaves = [],
  publicHolidays = [],
}) {
  const podById = new Map(pods.map((p) => [p.id, p]));
  const employeeById = new Map(employees.map((e) => [e.id, e]));
  const brandById = new Map(brands.map((b) => [b.id, b]));
  const processById = new Map(processes.map((p) => [p.id, p]));

  const holidayByDate = new Map(
    publicHolidays.map((h) => [h.holiday_date, h])
  );

  // Map: `${employee_id}::${leave_date}` -> leave record
  const leaveByEmpDate = new Map();
  for (const leave of leaves) {
    leaveByEmpDate.set(`${leave.employee_id}::${leave.leave_date}`, leave);
  }

  // Group assignments by employee and by brand+process
  const assignmentsByEmp = new Map();
  const assignmentsByBP = new Map();
  for (const a of assignments) {
    if (!assignmentsByEmp.has(a.employee_id)) {
      assignmentsByEmp.set(a.employee_id, []);
    }
    assignmentsByEmp.get(a.employee_id).push(a);

    const bpKey = `${a.brand_id}::${a.process_id}`;
    if (!assignmentsByBP.has(bpKey)) {
      assignmentsByBP.set(bpKey, []);
    }
    assignmentsByBP.get(bpKey).push(a);
  }

  const bpByKey = new Map(
    brandProcesses.map((bp) => [`${bp.brand_id}::${bp.process_id}`, bp])
  );

  return {
    podById,
    employeeById,
    brandById,
    processById,
    holidayByDate,
    leaveByEmpDate,
    assignmentsByEmp,
    assignmentsByBP,
    bpByKey,
  };
}

/**
 * Recommends available backup employees (preferring same pod, fewest brands)
 * for a brand-process gap on a given date.
 */
function findBackupCandidates({
  brandId,
  dateStr,
  assignedEmployeeIds,
  employees,
  entryByEmpDate,
  leaveByEmpDate,
  assignmentsByEmp,
  brandProcesses,
}) {
  const assignedSet = new Set(assignedEmployeeIds);
  // Infer brand's primary pod from its assigned employees
  const brandPods = new Set(
    assignedEmployeeIds
      .map((id) => employees.find((e) => e.id === id)?.pod_id)
      .filter(Boolean)
  );

  const candidates = [];
  for (const emp of employees) {
    if (emp.is_active === false || assignedSet.has(emp.id)) continue;
    if (leaveByEmpDate.has(`${emp.id}::${dateStr}`)) continue;

    const entry = entryByEmpDate.get(`${emp.id}::${dateStr}`);
    const status = entry?.status;
    if (status && HARD_UNAVAILABLE_STATUSES.has(status)) continue;

    const empAssignments = assignmentsByEmp.get(emp.id) || [];
    const distinctBrandCount = new Set(empAssignments.map((a) => a.brand_id))
      .size;
    const samePod = brandPods.has(emp.pod_id);
    const isWorking = status === ENTRY_STATUS.WORKING;
    const isPreferredOff =
      emp.weekly_off_day === getDayOfWeek(dateStr) ||
      status === ENTRY_STATUS.WEEKLY_OFF;

    candidates.push({
      employee_id: emp.id,
      full_name: emp.full_name,
      pod_id: emp.pod_id,
      same_pod: samePod,
      current_status: status || "unscheduled",
      assigned_brand_count: distinctBrandCount,
      is_preferred_off: isPreferredOff,
      score:
        (samePod ? 100 : 0) +
        (isWorking ? 40 : isPreferredOff ? 10 : 25) -
        distinctBrandCount * 10,
      target_brand_id: brandId,
      total_brand_processes: brandProcesses.length,
    });
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates.slice(0, 3).map((c) => ({
    employee_id: c.employee_id,
    full_name: c.full_name,
    same_pod: c.same_pod,
    current_status: c.current_status,
    assigned_brand_count: c.assigned_brand_count,
  }));
}

/**
 * Generates a complete monthly roster for all active employees, balancing
 * client-specific operating calendars, minimum staffing, weekly-off preferences,
 * public holidays, and approved leaves/comp-offs.
 */
export function generateMonthlyRoster(input) {
  const {
    year,
    month,
    employees = [],
    brandProcesses = [],
    respectWeeklyOffsAsHard = false,
  } = input;

  const dates = getMonthDates(year, month);
  const maps = buildLookupMaps(input);
  const activeEmployees = employees.filter((e) => e.is_active !== false);

  const entries = [];
  const entryByEmpDate = new Map();

  // Pass 1: Baseline daily status for each employee
  for (const dateStr of dates) {
    const dow = getDayOfWeek(dateStr);
    const holiday = maps.holidayByDate.get(dateStr) || null;

    for (const emp of activeEmployees) {
      const leave = maps.leaveByEmpDate.get(`${emp.id}::${dateStr}`);
      const empAssignments = maps.assignmentsByEmp.get(emp.id) || [];

      const hasOperatingAssignmentToday = empAssignments.some((a) => {
        const bp = maps.bpByKey.get(`${a.brand_id}::${a.process_id}`);
        return bp ? isBrandProcessOperating(bp, dateStr, holiday) : false;
      });

      let status;
      if (leave) {
        status = mapLeaveTypeToStatus(leave.leave_type);
      } else if (emp.weekly_off_day === dow) {
        status = ENTRY_STATUS.WEEKLY_OFF;
      } else if (holiday && !hasOperatingAssignmentToday) {
        status = ENTRY_STATUS.PUBLIC_HOLIDAY;
      } else if (empAssignments.length > 0 && !hasOperatingAssignmentToday) {
        status = ENTRY_STATUS.WEEKLY_OFF;
      } else {
        status = ENTRY_STATUS.WORKING;
      }

      const entry = {
        employee_id: emp.id,
        work_date: dateStr,
        status,
        preference_overridden: false,
      };
      entries.push(entry);
      entryByEmpDate.set(`${emp.id}::${dateStr}`, entry);
    }
  }

  // Pass 2: Mandatory client coverage takes priority over preferred weekly-off day
  if (!respectWeeklyOffsAsHard) {
    for (const dateStr of dates) {
      const dow = getDayOfWeek(dateStr);
      const holiday = maps.holidayByDate.get(dateStr) || null;

      for (const bp of brandProcesses) {
        if (!isBrandProcessOperating(bp, dateStr, holiday)) continue;

        const bpKey = `${bp.brand_id}::${bp.process_id}`;
        const bpAssignments = maps.assignmentsByBP.get(bpKey) || [];
        const required = getRequiredStaff(bp, dateStr);

        let workingCount = 0;
        const offByPreference = [];

        for (const a of bpAssignments) {
          const emp = maps.employeeById.get(a.employee_id);
          if (!emp || emp.is_active === false) continue;
          const entry = entryByEmpDate.get(`${emp.id}::${dateStr}`);
          if (!entry) continue;

          if (entry.status === ENTRY_STATUS.WORKING) {
            workingCount += 1;
          } else if (
            entry.status === ENTRY_STATUS.WEEKLY_OFF &&
            !maps.leaveByEmpDate.has(`${emp.id}::${dateStr}`) &&
            emp.weekly_off_day === dow
          ) {
            offByPreference.push(entry);
          }
        }

        // Promote preferred-off employees only as needed to satisfy required coverage
        for (const candidateEntry of offByPreference) {
          if (workingCount >= required) break;
          candidateEntry.status = ENTRY_STATUS.WORKING;
          candidateEntry.preference_overridden = true;
          workingCount += 1;
        }
      }
    }
  }

  return validateRoster({
    ...input,
    entries,
  });
}

/**
 * Validates any roster entry set (auto-generated or manually edited) against
 * all operating rules, leaves, weekly-off preferences, and cross-brand staffing.
 */
export function validateRoster(input) {
  const {
    year,
    month,
    employees = [],
    brandProcesses = [],
    entries = [],
  } = input;

  const dates = getMonthDates(year, month);
  const maps = buildLookupMaps(input);
  const activeEmployees = employees.filter((e) => e.is_active !== false);

  const entryByEmpDate = new Map(
    entries.map((e) => [`${e.employee_id}::${e.work_date}`, e])
  );

  const conflicts = [];
  const dailyCoverage = [];

  // 1. Validate brand-process coverage for every day of the month
  for (const dateStr of dates) {
    const holiday = maps.holidayByDate.get(dateStr) || null;

    for (const bp of brandProcesses) {
      const operates = isBrandProcessOperating(bp, dateStr, holiday);
      const required = operates ? getRequiredStaff(bp, dateStr) : 0;
      const bpKey = `${bp.brand_id}::${bp.process_id}`;
      const bpAssignments = maps.assignmentsByBP.get(bpKey) || [];
      const brand = maps.brandById.get(bp.brand_id);
      const proc = maps.processById.get(bp.process_id);
      const brandName = brand?.name || bp.brand_id;
      const procName = proc?.name || bp.process_id;

      if (!operates) {
        dailyCoverage.push({
          work_date: dateStr,
          brand_id: bp.brand_id,
          process_id: bp.process_id,
          operates: false,
          required_staff: 0,
          actual_staff: 0,
          status: holiday ? "holiday_off" : "closed",
        });
        continue;
      }

      const assignedIds = bpAssignments.map((a) => a.employee_id);
      const workingEmployees = [];
      const unavailableReasons = [];

      for (const a of bpAssignments) {
        const emp = maps.employeeById.get(a.employee_id);
        if (!emp || emp.is_active === false) continue;
        const entry = entryByEmpDate.get(`${emp.id}::${dateStr}`);
        if (entry?.status === ENTRY_STATUS.WORKING) {
          workingEmployees.push(emp.id);
        } else {
          unavailableReasons.push({
            employee_id: emp.id,
            full_name: emp.full_name,
            status: entry?.status || "unscheduled",
          });
        }
      }

      const actual = workingEmployees.length;
      const isSingleResource = new Set(assignedIds).size <= 1;
      let coverageStatus = "covered";

      if (assignedIds.length === 0) {
        coverageStatus = "unassigned";
        conflicts.push({
          brand_id: bp.brand_id,
          process_id: bp.process_id,
          conflict_date: dateStr,
          conflict_type: "coverage_gap",
          severity: "critical",
          message: `${brandName} — ${procName} has no employees assigned on ${dateStr} (requires ${required}).`,
          suggested_backups: findBackupCandidates({
            brandId: bp.brand_id,
            dateStr,
            assignedEmployeeIds: assignedIds,
            employees: activeEmployees,
            entryByEmpDate,
            leaveByEmpDate: maps.leaveByEmpDate,
            assignmentsByEmp: maps.assignmentsByEmp,
            brandProcesses,
          }),
        });
      } else if (actual === 0) {
        coverageStatus = "gap";
        const reasonSummary = unavailableReasons
          .map((u) => `${u.full_name} (${u.status.replace(/_/g, " ")})`)
          .join(", ");
        conflicts.push({
          brand_id: bp.brand_id,
          process_id: bp.process_id,
          conflict_date: dateStr,
          conflict_type: "coverage_gap",
          severity: "critical",
          message: `${brandName} — ${procName} has 0/${required} coverage on ${dateStr}${
            isSingleResource ? " (single-resource brand)" : ""
          }. Unavailable: ${reasonSummary}.`,
          suggested_backups: findBackupCandidates({
            brandId: bp.brand_id,
            dateStr,
            assignedEmployeeIds: assignedIds,
            employees: activeEmployees,
            entryByEmpDate,
            leaveByEmpDate: maps.leaveByEmpDate,
            assignmentsByEmp: maps.assignmentsByEmp,
            brandProcesses,
          }),
        });
      } else if (actual < required) {
        coverageStatus = "understaffed";
        const reasonSummary = unavailableReasons
          .map((u) => `${u.full_name} (${u.status.replace(/_/g, " ")})`)
          .join(", ");
        conflicts.push({
          brand_id: bp.brand_id,
          process_id: bp.process_id,
          conflict_date: dateStr,
          conflict_type: "insufficient_staffing",
          severity: "critical",
          message: `${brandName} — ${procName} is understaffed (${actual}/${required}) on ${dateStr}. Off/Unavailable: ${reasonSummary}.`,
          suggested_backups: findBackupCandidates({
            brandId: bp.brand_id,
            dateStr,
            assignedEmployeeIds: assignedIds,
            employees: activeEmployees,
            entryByEmpDate,
            leaveByEmpDate: maps.leaveByEmpDate,
            assignmentsByEmp: maps.assignmentsByEmp,
            brandProcesses,
          }),
        });
      }

      dailyCoverage.push({
        work_date: dateStr,
        brand_id: bp.brand_id,
        process_id: bp.process_id,
        operates: true,
        required_staff: required,
        actual_staff: actual,
        working_employee_ids: workingEmployees,
        status: coverageStatus,
      });
    }
  }

  // 2. Validate employee-level constraints & preferences
  for (const emp of activeEmployees) {
    let consecutiveWorking = 0;
    const empAssignments = maps.assignmentsByEmp.get(emp.id) || [];
    const primaryBrandId = empAssignments[0]?.brand_id || null;
    const primaryProcId = empAssignments[0]?.process_id || null;

    for (const dateStr of dates) {
      const dow = getDayOfWeek(dateStr);
      const entry = entryByEmpDate.get(`${emp.id}::${dateStr}`);
      const leave = maps.leaveByEmpDate.get(`${emp.id}::${dateStr}`);

      if (!entry) continue;

      if (entry.status === ENTRY_STATUS.WORKING) {
        consecutiveWorking += 1;

        if (leave) {
          conflicts.push({
            brand_id: primaryBrandId,
            process_id: primaryProcId,
            employee_id: emp.id,
            conflict_date: dateStr,
            conflict_type: "leave_conflict",
            severity: "critical",
            message: `${emp.full_name} is marked working on ${dateStr}, conflicting with approved ${leave.leave_type.replace(/_/g, " ")}.`,
          });
        } else if (emp.weekly_off_day === dow) {
          const affectedBrands = [
            ...new Set(
              empAssignments.map(
                (a) => maps.brandById.get(a.brand_id)?.name || a.brand_id
              )
            ),
          ];
          conflicts.push({
            brand_id: primaryBrandId,
            process_id: primaryProcId,
            employee_id: emp.id,
            conflict_date: dateStr,
            conflict_type: "preference_overridden",
            severity: "warning",
            message: `${emp.full_name}'s preferred weekly off (${DAY_NAMES[dow]}) on ${dateStr} was scheduled as working to maintain required coverage${
              affectedBrands.length ? ` for ${affectedBrands.join(", ")}` : ""
            }.`,
          });
        }

        if (consecutiveWorking === 7) {
          conflicts.push({
            brand_id: primaryBrandId,
            process_id: primaryProcId,
            employee_id: emp.id,
            conflict_date: dateStr,
            conflict_type: "consecutive_work_days",
            severity: "warning",
            message: `${emp.full_name} is scheduled 7+ consecutive working days through ${dateStr} (consider granting a comp-off).`,
          });
        }
      } else {
        consecutiveWorking = 0;
      }
    }
  }

  const criticalCount = conflicts.filter(
    (c) => c.severity === "critical"
  ).length;
  const warningCount = conflicts.filter(
    (c) => c.severity === "warning"
  ).length;

  return {
    year,
    month,
    dates,
    entries,
    conflicts,
    dailyCoverage,
    summary: {
      totalEmployees: activeEmployees.length,
      totalDays: dates.length,
      totalEntries: entries.length,
      totalOperatingSlots: dailyCoverage.filter((d) => d.operates).length,
      coveredSlots: dailyCoverage.filter(
        (d) => d.operates && d.status === "covered"
      ).length,
      criticalConflicts: criticalCount,
      warningConflicts: warningCount,
      isPublishReady: criticalCount === 0,
    },
  };
}

/**
 * Evaluates the impact of an incremental change (e.g. a new leave/unavailability
 * or a manual entry edit) against an existing roster without rebuilding unrelated days.
 */
export function evaluateRosterChange(input, { employeeId, workDate, newStatus }) {
  const beforeValidation = validateRoster(input);
  const updatedEntries = input.entries.map((entry) =>
    entry.employee_id === employeeId && entry.work_date === workDate
      ? { ...entry, status: newStatus }
      : entry
  );

  // Also include simulated leave if marking unavailable/leave so validation catches overrides
  const nextLeaves = [...(input.leaves || [])];
  if (HARD_UNAVAILABLE_STATUSES.has(newStatus)) {
    const existingIdx = nextLeaves.findIndex(
      (l) => l.employee_id === employeeId && l.leave_date === workDate
    );
    if (existingIdx === -1) {
      nextLeaves.push({
        employee_id: employeeId,
        leave_date: workDate,
        leave_type: newStatus,
      });
    }
  }

  const afterValidation = validateRoster({
    ...input,
    leaves: nextLeaves,
    entries: updatedEntries,
  });

  const beforeKeys = new Set(
    beforeValidation.conflicts.map(
      (c) =>
        `${c.conflict_date}::${c.conflict_type}::${c.brand_id || ""}::${c.process_id || ""}::${c.employee_id || ""}`
    )
  );

  const newlyIntroducedConflicts = afterValidation.conflicts.filter((c) => {
    const k = `${c.conflict_date}::${c.conflict_type}::${c.brand_id || ""}::${c.process_id || ""}::${c.employee_id || ""}`;
    return !beforeKeys.has(k);
  });

  const affectedAssignments = (input.assignments || []).filter(
    (a) => a.employee_id === employeeId
  );

  return {
    beforeSummary: beforeValidation.summary,
    afterSummary: afterValidation.summary,
    updatedEntries,
    allConflicts: afterValidation.conflicts,
    newlyIntroducedConflicts,
    affectedBrandIds: [...new Set(affectedAssignments.map((a) => a.brand_id))],
    dailyCoverage: afterValidation.dailyCoverage,
  };
}
