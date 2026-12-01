"use client";

import { useMemo, useState } from "react";
import { ShieldCheck, Users } from "lucide-react";
import RosterMatrixTable from "@/components/roster/RosterMatrixTable";

export default function PodRosterView({
  dataset,
  dates,
  entries,
  onCellClick,
}) {
  const pods = useMemo(() => dataset.pods || [], [dataset.pods]);
  const [selectedPodId, setSelectedPodId] = useState(pods[0]?.id || "");

  const activePodId = pods.some((p) => p.id === selectedPodId)
    ? selectedPodId
    : pods[0]?.id || "";

  const activePod = pods.find((p) => p.id === activePodId);

  const podEmployees = useMemo(
    () =>
      (dataset.employees || []).filter(
        (e) => e.pod_id === activePodId && e.is_active !== false
      ),
    [dataset.employees, activePodId]
  );

  const podLead = useMemo(
    () =>
      (dataset.employees || []).find(
        (e) => e.id === activePod?.lead_employee_id
      ),
    [dataset.employees, activePod]
  );

  const podBrands = useMemo(() => {
    const empIds = new Set(podEmployees.map((e) => e.id));
    const brandIds = new Set(
      (dataset.assignments || [])
        .filter((a) => empIds.has(a.employee_id))
        .map((a) => a.brand_id)
    );
    return (dataset.brands || []).filter((b) => brandIds.has(b.id));
  }, [podEmployees, dataset.assignments, dataset.brands]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {pods.map((pod) => {
          const lead = (dataset.employees || []).find(
            (e) => e.id === pod.lead_employee_id
          );
          const count = (dataset.employees || []).filter(
            (e) => e.pod_id === pod.id && e.is_active !== false
          ).length;
          const isSelected = pod.id === activePodId;

          return (
            <button
              key={pod.id}
              type="button"
              onClick={() => setSelectedPodId(pod.id)}
              className={`rounded-2xl border p-4 text-left transition ${
                isSelected
                  ? "border-indigo-500 bg-indigo-50/50 ring-1 ring-indigo-500"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-900">
                  {pod.name}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                  <Users className="h-3 w-3" />
                  {count}
                </span>
              </div>
              <div className="mt-1.5 flex items-center gap-1 text-xs text-slate-500">
                <ShieldCheck className="h-3.5 w-3.5 text-indigo-600" />
                Lead: {lead?.full_name || "Unassigned"}
              </div>
            </button>
          );
        })}
      </div>

      {activePod && (
        <div className="rounded-2xl border border-slate-200 bg-white px-5 py-3.5 text-xs text-slate-600">
          <span className="font-semibold text-slate-900">{activePod.name}</span>
          {" · "}Pod Lead:{" "}
          <span className="font-medium text-slate-800">
            {podLead?.full_name || "Unassigned"}
          </span>
          {" · "}Managed Brands ({podBrands.length}):{" "}
          <span className="text-slate-700">
            {podBrands.map((b) => b.name).join(", ") || "None"}
          </span>
        </div>
      )}

      <RosterMatrixTable
        title={`${activePod?.name || "Pod"} Schedule`}
        subtitle={`Showing ${podEmployees.length} active employees overseen by ${podLead?.full_name || "Pod Lead"}`}
        employees={podEmployees}
        pods={dataset.pods}
        dates={dates}
        entries={entries}
        publicHolidays={dataset.publicHolidays}
        assignments={dataset.assignments}
        brands={dataset.brands}
        onCellClick={onCellClick}
      />
    </div>
  );
}
