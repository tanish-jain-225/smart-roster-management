import test from "node:test";
import assert from "node:assert/strict";
import {
  WORKING_RULES,
  ENTRY_STATUS,
  getMonthDates,
  getDayOfWeek,
  generateMonthlyRoster,
  validateRoster,
  evaluateRosterChange,
} from "../src/lib/rosterEngine.js";

function makeFixture() {
  const pods = [{ id: "pod-1", name: "Pod Alpha" }];
  const employees = [
    {
      id: "emp-1",
      full_name: "Diya Nair",
      pod_id: "pod-1",
      weekly_off_day: 0, // Sunday
      is_active: true,
    },
    {
      id: "emp-2",
      full_name: "Kabir Sharma",
      pod_id: "pod-1",
      weekly_off_day: 0,
      is_active: true,
    },
    {
      id: "emp-3",
      full_name: "Meera Joshi",
      pod_id: "pod-1",
      weekly_off_day: 4, // Thursday
      is_active: true,
    },
    {
      id: "emp-4",
      full_name: "Ananya Verma",
      pod_id: "pod-1",
      weekly_off_day: 6, // Saturday
      is_active: true,
    },
    {
      id: "emp-backup",
      full_name: "Rohan Kulkarni",
      pod_id: "pod-1",
      weekly_off_day: 2, // Tuesday
      is_active: true,
    },
  ];
  const brands = [
    { id: "brand-single-a", name: "GlowVeda" },
    { id: "brand-single-b", name: "AromaCraft" },
    { id: "brand-365", name: "VelvetSkin" },
    { id: "brand-multi", name: "LuminaBeauty" },
  ];
  const processes = [
    { id: "proc-cs", name: "Customer Support (CS)" },
    { id: "proc-acc", name: "Abandoned Cart Conversions (ACC)" },
  ];
  const brandProcesses = [
    {
      id: "bp-1",
      brand_id: "brand-single-a",
      process_id: "proc-cs",
      working_rule: WORKING_RULES.DAILY_EXCEPT_HOLIDAYS,
      min_staff: 1,
    },
    {
      id: "bp-2",
      brand_id: "brand-single-b",
      process_id: "proc-acc",
      working_rule: WORKING_RULES.NO_SUNDAYS_NO_HOLIDAYS,
      min_staff: 1,
    },
    {
      id: "bp-3",
      brand_id: "brand-365",
      process_id: "proc-cs",
      working_rule: WORKING_RULES.ALL_DAYS,
      min_staff: 1,
    },
    {
      id: "bp-4",
      brand_id: "brand-multi",
      process_id: "proc-cs",
      working_rule: WORKING_RULES.ALL_DAYS,
      min_staff: 2,
    },
  ];
  const assignments = [
    // emp-1 manages two single-resource brands
    { employee_id: "emp-1", brand_id: "brand-single-a", process_id: "proc-cs" },
    { employee_id: "emp-1", brand_id: "brand-single-b", process_id: "proc-acc" },
    // emp-backup handles 365-day single-resource brand
    { employee_id: "emp-backup", brand_id: "brand-365", process_id: "proc-cs" },
    // 3 employees share LuminaBeauty CS (min_staff = 2)
    { employee_id: "emp-2", brand_id: "brand-multi", process_id: "proc-cs" },
    { employee_id: "emp-3", brand_id: "brand-multi", process_id: "proc-cs" },
    { employee_id: "emp-4", brand_id: "brand-multi", process_id: "proc-cs" },
  ];
  const publicHolidays = [{ holiday_date: "2026-12-25", name: "Christmas Day" }];
  const leaves = [
    {
      employee_id: "emp-1",
      leave_date: "2026-12-10",
      leave_type: "planned_leave",
    },
    {
      employee_id: "emp-2",
      leave_date: "2026-12-14", // Monday: emp-3 & emp-4 are both working -> 2/2 covered
      leave_type: "comp_off",
    },
  ];

  return {
    year: 2026,
    month: 12,
    pods,
    employees,
    brands,
    processes,
    brandProcesses,
    assignments,
    publicHolidays,
    leaves,
  };
}

test("getMonthDates and getDayOfWeek compute exact calendar dates", () => {
  const dates = getMonthDates(2026, 12);
  assert.equal(dates.length, 31);
  assert.equal(dates[0], "2026-12-01");
  assert.equal(dates[30], "2026-12-31");
  assert.equal(getDayOfWeek("2026-12-06"), 0); // Sunday
  assert.equal(getDayOfWeek("2026-12-25"), 5); // Friday
});

