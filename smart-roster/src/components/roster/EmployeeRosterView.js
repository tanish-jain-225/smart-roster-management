"use client";

import { useMemo, useState } from "react";
import { DAY_NAMES, ENTRY_STATUS, getDayOfWeek } from "@/lib/rosterEngine";
import {
  STATUS_META,
  UNSCHEDULED_META,
  buildEntryLookup,
} from "@/lib/rosterUtils";

export default function EmployeeRosterView({
  dataset,
  dates,
  entries,
  onCellClick,
}) {
  const employees = useMemo(
    () => (dataset.employees || []).filter((e) => e.is_active !== false),
    [dataset.employees]
  );
  const [selectedEmpId, setSelectedEmpId] = useState(employees[0]?.id || "");

  const activeEmpId = employees.some((e) => e.id === selectedEmpId)
    ? selectedEmpId
    : employees[0]?.id || "";

  const employee = employees.find((e) => e.id === activeEmpId);
  const pod = (dataset.pods || []).find((p) => p.id === employee?.pod_id);
  const podLead = (dataset.employees || []).find(
    (e) => e.id === pod?.lead_employee_id
  );

  const entryLookup = useMemo(() => buildEntryLookup(entries), [entries]);
  const brandById = useMemo(
    () => new Map((dataset.brands || []).map((b) => [b.id, b])),
    [dataset.brands]
  );
  const processById = useMemo(
    () => new Map((dataset.processes || []).map((p) => [p.id, p])),
    [dataset.processes]
  );
  const holidayByDate = useMemo(
    () => new Map((dataset.publicHolidays || []).map((h) => [h.holiday_date, h])),
    [dataset.publicHolidays]
  );

  const empAssignments = useMemo(() => {
    return (dataset.assignments || [])
      .filter((a) => a.employee_id === activeEmpId)
      .map((a) => ({
        ...a,
        brandName: brandById.get(a.brand_id)?.name || a.brand_id,
        processName: processById.get(a.process_id)?.name || a.process_id,
      }));
  }, [dataset.assignments, activeEmpId, brandById, processById]);

  const stats = useMemo(() => {
    const counts = {
      working: 0,
      weekly_off: 0,
      public_holiday: 0,
      leaves: 0,
    };
    for (const d of dates) {
      const st = entryLookup.get(`${activeEmpId}::${d}`)?.status;
      if (st === ENTRY_STATUS.WORKING) counts.working += 1;
      else if (st === ENTRY_STATUS.WEEKLY_OFF) counts.weekly_off += 1;
      else if (st === ENTRY_STATUS.PUBLIC_HOLIDAY) counts.public_holiday += 1;
      else if (st) counts.leaves += 1;
    }
    return counts;
  }, [dates, entryLookup, activeEmpId]);

  // Pad calendar grid to start on Sunday (0)
  const leadingEmptyDays = dates[0] ? getDayOfWeek(dates[0]) : 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="space-y-1">
          <label
            htmlFor="employee-selector"
            className="block text-xs font-medium text-slate-500"
          >
            Select Employee
          </label>
          <select
            id="employee-selector"
            name="selectedEmployeeId"
            value={activeEmpId}
            onChange={(e) => setSelectedEmpId(e.target.value)}
            className="w-72 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-900 outline-none focus:border-indigo-400 focus:bg-white"
          >
            {employees.map((e) => (
              <option key={e.id} value={e.id}>
                {e.full_name} ({e.email})
              </option>
            ))}
          </select>
        </div>

        {employee && (
          <div className="flex flex-wrap gap-3 text-xs">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2">
              <div className="text-slate-500">Pod &amp; Lead</div>
              <div className="mt-0.5 font-semibold text-slate-900">
                {pod?.name || "None"} · {podLead?.full_name || "—"}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2">
              <div className="text-slate-500">Preferred Off</div>
              <div className="mt-0.5 font-semibold text-slate-900">
                {DAY_NAMES[employee.weekly_off_day] || "Sun"}
              </div>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2">
              <div className="text-emerald-700">Working Days</div>
              <div className="mt-0.5 font-semibold text-emerald-900">
                {stats.working}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2">
              <div className="text-slate-500">Weekly Offs / Holidays</div>
              <div className="mt-0.5 font-semibold text-slate-900">
                {stats.weekly_off} / {stats.public_holiday}
              </div>
            </div>
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2">
              <div className="text-rose-700">Leaves / Comp-Offs</div>
              <div className="mt-0.5 font-semibold text-rose-900">
                {stats.leaves}
              </div>
            </div>
          </div>
        )}
      </div>

      {employee && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                {employee.full_name} — Individual Monthly Calendar
              </h3>
              <p className="text-xs text-slate-500">
                Assigned Coverage:{" "}
                {empAssignments.length > 0
                  ? empAssignments
                      .map((a) => `${a.brandName} (${a.processName})`)
                      .join(" · ")
                  : "No brand assignments"}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 text-center text-xs font-semibold text-slate-500">
            {DAY_NAMES.map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-2">
            {Array.from({ length: leadingEmptyDays }).map((_, idx) => (
              <div
                key={`empty-${idx}`}
                className="h-20 rounded-xl bg-slate-50/60"
              />
            ))}

            {dates.map((dateStr) => {
              const entry = entryLookup.get(`${activeEmpId}::${dateStr}`);
              const meta = entry
                ? STATUS_META[entry.status] || STATUS_META.working
                : UNSCHEDULED_META;
              const holiday = holidayByDate.get(dateStr);
              const overridden = Boolean(entry?.preference_overridden);

              return (
                <button
                  key={dateStr}
                  type="button"
                  onClick={() =>
                    onCellClick?.({ employee, workDate: dateStr, entry })
                  }
                  className={`flex h-20 flex-col justify-between rounded-xl border p-2 text-left transition ${
                    meta.cellClass
                  } ${overridden ? "ring-2 ring-amber-400" : ""} ${
                    onCellClick ? "cursor-pointer hover:shadow-sm" : "cursor-default"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">
                      {Number(dateStr.slice(8, 10))}
                    </span>
                    <span className="font-mono text-[10px] font-semibold">
                      {meta.short}
                    </span>
                  </div>
                  <div>
                    <div className="truncate text-[11px] font-medium">
                      {meta.label}
                    </div>
                    {holiday && (
                      <div className="truncate text-[10px] opacity-80">
                        {holiday.name}
                      </div>
                    )}
                    {overridden && (
                      <div className="truncate text-[10px] font-semibold text-amber-900">
                        Pref. off overridden
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
