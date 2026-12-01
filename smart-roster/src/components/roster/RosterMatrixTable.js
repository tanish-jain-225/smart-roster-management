"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { DAY_NAMES } from "@/lib/rosterEngine";
import {
  STATUS_META,
  UNSCHEDULED_META,
  buildEntryLookup,
  getDateHeaderParts,
} from "@/lib/rosterUtils";

export default function RosterMatrixTable({
  employees = [],
  pods = [],
  dates = [],
  entries = [],
  publicHolidays = [],
  assignments = [],
  brands = [],
  onCellClick,
  title = "Monthly Schedule Matrix",
  subtitle,
}) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const entryLookup = useMemo(() => buildEntryLookup(entries), [entries]);
  const podById = useMemo(() => new Map(pods.map((p) => [p.id, p])), [pods]);
  const holidayDates = useMemo(
    () => new Set(publicHolidays.map((h) => h.holiday_date)),
    [publicHolidays]
  );
  const brandById = useMemo(
    () => new Map(brands.map((b) => [b.id, b])),
    [brands]
  );

  const empBrandsMap = useMemo(() => {
    const map = new Map();
    for (const a of assignments) {
      if (!map.has(a.employee_id)) map.set(a.employee_id, new Set());
      const name = brandById.get(a.brand_id)?.name;
      if (name) map.get(a.employee_id).add(name);
    }
    return map;
  }, [assignments, brandById]);

  const filteredEmployees = useMemo(() => {
    const q = query.trim().toLowerCase();
    return employees.filter((emp) => {
      if (emp.is_active === false) return false;
      if (q) {
        const podName = podById.get(emp.pod_id)?.name || "";
        const empBrands = [...(empBrandsMap.get(emp.id) || [])].join(" ");
        const haystack =
          `${emp.full_name} ${emp.email || ""} ${podName} ${empBrands}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      if (statusFilter !== "all") {
        const hasMatchingStatus = dates.some(
          (d) => entryLookup.get(`${emp.id}::${d}`)?.status === statusFilter
        );
        if (!hasMatchingStatus) return false;
      }
      return true;
    });
  }, [employees, query, statusFilter, podById, empBrandsMap, dates, entryLookup]);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
          {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              id="matrix-employee-search"
              name="matrixEmployeeSearch"
              type="text"
              aria-label="Filter employee, pod, or brand"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter employee, pod, or brand..."
              className="w-56 rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-800 outline-none focus:border-indigo-400 focus:bg-white"
            />
          </div>
          <select
            id="matrix-status-filter"
            name="matrixStatusFilter"
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-indigo-400"
          >
            <option value="all">All statuses</option>
            {Object.entries(STATUS_META).map(([key, meta]) => (
              <option key={key} value={key}>
                Has {meta.label} ({meta.short})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-2.5 text-[11px] text-slate-600">
        {Object.entries(STATUS_META).map(([key, meta]) => (
          <span key={key} className="inline-flex items-center gap-1.5">
            <span
              className={`inline-flex h-5 min-w-6 items-center justify-center rounded border px-1 font-mono text-[10px] font-semibold ${meta.cellClass}`}
            >
              {meta.short}
            </span>
            {meta.label}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-flex h-5 w-6 items-center justify-center rounded border border-emerald-200 bg-emerald-50 font-mono text-[10px] font-semibold text-emerald-800 ring-2 ring-amber-400">
            W
          </span>
          Pref. Off Overridden
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50">
              <th className="sticky left-0 z-10 min-w-[210px] border-r border-slate-200 bg-slate-50 px-4 py-2.5 text-left font-semibold text-slate-700">
                Employee ({filteredEmployees.length})
              </th>
              {dates.map((dateStr) => {
                const { dayNum, dowLabel, isSunday } =
                  getDateHeaderParts(dateStr);
                const isHoliday = holidayDates.has(dateStr);
                return (
                  <th
                    key={dateStr}
                    title={dateStr}
                    className={`min-w-[38px] px-1 py-2 text-center font-medium ${
                      isHoliday
                        ? "bg-sky-50 text-sky-800"
                        : isSunday
                          ? "bg-slate-100 text-slate-600"
                          : "text-slate-600"
                    }`}
                  >
                    <div className="text-[11px] font-semibold">{dayNum}</div>
                    <div className="text-[10px] opacity-75">{dowLabel}</div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredEmployees.map((emp) => {
              const pod = podById.get(emp.pod_id);
              const isLead = pod?.lead_employee_id === emp.id;
              const brandList = [...(empBrandsMap.get(emp.id) || [])];

              return (
                <tr key={emp.id} className="hover:bg-slate-50/80">
                  <td className="sticky left-0 z-10 border-r border-slate-200 bg-white px-4 py-2">
                    <div className="flex items-center gap-1.5">
                      <span className="font-medium text-slate-900">
                        {emp.full_name}
                      </span>
                      {isLead && (
                        <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700">
                          Lead
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 truncate text-[11px] text-slate-500">
                      {pod?.name || "No Pod"} · Off{" "}
                      {DAY_NAMES[emp.weekly_off_day] || "Sun"}
                      {brandList.length > 0
                        ? ` · ${brandList.slice(0, 2).join(", ")}${brandList.length > 2 ? ` +${brandList.length - 2}` : ""}`
                        : ""}
                    </div>
                  </td>
                  {dates.map((dateStr) => {
                    const entry = entryLookup.get(`${emp.id}::${dateStr}`);
                    const meta = entry
                      ? STATUS_META[entry.status] || STATUS_META.working
                      : UNSCHEDULED_META;
                    const overridden = Boolean(entry?.preference_overridden);

                    return (
                      <td key={dateStr} className="p-0.5 text-center">
                        <button
                          type="button"
                          onClick={() =>
                            onCellClick?.({
                              employee: emp,
                              workDate: dateStr,
                              entry,
                            })
                          }
                          title={`${emp.full_name} on ${dateStr}: ${meta.label}${overridden ? " (Preferred weekly off overridden for coverage)" : ""}`}
                          className={`inline-flex h-7 w-8 items-center justify-center rounded border font-mono text-[10px] font-semibold transition ${
                            meta.cellClass
                          } ${overridden ? "ring-2 ring-amber-400" : ""} ${
                            onCellClick
                              ? "cursor-pointer hover:scale-105 hover:shadow-xs"
                              : "cursor-default"
                          }`}
                        >
                          {meta.short}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
            {filteredEmployees.length === 0 && (
              <tr>
                <td
                  colSpan={dates.length + 1}
                  className="px-4 py-8 text-center text-sm text-slate-500"
                >
                  No employees match your current filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