test("single-resource leave flags coverage gaps across all assigned brands and suggests pod backups", () => {
  const result = generateMonthlyRoster(makeFixture());

  const dec10Critical = result.conflicts.filter(
    (c) => c.conflict_date === "2026-12-10" && c.severity === "critical"
  );
  // Both GlowVeda CS and AromaCraft ACC must be flagged
  assert.equal(dec10Critical.length, 2);
  assert.deepEqual(
    dec10Critical.map((c) => c.brand_id).sort(),
    ["brand-single-a", "brand-single-b"]
  );
  assert.ok(dec10Critical[0].suggested_backups.length > 0);
  assert.equal(dec10Critical[0].suggested_backups[0].same_pod, true);
});

test("multi-resource brand maintains coverage when 1 of 3 employees takes comp-off on a shared day", () => {
  const result = generateMonthlyRoster(makeFixture());

  const dec14Multi = result.dailyCoverage.find(
    (d) => d.work_date === "2026-12-14" && d.brand_id === "brand-multi"
  );
  assert.equal(dec14Multi.required_staff, 2);
  assert.equal(dec14Multi.actual_staff, 2);
  assert.equal(dec14Multi.status, "covered");
});

test("mandatory client coverage overrides preferred weekly-off day with a warning", () => {
  const result = generateMonthlyRoster(makeFixture());

  // emp-backup has weekly_off_day = 2 (Tuesday, e.g. 2026-12-01) and owns a 365_days single brand
  const dec01Entry = result.entries.find(
    (e) => e.employee_id === "emp-backup" && e.work_date === "2026-12-01"
  );
  assert.equal(dec01Entry.status, ENTRY_STATUS.WORKING);

  const prefWarning = result.conflicts.find(
    (c) =>
      c.conflict_date === "2026-12-01" &&
      c.employee_id === "emp-backup" &&
      c.conflict_type === "preference_overridden"
  );
  assert.ok(prefWarning);
  assert.equal(prefWarning.severity, "warning");
});

test("public holiday suspends daily_except_holidays but keeps 365_days operating", () => {
  const result = generateMonthlyRoster(makeFixture());

  const dec25GlowVeda = result.dailyCoverage.find(
    (d) => d.work_date === "2026-12-25" && d.brand_id === "brand-single-a"
  );
  const dec25VelvetSkin = result.dailyCoverage.find(
    (d) => d.work_date === "2026-12-25" && d.brand_id === "brand-365"
  );

  assert.equal(dec25GlowVeda.operates, false);
  assert.equal(dec25GlowVeda.status, "holiday_off");
  assert.equal(dec25VelvetSkin.operates, true);
  assert.equal(dec25VelvetSkin.status, "covered");
});

test("manual override placing employee on approved leave triggers leave_conflict", () => {
  const fixture = makeFixture();
  const generated = generateMonthlyRoster(fixture);

  const editedEntries = generated.entries.map((e) =>
    e.employee_id === "emp-1" && e.work_date === "2026-12-10"
      ? { ...e, status: ENTRY_STATUS.WORKING }
      : e
  );

  const validation = validateRoster({ ...fixture, entries: editedEntries });
  const leaveConflict = validation.conflicts.find(
    (c) =>
      c.employee_id === "emp-1" &&
      c.conflict_date === "2026-12-10" &&
      c.conflict_type === "leave_conflict"
  );
  assert.ok(leaveConflict);
  assert.equal(leaveConflict.severity, "critical");
});

test("evaluateRosterChange flags newly created multi-brand gaps incrementally", () => {
  const fixture = makeFixture();
  const generated = generateMonthlyRoster(fixture);

  const impact = evaluateRosterChange(
    { ...fixture, entries: generated.entries },
    {
      employeeId: "emp-1",
      workDate: "2026-12-11",
      newStatus: ENTRY_STATUS.UNAVAILABLE,
    }
  );

  assert.deepEqual(impact.affectedBrandIds.sort(), [
    "brand-single-a",
    "brand-single-b",
  ]);
  const newlyCritical = impact.newlyIntroducedConflicts.filter(
    (c) => c.severity === "critical"
  );
  assert.equal(newlyCritical.length, 2);
  assert.ok(
    newlyCritical.every(
      (c) => c.conflict_date === "2026-12-11" && c.severity === "critical"
    )
  );
});
