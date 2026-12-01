"use client";

import { useMemo, useState } from "react";
import {
  RULE_LABELS,
  buildCoverageLookup,
  getDateHeaderParts,
} from "@/lib/rosterUtils";

const COVERAGE_CELL = {
  covered: "bg-emerald-50 text-emerald-700 border-emerald-200",
  understaffed: "bg-amber-100 text-amber-900 border-amber-300 font-bold",
  gap: "bg-rose-100 text-rose-800 border-rose-300 font-bold",
  unassigned: "bg-rose-100 text-rose-800 border-rose-300 font-bold",
  holiday_off: "bg-sky-50 text-sky-600 border-sky-200",
  closed: "bg-slate-100 text-slate-400 border-slate-200",
};

export default function ProcessRosterView({
  dataset,
  dates,
  dailyCoverage = [],
}) {
  const processes = useMemo(() => dataset.processes || [], [dataset.processes]);
  const [selectedProcessId, setSelectedProcessId] = useState(
    processes[0]?.id || ""
  );

  const activeProcessId = processes.some((p) => p.id === selectedProcessId)
    ? selectedProcessId
    : processes[0]?.id || "";

  const activeProcess = processes.find((p) => p.id === activeProcessId);

  const brandById = useMemo(
    () => new Map((dataset.brands || []).map((b) => [b.id, b])),
    [dataset.brands]
  );
  const employeeById = useMemo(
    () => new Map((dataset.employees || []).map((e) => [e.id, e])),
    [dataset.employees]
  );
  const coverageLookup = useMemo(
    () => buildCoverageLookup(dailyCoverage),
    [dailyCoverage]
  );

  const processBrands = useMemo(() => {
    return (dataset.brandProcesses || [])
      .filter((bp) => bp.process_id === activeProcessId)
      .map((bp) => {
        const brand = brandById.get(bp.brand_id);
        const specialists = (dataset.assignments || [])
          .filter(
            (a) => a.brand_id === bp.brand_id && a.process_id === bp.process_id
          )
          .map((a) => employeeById.get(a.employee_id))
          .filter(Boolean);

        return {
          ...bp,
          brandName: brand?.name || bp.brand_id,
          specialists,
        };
      })
      .sort((a, b) => a.brandName.localeCompare(b.brandName));
  }, [
    dataset.brandProcesses,
    dataset.assignments,
    activeProcessId,
    brandById,
    employeeById,
  ]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {processes.map((proc) => {
          const count = (dataset.brandProcesses || []).filter(
            (bp) => bp.process_id === proc.id
          ).length;
          const isSelected = proc.id === activeProcessId;

          return (
            <button
              key={proc.id}
              type="button"
              onClick={() => setSelectedProcessId(proc.id)}
              className={`rounded-xl border px-4 py-2 text-xs font-medium transition ${
                isSelected
                  ? "border-indigo-600 bg-indigo-600 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {proc.name} ({count} brands)
            </button>
          );
        })}
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4">
          <h3 className="text-sm font-semibold text-slate-900">
            {activeProcess?.name || "Process"} Coverage Schedule
          </h3>
          <p className="text-xs text-slate-500">
            Daily staffing count (`actual/required`) across all {processBrands.length} brands running this process.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="sticky left-0 z-10 min-w-[230px] border-r border-slate-200 bg-slate-50 px-4 py-2.5 text-left font-semibold text-slate-700">
                  Brand &amp; Assigned Specialists
                </th>
                {dates.map((d) => {
                  const { dayNum, dowLabel } = getDateHeaderParts(d);
                  return (
                    <th
                      key={d}
                      className="min-w-[34px] px-1 py-2 text-center font-medium text-slate-600"
                    >
                      <div>{dayNum}</div>
                      <div className="text-[10px] opacity-75">{dowLabel}</div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {processBrands.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/70">
                  <td className="sticky left-0 z-10 border-r border-slate-200 bg-white px-4 py-2">
                    <div className="font-semibold text-slate-900">
                      {row.brandName}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {RULE_LABELS[row.working_rule] || row.working_rule} · Min{" "}
                      {row.min_staff}
                    </div>
                    <div className="mt-0.5 text-[11px] text-indigo-700">
                      {row.specialists.map((s) => s.full_name).join(", ") ||
                        "Unassigned"}
                    </div>
                  </td>
                  {dates.map((d) => {
                    const cov = coverageLookup.get(
                      `${row.brand_id}::${row.process_id}::${d}`
                    );
                    const status = cov?.status || "closed";
                    const cls = COVERAGE_CELL[status] || COVERAGE_CELL.closed;
                    const text = cov?.operates
                      ? `${cov.actual_staff}/${cov.required_staff}`
                      : status === "holiday_off"
                        ? "PH"
                        : "—";

                    return (
                      <td key={d} className="p-0.5 text-center">
                        <span
                          className={`inline-flex h-6 w-7 items-center justify-center rounded border font-mono text-[10px] ${cls}`}
                        >
                          {text}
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
    </div>
  );
}
