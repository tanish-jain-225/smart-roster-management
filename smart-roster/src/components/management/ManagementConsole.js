"use client";

import { useMemo, useState } from "react";
import {
  ArrowRight,
  Building2,
  CalendarOff,
  Link2,
  Loader2,
  Plus,
  Trash2,
  Users,
} from "lucide-react";
import { DAY_NAMES, ENTRY_STATUS } from "@/lib/rosterEngine";
import { RULE_LABELS } from "@/lib/rosterUtils";

const SUB_TABS = [
  { id: "team", label: "Team & Pods", Icon: Users },
  { id: "brands", label: "Brands, Processes & Rules", Icon: Building2 },
  { id: "assignments", label: "Assignments", Icon: Link2 },
  { id: "availability", label: "Leaves & Holidays", Icon: CalendarOff },
];

export default function ManagementConsole({
  dataset,
  onDatasetChanged,
  onNextStep,
}) {
  const [subTab, setSubTab] = useState("team");
  const [busyKey, setBusyKey] = useState(null);
  const [statusMsg, setStatusMsg] = useState(null);

  // Team & Pod forms
  const [podName, setPodName] = useState("");
  const [podLeadId, setPodLeadId] = useState("");
  const [empName, setEmpName] = useState("");
  const [empEmail, setEmpEmail] = useState("");
  const [empPodId, setEmpPodId] = useState(dataset?.pods?.[0]?.id || "");
  const [empOffDay, setEmpOffDay] = useState(0);

  // Brand, Process & Rule forms
  const [brandName, setBrandName] = useState("");
  const [processName, setProcessName] = useState("");
  const [bpBrandId, setBpBrandId] = useState(dataset?.brands?.[0]?.id || "");
  const [bpProcessId, setBpProcessId] = useState(
    dataset?.processes?.[0]?.id || ""
  );
  const [bpRule, setBpRule] = useState("daily_except_holidays");
  const [bpMinStaff, setBpMinStaff] = useState(1);

  // Assignment form
  const [assignEmpId, setAssignEmpId] = useState(
    dataset?.employees?.[0]?.id || ""
  );
  const [assignBrandId, setAssignBrandId] = useState(
    dataset?.brands?.[0]?.id || ""
  );
  const [assignProcessId, setAssignProcessId] = useState(
    dataset?.processes?.[0]?.id || ""
  );

  // Leave & Holiday forms
  const [leaveEmpId, setLeaveEmpId] = useState(
    dataset?.employees?.[0]?.id || ""
  );
  const [leaveDate, setLeaveDate] = useState("2026-12-22");
  const [leaveType, setLeaveType] = useState(ENTRY_STATUS.PLANNED_LEAVE);
  const [holidayDate, setHolidayDate] = useState("2026-12-31");
  const [holidayName, setHolidayName] = useState("");

  const pods = useMemo(() => dataset?.pods || [], [dataset]);
  const employees = useMemo(() => dataset?.employees || [], [dataset]);
  const brands = useMemo(() => dataset?.brands || [], [dataset]);
  const processes = useMemo(() => dataset?.processes || [], [dataset]);
  const brandProcesses = useMemo(
    () => dataset?.brandProcesses || [],
    [dataset]
  );
  const assignments = useMemo(() => dataset?.assignments || [], [dataset]);
  const leaves = useMemo(() => dataset?.leaves || [], [dataset]);
  const publicHolidays = useMemo(
    () => dataset?.publicHolidays || [],
    [dataset]
  );

  const podById = useMemo(() => new Map(pods.map((p) => [p.id, p])), [pods]);
  const empById = useMemo(
    () => new Map(employees.map((e) => [e.id, e])),
    [employees]
  );
  const brandById = useMemo(
    () => new Map(brands.map((b) => [b.id, b])),
    [brands]
  );
  const procById = useMemo(
    () => new Map(processes.map((p) => [p.id, p])),
    [processes]
  );

  const brandSplit = useMemo(() => {
    const byBrand = new Map();
    for (const a of assignments) {
      if (!byBrand.has(a.brand_id)) byBrand.set(a.brand_id, new Set());
      byBrand.get(a.brand_id).add(a.employee_id);
    }
    let single = 0;
    let multi = 0;
    for (const b of brands) {
      const count = byBrand.get(b.id)?.size ?? 0;
      if (count <= 1) single += 1;
      else multi += 1;
    }
    return { single, multi };
  }, [brands, assignments]);

  const runMutation = async (key, method, body, successText) => {
    setBusyKey(key);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/management", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Operation failed");
      await onDatasetChanged();
      setStatusMsg({ type: "success", text: successText });
      return true;
    } catch (err) {
      setStatusMsg({
        type: "error",
        text: err instanceof Error ? err.message : "Operation failed",
      });
      return false;
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Organization, Rules &amp; Availability Configuration
          </h2>
          <p className="text-xs text-slate-500">
            Add, edit, or remove employees, pods, pod leads, brands, processes, working rules, assignments, leaves, and public holidays without code changes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {SUB_TABS.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                subTab === id
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
          {onNextStep && (
            <button
              type="button"
              onClick={onNextStep}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
            >
              Next: 2. Roster Views
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {statusMsg && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium ${
            statusMsg.type === "error"
              ? "border-rose-200 bg-rose-50 text-rose-800"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      {/* Organization Snapshot KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-medium text-slate-500">
            Team &amp; Pods
          </div>
          <div className="mt-1 text-lg font-bold text-slate-900">
            {employees.filter((e) => e.is_active !== false).length} active staff
          </div>
          <div className="text-[11px] text-slate-500">
            {pods.length} operational pods ·{" "}
            {pods.filter((p) => p.lead_employee_id).length} pod leads
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-medium text-slate-500">
            D2C Brands ({brands.length})
          </div>
          <div className="mt-1 text-lg font-bold text-slate-900">
            {brandSplit.single} single · {brandSplit.multi} multi
          </div>
          <div className="text-[11px] text-slate-500">
            {brands.length > 0
              ? `${Math.round((brandSplit.single / brands.length) * 100)}% single-resource`
              : "0%"}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-medium text-slate-500">
            Processes &amp; Rules
          </div>
          <div className="mt-1 text-lg font-bold text-slate-900">
            {processes.length} processes · {brandProcesses.length} rules
          </div>
          <div className="text-[11px] text-slate-500">
            365-day, Daily, and No-Sun calendars
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-medium text-slate-500">
            Allocations &amp; Calendar
          </div>
          <div className="mt-1 text-lg font-bold text-slate-900">
            {assignments.length} assignments
          </div>
          <div className="text-[11px] text-slate-500">
            {leaves.length} leaves/comp-offs · {publicHolidays.length} holidays
          </div>
        </div>
      </div>

      {/* 1. TEAM & PODS */}
      {subTab === "team" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Add Pod */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!podName.trim()) return;
                const ok = await runMutation(
                  "add-pod",
                  "POST",
                  {
                    entity: "pod",
                    payload: {
                      name: podName.trim(),
                      lead_employee_id: podLeadId || null,
                    },
                  },
                  `Added pod "${podName.trim()}".`
                );
                if (ok) {
                  setPodName("");
                  setPodLeadId("");
                }
              }}
              className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <h3 className="text-sm font-semibold text-slate-900">
                Create Operational Pod
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  id="mgmt-pod-name"
                  name="podName"
                  aria-label="Pod name"
                  type="text"
                  required
                  value={podName}
                  onChange={(e) => setPodName(e.target.value)}
                  placeholder="Pod name (e.g. Pod Epsilon)"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                />
                <select
                  id="mgmt-pod-lead"
                  name="podLeadId"
                  aria-label="Pod Lead"
                  value={podLeadId}
                  onChange={(e) => setPodLeadId(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                >
                  <option value="">Pod Lead (optional)</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.full_name}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                disabled={busyKey === "add-pod"}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {busyKey === "add-pod" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Plus className="h-3.5 w-3.5" />
                )}
                Add Pod
              </button>
            </form>

            {/* Add Employee */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!empName.trim()) return;
                const ok = await runMutation(
                  "add-emp",
                  "POST",
                  {
                    entity: "employee",
                    payload: {
                      full_name: empName.trim(),
                      email: empEmail.trim() || null,
                      pod_id: empPodId || pods[0]?.id || null,
                      weekly_off_day: Number(empOffDay),
                      is_active: true,
                    },
                  },
                  `Added employee "${empName.trim()}".`
                );
                if (ok) {
                  setEmpName("");
                  setEmpEmail("");
                }
              }}
              className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <h3 className="text-sm font-semibold text-slate-900">
                Add Team Member
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  id="mgmt-emp-name"
                  name="employeeName"
                  aria-label="Employee full name"
                  type="text"
                  required
                  value={empName}
                  onChange={(e) => setEmpName(e.target.value)}
                  placeholder="Full name"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                />
                <input
                  id="mgmt-emp-email"
                  name="employeeEmail"
                  aria-label="Employee email"
                  type="email"
                  value={empEmail}
                  onChange={(e) => setEmpEmail(e.target.value)}
                  placeholder="Email (optional)"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                />
                <select
                  id="mgmt-emp-pod"
                  name="employeePodId"
                  aria-label="Employee Pod"
                  value={empPodId || pods[0]?.id || ""}
                  onChange={(e) => setEmpPodId(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                >
                  {pods.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <select
                  id="mgmt-emp-off-day"
                  name="employeeWeeklyOffDay"
                  aria-label="Preferred weekly off day"
                  value={empOffDay}
                  onChange={(e) => setEmpOffDay(Number(e.target.value))}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                >
                  {DAY_NAMES.map((d, idx) => (
                    <option key={d} value={idx}>
                      Pref. Off: {d}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                disabled={busyKey === "add-emp"}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {busyKey === "add-emp" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Plus className="h-3.5 w-3.5" />
                )}
                Add Employee
              </button>
            </form>
          </div>

          {/* Pods Table */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-3 text-sm font-semibold text-slate-900">
              Operational Pods ({pods.length})
            </div>
            <div className="divide-y divide-slate-100">
              {pods.map((pod) => (
                <div
                  key={pod.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-xs"
                >
                  <span className="font-semibold text-slate-900">
                    {pod.name}
                  </span>
                  <div className="flex items-center gap-3">
                    <label
                      htmlFor={`pod-lead-${pod.id}`}
                      className="text-slate-500"
                    >
                      Pod Lead:
                    </label>
                    <select
                      id={`pod-lead-${pod.id}`}
                      name={`podLead-${pod.id}`}
                      value={pod.lead_employee_id || ""}
                      onChange={(e) =>
                        runMutation(
                          `pod-lead-${pod.id}`,
                          "PATCH",
                          {
                            entity: "pod",
                            id: pod.id,
                            payload: {
                              lead_employee_id: e.target.value || null,
                            },
                          },
                          `Updated Pod Lead for ${pod.name}.`
                        )
                      }
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs"
                    >
                      <option value="">Unassigned</option>
                      {employees.map((emp) => (
                        <option key={emp.id} value={emp.id}>
                          {emp.full_name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Employees Table */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-3 text-sm font-semibold text-slate-900">
              Employees ({employees.length})
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-100 bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-4 py-2.5">Name</th>
                    <th className="px-4 py-2.5">Email</th>
                    <th className="px-4 py-2.5">Pod</th>
                    <th className="px-4 py-2.5">Preferred Off</th>
                    <th className="px-4 py-2.5">Active</th>
                    <th className="px-4 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {employees.map((emp) => (
                    <tr key={emp.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2 font-medium text-slate-900">
                        {emp.full_name}
                      </td>
                      <td className="px-4 py-2 text-slate-500">
                        {emp.email || "—"}
                      </td>
                      <td className="px-4 py-2">
                        <select
                          id={`emp-pod-${emp.id}`}
                          name={`empPod-${emp.id}`}
                          aria-label={`Pod for ${emp.full_name}`}
                          value={emp.pod_id || ""}
                          onChange={(e) =>
                            runMutation(
                              `emp-pod-${emp.id}`,
                              "PATCH",
                              {
                                entity: "employee",
                                id: emp.id,
                                payload: { pod_id: e.target.value || null },
                              },
                              `Moved ${emp.full_name} to ${podById.get(e.target.value)?.name || "pod"}.`
                            )
                          }
                          className="rounded border border-slate-200 bg-white px-2 py-1 text-xs"
                        >
                          <option value="">No Pod</option>
                          {pods.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-2">
                        <select
                          id={`emp-off-${emp.id}`}
                          name={`empOff-${emp.id}`}
                          aria-label={`Preferred weekly off for ${emp.full_name}`}
                          value={emp.weekly_off_day}
                          onChange={(e) =>
                            runMutation(
                              `emp-off-${emp.id}`,
                              "PATCH",
                              {
                                entity: "employee",
                                id: emp.id,
                                payload: {
                                  weekly_off_day: Number(e.target.value),
                                },
                              },
                              `Updated ${emp.full_name}'s preferred weekly off.`
                            )
                          }
                          className="rounded border border-slate-200 bg-white px-2 py-1 text-xs"
                        >
                          {DAY_NAMES.map((d, idx) => (
                            <option key={d} value={idx}>
                              {d}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-2">
                        <input
                          id={`emp-active-${emp.id}`}
                          name={`empActive-${emp.id}`}
                          aria-label={`Active status for ${emp.full_name}`}
                          type="checkbox"
                          checked={emp.is_active !== false}
                          onChange={(e) =>
                            runMutation(
                              `emp-active-${emp.id}`,
                              "PATCH",
                              {
                                entity: "employee",
                                id: emp.id,
                                payload: { is_active: e.target.checked },
                              },
                              `Updated active status for ${emp.full_name}.`
                            )
                          }
                          className="h-3.5 w-3.5 accent-indigo-600"
                        />
                      </td>
                      <td className="px-4 py-2 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            runMutation(
                              `del-emp-${emp.id}`,
                              "DELETE",
                              { entity: "employee", id: emp.id },
                              `Removed ${emp.full_name}.`
                            )
                          }
                          className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          title="Remove employee"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 2. BRANDS, PROCESSES & RULES */}
      {subTab === "brands" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!brandName.trim()) return;
                const ok = await runMutation(
                  "add-brand",
                  "POST",
                  {
                    entity: "brand",
                    payload: { name: brandName.trim() },
                  },
                  `Added brand "${brandName.trim()}".`
                );
                if (ok) setBrandName("");
              }}
              className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <h3 className="text-sm font-semibold text-slate-900">
                Add Brand
              </h3>
              <input
                id="mgmt-brand-name"
                name="brandName"
                aria-label="Brand name"
                type="text"
                required
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                placeholder="Brand name (e.g. AuraSkincare)"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Brand
              </button>
            </form>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!processName.trim()) return;
                const ok = await runMutation(
                  "add-proc",
                  "POST",
                  {
                    entity: "process",
                    payload: { name: processName.trim() },
                  },
                  `Added process "${processName.trim()}".`
                );
                if (ok) setProcessName("");
              }}
              className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <h3 className="text-sm font-semibold text-slate-900">
                Add Process
              </h3>
              <input
                id="mgmt-process-name"
                name="processName"
                aria-label="Process name"
                type="text"
                required
                value={processName}
                onChange={(e) => setProcessName(e.target.value)}
                placeholder="Process name (e.g. Live Chat)"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Process
              </button>
            </form>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await runMutation(
                  "add-bp",
                  "POST",
                  {
                    entity: "brand_process",
                    payload: {
                      brand_id: bpBrandId || brands[0]?.id,
                      process_id: bpProcessId || processes[0]?.id,
                      working_rule: bpRule,
                      min_staff: Number(bpMinStaff),
                    },
                  },
                  "Added brand-process working rule."
                );
              }}
              className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <h3 className="text-sm font-semibold text-slate-900">
                Add Brand-Process Rule
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <select
                  id="mgmt-bp-brand"
                  name="bpBrandId"
                  aria-label="Select brand for rule"
                  value={bpBrandId || brands[0]?.id || ""}
                  onChange={(e) => setBpBrandId(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs"
                >
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
                <select
                  id="mgmt-bp-process"
                  name="bpProcessId"
                  aria-label="Select process for rule"
                  value={bpProcessId || processes[0]?.id || ""}
                  onChange={(e) => setBpProcessId(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs"
                >
                  {processes.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <select
                  id="mgmt-bp-rule"
                  name="bpWorkingRule"
                  aria-label="Working calendar rule"
                  value={bpRule}
                  onChange={(e) => setBpRule(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs"
                >
                  {Object.entries(RULE_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
                <input
                  id="mgmt-bp-min-staff"
                  name="bpMinStaff"
                  aria-label="Minimum daily staff"
                  type="number"
                  min={1}
                  max={10}
                  value={bpMinStaff}
                  onChange={(e) => setBpMinStaff(Number(e.target.value))}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <Plus className="h-3.5 w-3.5" />
                Save Rule
              </button>
            </form>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-3 text-sm font-semibold text-slate-900">
              Client-Specific Working Rules ({brandProcesses.length})
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-100 bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-4 py-2.5">Brand</th>
                    <th className="px-4 py-2.5">Process</th>
                    <th className="px-4 py-2.5">Working Calendar Rule</th>
                    <th className="px-4 py-2.5">Min Staff</th>
                    <th className="px-4 py-2.5 text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {brandProcesses.map((bp) => (
                    <tr key={bp.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2 font-medium text-slate-900">
                        {brandById.get(bp.brand_id)?.name || bp.brand_id}
                      </td>
                      <td className="px-4 py-2 text-slate-700">
                        {procById.get(bp.process_id)?.name || bp.process_id}
                      </td>
                      <td className="px-4 py-2">
                        <select
                          id={`bp-rule-${bp.id}`}
                          name={`bpRule-${bp.id}`}
                          aria-label={`Working rule for ${brandById.get(bp.brand_id)?.name || "brand"} ${procById.get(bp.process_id)?.name || "process"}`}
                          value={bp.working_rule}
                          onChange={(e) =>
                            runMutation(
                              `bp-rule-${bp.id}`,
                              "PATCH",
                              {
                                entity: "brand_process",
                                id: bp.id,
                                payload: { working_rule: e.target.value },
                              },
                              "Updated working rule."
                            )
                          }
                          className="rounded border border-slate-200 bg-white px-2 py-1 text-xs"
                        >
                          {Object.entries(RULE_LABELS).map(([k, label]) => (
                            <option key={k} value={k}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-2">
                        <input
                          key={`${bp.id}-${bp.min_staff}`}
                          id={`bp-min-${bp.id}`}
                          name={`bpMin-${bp.id}`}
                          aria-label={`Minimum staff for ${brandById.get(bp.brand_id)?.name || "brand"} ${procById.get(bp.process_id)?.name || "process"}`}
                          type="number"
                          min={1}
                          max={10}
                          defaultValue={bp.min_staff}
                          onBlur={(e) => {
                            const val = Math.max(1, Number(e.target.value));
                            if (val !== bp.min_staff) {
                              runMutation(
                                `bp-min-${bp.id}`,
                                "PATCH",
                                {
                                  entity: "brand_process",
                                  id: bp.id,
                                  payload: { min_staff: val },
                                },
                                "Updated minimum staff requirement."
                              );
                            }
                          }}
                          className="w-16 rounded border border-slate-200 bg-white px-2 py-1 text-xs"
                        />
                      </td>
                      <td className="px-4 py-2 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            runMutation(
                              `del-bp-${bp.id}`,
                              "DELETE",
                              { entity: "brand_process", id: bp.id },
                              "Removed brand-process rule."
                            )
                          }
                          className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 3. ASSIGNMENTS */}
      {subTab === "assignments" && (
        <div className="space-y-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await runMutation(
                "add-assign",
                "POST",
                {
                  entity: "assignment",
                  payload: {
                    employee_id: assignEmpId || employees[0]?.id,
                    brand_id: assignBrandId || brands[0]?.id,
                    process_id: assignProcessId || processes[0]?.id,
                  },
                },
                "Added resource assignment."
              );
            }}
            className="flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div>
              <label
                htmlFor="mgmt-assign-emp"
                className="block text-[11px] font-medium text-slate-600"
              >
                Employee
              </label>
              <select
                id="mgmt-assign-emp"
                name="assignEmployeeId"
                value={assignEmpId || employees[0]?.id || ""}
                onChange={(e) => setAssignEmpId(e.target.value)}
                className="mt-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
              >
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.full_name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="mgmt-assign-brand"
                className="block text-[11px] font-medium text-slate-600"
              >
                Brand
              </label>
              <select
                id="mgmt-assign-brand"
                name="assignBrandId"
                value={assignBrandId || brands[0]?.id || ""}
                onChange={(e) => setAssignBrandId(e.target.value)}
                className="mt-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
              >
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="mgmt-assign-process"
                className="block text-[11px] font-medium text-slate-600"
              >
                Process
              </label>
              <select
                id="mgmt-assign-process"
                name="assignProcessId"
                value={assignProcessId || processes[0]?.id || ""}
                onChange={(e) => setAssignProcessId(e.target.value)}
                className="mt-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
              >
                {processes.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Assign Specialist
            </button>
          </form>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-3 text-sm font-semibold text-slate-900">
              Active Resource Allocations ({assignments.length})
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-100 bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-4 py-2.5">Employee</th>
                    <th className="px-4 py-2.5">Brand</th>
                    <th className="px-4 py-2.5">Process</th>
                    <th className="px-4 py-2.5 text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {assignments.map((a) => (
                    <tr key={a.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2 font-medium text-slate-900">
                        {empById.get(a.employee_id)?.full_name || a.employee_id}
                      </td>
                      <td className="px-4 py-2 text-slate-700">
                        {brandById.get(a.brand_id)?.name || a.brand_id}
                      </td>
                      <td className="px-4 py-2 text-slate-700">
                        {procById.get(a.process_id)?.name || a.process_id}
                      </td>
                      <td className="px-4 py-2 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            runMutation(
                              `del-assign-${a.id}`,
                              "DELETE",
                              { entity: "assignment", id: a.id },
                              "Removed resource assignment."
                            )
                          }
                          className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 4. LEAVES & HOLIDAYS */}
      {subTab === "availability" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Planned Leaves & Comp-Offs */}
          <div className="space-y-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await runMutation(
                  "add-leave",
                  "POST",
                  {
                    entity: "leave",
                    payload: {
                      employee_id: leaveEmpId || employees[0]?.id,
                      leave_date: leaveDate,
                      leave_type: leaveType,
                    },
                  },
                  `Added ${leaveType.replace(/_/g, " ")} on ${leaveDate}.`
                );
              }}
              className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <h3 className="text-sm font-semibold text-slate-900">
                Add Leave / Comp-Off
              </h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <select
                  id="mgmt-leave-emp"
                  name="leaveEmployeeId"
                  aria-label="Employee for leave"
                  value={leaveEmpId || employees[0]?.id || ""}
                  onChange={(e) => setLeaveEmpId(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs"
                >
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.full_name}
                    </option>
                  ))}
                </select>
                <input
                  id="mgmt-leave-date"
                  name="leaveDate"
                  aria-label="Leave date"
                  type="date"
                  required
                  value={leaveDate}
                  onChange={(e) => setLeaveDate(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs"
                />
                <select
                  id="mgmt-leave-type"
                  name="leaveType"
                  aria-label="Leave type"
                  value={leaveType}
                  onChange={(e) => setLeaveType(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs"
                >
                  <option value={ENTRY_STATUS.PLANNED_LEAVE}>
                    Planned Leave
                  </option>
                  <option value={ENTRY_STATUS.COMP_OFF}>Comp-Off</option>
                  <option value={ENTRY_STATUS.SICK_LEAVE}>Sick Leave</option>
                  <option value={ENTRY_STATUS.UNAVAILABLE}>Unavailable</option>
                </select>
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <Plus className="h-3.5 w-3.5" />
                Save Leave
              </button>
            </form>

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 px-5 py-3 text-sm font-semibold text-slate-900">
                Configured Leaves &amp; Comp-Offs ({leaves.length})
              </div>
              <div className="divide-y divide-slate-100">
                {leaves.map((l) => (
                  <div
                    key={l.id}
                    className="flex items-center justify-between px-5 py-2.5 text-xs"
                  >
                    <div>
                      <span className="font-medium text-slate-900">
                        {empById.get(l.employee_id)?.full_name || l.employee_id}
                      </span>
                      <span className="ml-2 text-slate-500">
                        {l.leave_date} · {l.leave_type.replace(/_/g, " ")}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        runMutation(
                          `del-leave-${l.id}`,
                          "DELETE",
                          { entity: "leave", id: l.id },
                          "Removed leave entry."
                        )
                      }
                      className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Public Holidays */}
          <div className="space-y-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!holidayName.trim()) return;
                const ok = await runMutation(
                  "add-hol",
                  "POST",
                  {
                    entity: "public_holiday",
                    payload: {
                      holiday_date: holidayDate,
                      name: holidayName.trim(),
                    },
                  },
                  `Added public holiday "${holidayName.trim()}".`
                );
                if (ok) setHolidayName("");
              }}
              className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <h3 className="text-sm font-semibold text-slate-900">
                Add Public Holiday
              </h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  id="mgmt-holiday-date"
                  name="holidayDate"
                  aria-label="Public holiday date"
                  type="date"
                  required
                  value={holidayDate}
                  onChange={(e) => setHolidayDate(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs"
                />
                <input
                  id="mgmt-holiday-name"
                  name="holidayName"
                  aria-label="Public holiday name"
                  type="text"
                  required
                  value={holidayName}
                  onChange={(e) => setHolidayName(e.target.value)}
                  placeholder="Holiday name"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Public Holiday
              </button>
            </form>

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 px-5 py-3 text-sm font-semibold text-slate-900">
                Public Holidays ({publicHolidays.length})
              </div>
              <div className="divide-y divide-slate-100">
                {publicHolidays.map((h) => (
                  <div
                    key={h.id}
                    className="flex items-center justify-between px-5 py-2.5 text-xs"
                  >
                    <div>
                      <span className="font-medium text-slate-900">
                        {h.name}
                      </span>
                      <span className="ml-2 text-slate-500">
                        {h.holiday_date}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        runMutation(
                          `del-hol-${h.id}`,
                          "DELETE",
                          { entity: "public_holiday", id: h.id },
                          `Removed holiday "${h.name}".`
                        )
                      }
                      className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
