"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Search } from "lucide-react";
import {
  RULE_LABELS,
  buildCoverageLookup,
  getDateHeaderParts,
} from "@/lib/rosterUtils";

const COVERAGE_BADGE = {
  covered: "bg-emerald-50 text-emerald-700 border-emerald-200",
  understaffed: "bg-amber-100 text-amber-900 border-amber-300 font-bold",
  gap: "bg-rose-100 text-rose-800 border-rose-300 font-bold",
  unassigned: "bg-rose-100 text-rose-800 border-rose-300 font-bold",
  holiday_off: "bg-sky-50 text-sky-600 border-sky-200",
  closed: "bg-slate-100 text-slate-400 border-slate-200",
};

export default function BrandRosterView({
  dataset,
  dates,
  dailyCoverage = [],
}) {
  const [query, setQuery] = useState("");
  const [modelFilter, setModelFilter] = useState("all");

  const coverageLookup = useMemo(
    () => buildCoverageLookup(dailyCoverage),
    [dailyCoverage]
  );
  const employeeById = useMemo(
    () => new Map((dataset.employees || []).map((e) => [e.id, e])),
    [dataset.employees]
  );
  const processById = useMemo(
    () => new Map((dataset.processes || []).map((p) => [p.id, p])),
    [dataset.processes]
  );

  const brandRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (dataset.brands || [])
      .map((brand) => {
        const brandAssignments = (dataset.assignments || []).filter(
          (a) => a.brand_id === brand.id
        );
        const uniqueEmployeeIds = [
          ...new Set(brandAssignments.map((a) => a.employee_id)),
        ];
        const staffingModel =
          uniqueEmployeeIds.length <= 1 ? "single" : "multi";

        const processes = (dataset.brandProcesses || [])
          .filter((bp) => bp.brand_id === brand.id)
          .map((bp) => {
            const proc = processById.get(bp.process_id);
            const assignedEmps = brandAssignments
              .filter((a) => a.process_id === bp.process_id)
              .map((a) => employeeById.get(a.employee_id))
              .filter(Boolean);

            const issueDays = dates.filter((d) => {
              const cov = coverageLookup.get(
                `${brand.id}::${bp.process_id}::${d}`
              );
              return (
                cov &&
                cov.operates &&
                cov.status !== "covered"
              );
            }).length;

            return {
              ...bp,
              processName: proc?.name || bp.process_id,
              assignedEmps,
              issueDays,
            };
          });

        return {
          brand,
          staffingModel,
          uniqueEmployeeIds,
          assignedEmployees: uniqueEmployeeIds
            .map((id) => employeeById.get(id))
            .filter(Boolean),
          processes,
          totalIssueDays: processes.reduce((acc, p) => acc + p.issueDays, 0),
        };
      })
      .filter((row) => {
        if (modelFilter === "gaps" && row.totalIssueDays === 0) {
          return false;
        }
        if (
          (modelFilter === "single" || modelFilter === "multi") &&
          row.staffingModel !== modelFilter
        ) {
          return false;
        }
        if (q) {
          const text = `${row.brand.name} ${row.assignedEmployees.map((e) => e.full_name).join(" ")}`.toLowerCase();
          if (!text.includes(q)) return false;
        }
        return true;
      });
  }, [
    dataset.brands,
    dataset.assignments,
    dataset.brandProcesses,
    processById,
    employeeById,
    dates,
    coverageLookup,
    modelFilter,
    query,
  ]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Brand-Wise Coverage &amp; Operating Rules ({brandRows.length} Brands)
          </h3>
          <p className="text-xs text-slate-500">
            Shows assigned specialists, process rules, and daily actual/required staffing across the month.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              id="brand-view-search"
              name="brandViewSearch"
              type="text"
              aria-label="Search brand or specialist"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search brand or specialist..."
              className="w-52 rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-800 outline-none focus:border-indigo-400 focus:bg-white"
            />
          </div>
          <select
            id="brand-staffing-filter"
            name="brandStaffingFilter"
            aria-label="Filter by staffing model"
            value={modelFilter}
            onChange={(e) => setModelFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-indigo-400"
          >
            <option value="all">All Brands</option>
            <option value="single">Single-Resource Brands</option>
            <option value="multi">Multi-Employee Brands</option>
            <option value="gaps">Brands With Coverage Gaps</option>
          </select>
        </div>
      </div>

      <div className="space-y-4">
        {brandRows.map(
          ({
            brand,
            staffingModel,
            assignedEmployees,
            processes,
            totalIssueDays,
          }) => (
            <div
              key={brand.id}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-3.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h4 className="text-sm font-semibold text-slate-900">
                    {brand.name}
                  </h4>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      staffingModel === "single"
                        ? "bg-slate-200 text-slate-700"
                        : "bg-indigo-100 text-indigo-800"
                    }`}
                  >
                    {staffingModel === "single"
                      ? "Single Dedicated Resource"
                      : `Multi-Employee (${assignedEmployees.length})`}
                  </span>
                  {totalIssueDays === 0 ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                      <CheckCircle2 className="h-3 w-3" />
                      100% Covered
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-medium text-rose-700">
                      <AlertTriangle className="h-3 w-3" />
                      {totalIssueDays} Coverage Gap Slot(s)
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-600">
                  Team:{" "}
                  <span className="font-medium text-slate-800">
                    {assignedEmployees.map((e) => e.full_name).join(", ") ||
                      "Unassigned"}
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 bg-white">
                      <th className="sticky left-0 z-10 min-w-[230px] border-r border-slate-200 bg-white px-4 py-2 text-left font-medium text-slate-600">
                        Process &amp; Rule
                      </th>
                      {dates.map((d) => {
                        const { dayNum, dowLabel } = getDateHeaderParts(d);
                        return (
                          <th
                            key={d}
                            className="min-w-[34px] px-1 py-1.5 text-center font-medium text-slate-500"
                          >
                            <div>{dayNum}</div>
                            <div className="text-[10px] opacity-75">
                              {dowLabel}
                            </div>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {processes.map((proc) => (
                      <tr key={proc.id}>
                        <td className="sticky left-0 z-10 border-r border-slate-200 bg-white px-4 py-2">
                          <div className="font-medium text-slate-900">
                            {proc.processName}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {RULE_LABELS[proc.working_rule] || proc.working_rule}{" "}
                            · Min {proc.min_staff}
                          </div>
                          <div className="mt-0.5 text-[11px] text-indigo-700">
                            {proc.assignedEmps
                              .map((e) => e.full_name)
                              .join(", ") || "No specialist assigned"}
                          </div>
                        </td>
                        {dates.map((d) => {
                          const cov = coverageLookup.get(
                            `${brand.id}::${proc.process_id}::${d}`
                          );
                          const status = cov?.status || "closed";
                          const badge =
                            COVERAGE_BADGE[status] || COVERAGE_BADGE.closed;
                          const label = cov?.operates
                            ? `${cov.actual_staff}/${cov.required_staff}`
                            : status === "holiday_off"
                              ? "PH"
                              : "—";

                          return (
                            <td key={d} className="p-0.5 text-center">
                              <span
                                title={`${brand.name} · ${proc.processName} on ${d}: ${status.replace(/_/g, " ")}`}
                                className={`inline-flex h-6 w-7 items-center justify-center rounded border font-mono text-[10px] ${badge}`}
                              >
                                {label}
                              </span>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
}
