"use client";

import { useMemo, useState } from "react";
import {
  AlertOctagon,
  ArrowRight,
  CheckCircle2,
  GitBranch,
  Loader2,
  Settings2,
  Zap,
} from "lucide-react";
import { ENTRY_STATUS, evaluateRosterChange } from "@/lib/rosterEngine";
import { RULE_LABELS } from "@/lib/rosterUtils";

export default function ChangeHandlerPanel({
  rosterDetail,
  dataset,
  onRosterUpdated,
  onViewRoster,
  onViewConflicts,
}) {
  const employees = useMemo(
    () => (dataset?.employees || []).filter((e) => e.is_active !== false),
    [dataset]
  );
  const dates = rosterDetail?.dates || [];

  const [selectedEmpId, setSelectedEmpId] = useState(
    () =>
      employees.find((e) => e.email === "diya.nair@opsflow.io")?.id ||
      employees[0]?.id ||
      ""
  );
  const [selectedDate, setSelectedDate] = useState(() => dates[10] || dates[0] || "");
  const [leaveType, setLeaveType] = useState(ENTRY_STATUS.UNAVAILABLE);

  // Rule change controls
  const brandProcesses = useMemo(
    () => dataset?.brandProcesses || [],
    [dataset]
  );
  const brandById = useMemo(
    () => new Map((dataset?.brands || []).map((b) => [b.id, b])),
    [dataset]
  );
  const processById = useMemo(
    () => new Map((dataset?.processes || []).map((p) => [p.id, p])),
    [dataset]
  );

  const [selectedBpId, setSelectedBpId] = useState(
    () => brandProcesses[0]?.id || ""
  );
  const activeBp =
    brandProcesses.find((bp) => bp.id === selectedBpId) || brandProcesses[0];
  const [ruleOverride, setRuleOverride] = useState("");
  const [minStaffOverride, setMinStaffOverride] = useState("");

  const [applyingLeave, setApplyingLeave] = useState(false);
  const [applyingRule, setApplyingRule] = useState(false);
  const [message, setMessage] = useState(null);

  const activeEmpId = employees.some((e) => e.id === selectedEmpId)
    ? selectedEmpId
    : employees[0]?.id || "";
  const activeDate = dates.includes(selectedDate)
    ? selectedDate
    : dates[0] || "";

  // Live local simulation of selected employee unavailability without mutating DB
  const liveImpact = useMemo(() => {
    if (!rosterDetail?.roster || !activeEmpId || !activeDate) return null;
    return evaluateRosterChange(
      {
        year: rosterDetail.roster.year,
        month: rosterDetail.roster.month,
        ...dataset,
        entries: rosterDetail.entries,
      },
      {
        employeeId: activeEmpId,
        workDate: activeDate,
        newStatus: leaveType,
      }
    );
  }, [rosterDetail, dataset, activeEmpId, activeDate, leaveType]);

  const applyDemoPreset = (email, dayIndex) => {
    const emp = employees.find((e) => e.email === email);
    if (emp) setSelectedEmpId(emp.id);
    if (dates[dayIndex]) setSelectedDate(dates[dayIndex]);
    setLeaveType(ENTRY_STATUS.UNAVAILABLE);
    setMessage(null);
  };

  const handleApplyLeaveChange = async () => {
    if (!rosterDetail?.roster) return;
    setApplyingLeave(true);
    setMessage(null);
    try {
      const res = await fetch(
        `/api/rosters/${rosterDetail.roster.id}/simulate-change`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            changeType: "add_leave",
            employeeId: activeEmpId,
            leaveDate: activeDate,
            leaveType,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to apply change");
      onRosterUpdated(data);
      const empName =
        employees.find((e) => e.id === activeEmpId)?.full_name || "Employee";
      setMessage({
        type: "success",
        text: `Applied ${leaveType.replace(/_/g, " ")} for ${empName} on ${activeDate} and re-validated roster without rebuilding unrelated days.`,
      });
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to apply change",
      });
    } finally {
      setApplyingLeave(false);
    }
  };

  const handleApplyRuleChange = async () => {
    if (!rosterDetail?.roster || !activeBp) return;
    setApplyingRule(true);
    setMessage(null);
    try {
      const res = await fetch(
        `/api/rosters/${rosterDetail.roster.id}/simulate-change`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            changeType: "update_rule",
            brandProcessId: activeBp.id,
            working_rule: ruleOverride || activeBp.working_rule,
            min_staff:
              minStaffOverride !== ""
                ? Number(minStaffOverride)
                : activeBp.min_staff,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update rule");
      onRosterUpdated(data);
      setMessage({
        type: "success",
        text: `Updated rule for ${brandById.get(activeBp.brand_id)?.name || "Brand"} — ${processById.get(activeBp.process_id)?.name || "Process"} and re-validated all ${rosterDetail.dates.length} days.`,
      });
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to update rule",
      });
    } finally {
      setApplyingRule(false);
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <GitBranch className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Post-Generation Change Handler &amp; Impact Simulator
            </h3>
            <p className="text-xs text-slate-500">
              Test or commit mid-month leave/availability changes and brand rule updates without rebuilding the entire roster.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => applyDemoPreset("diya.nair@opsflow.io", 10)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-800 hover:bg-indigo-100"
          >
            <Zap className="h-3.5 w-3.5" />
            Demo: Single-Resource Gap (Diya Nair · {dates[10] || "Day 11"})
          </button>
          <button
            type="button"
            onClick={() => applyDemoPreset("kabir.sharma@opsflow.io", 15)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            <Zap className="h-3.5 w-3.5" />
            Demo: 1-of-3 Multi-Resource (Kabir · {dates[15] || "Day 16"})
          </button>
        </div>
      </div>

      {message && (
        <div
          className={`mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs font-medium ${
            message.type === "error"
              ? "border-rose-200 bg-rose-50 text-rose-800"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          <span>{message.text}</span>
          {message.type === "success" && (onViewRoster || onViewConflicts) && (
            <div className="flex items-center gap-2">
              {onViewRoster && (
                <button
                  type="button"
                  onClick={onViewRoster}
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100"
                >
                  View in Roster
                  <ArrowRight className="h-3 w-3" />
                </button>
              )}
              {onViewConflicts && (
                <button
                  type="button"
                  onClick={onViewConflicts}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-800"
                >
                  Review Conflicts
                  <ArrowRight className="h-3 w-3" />
                </button>
              )}
            </div>
          )}
        </div>
      )}

      <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Left: Employee Leave / Unavailability Change */}
        <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-600">
            1. Employee Availability / Leave Change
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label
                htmlFor="change-employee-select"
                className="block text-[11px] font-medium text-slate-600"
              >
                Employee
              </label>
              <select
                id="change-employee-select"
                name="changeEmployeeId"
                value={activeEmpId}
                onChange={(e) => setSelectedEmpId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900"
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
                htmlFor="change-date-select"
                className="block text-[11px] font-medium text-slate-600"
              >
                Date
              </label>
              <select
                id="change-date-select"
                name="changeDate"
                value={activeDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900"
              >
                {dates.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="change-leave-type"
                className="block text-[11px] font-medium text-slate-600"
              >
                Leave / Status
              </label>
              <select
                id="change-leave-type"
                name="changeLeaveType"
                value={leaveType}
                onChange={(e) => setLeaveType(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900"
              >
                <option value={ENTRY_STATUS.UNAVAILABLE}>Unavailable</option>
                <option value={ENTRY_STATUS.PLANNED_LEAVE}>Planned Leave</option>
                <option value={ENTRY_STATUS.COMP_OFF}>Comp-Off</option>
                <option value={ENTRY_STATUS.SICK_LEAVE}>Sick Leave</option>
              </select>
            </div>
          </div>

          {liveImpact && (
            <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-slate-800">
                  Simulated Impact ({liveImpact.affectedBrandIds.length} brand
                  {liveImpact.affectedBrandIds.length === 1 ? "" : "s"} linked)
                </span>
                <span className="text-slate-600">
                  Critical: {liveImpact.beforeSummary.criticalConflicts} →{" "}
                  <strong>{liveImpact.afterSummary.criticalConflicts}</strong>
                </span>
              </div>

              {liveImpact.newlyIntroducedConflicts.filter(
                (c) => c.severity === "critical"
              ).length === 0 ? (
                <div className="flex items-center gap-1.5 text-emerald-700">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  Remaining teammates maintain full required coverage on{" "}
                  {activeDate}.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {liveImpact.newlyIntroducedConflicts
                    .filter((c) => c.severity === "critical")
                    .map((c, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-rose-200 bg-rose-50 p-2 text-rose-900"
                      >
                        <div className="flex items-start gap-1.5 font-medium">
                          <AlertOctagon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span>{c.message}</span>
                        </div>
                        {c.suggested_backups?.length > 0 && (
                          <div className="mt-1 pl-5 text-[11px] text-rose-800">
                            Recommended backup:{" "}
                            {c.suggested_backups
                              .map((b) => b.full_name)
                              .join(", ")}
                          </div>
                        )}
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={handleApplyLeaveChange}
            disabled={applyingLeave}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
          >
            {applyingLeave && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Commit Leave &amp; Re-Validate Roster
          </button>
        </div>

        {/* Right: Brand Requirement / Working Rule Change */}
        <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-600">
            <Settings2 className="h-3.5 w-3.5" />
            2. Brand Operating Rule / Min Staffing Change
          </div>

          <div className="space-y-3">
            <div>
              <label
                htmlFor="change-brand-process"
                className="block text-[11px] font-medium text-slate-600"
              >
                Brand &amp; Process
              </label>
              <select
                id="change-brand-process"
                name="changeBrandProcessId"
                value={activeBp?.id || ""}
                onChange={(e) => {
                  const bp = brandProcesses.find((x) => x.id === e.target.value);
                  setSelectedBpId(e.target.value);
                  setRuleOverride(bp?.working_rule || "");
                  setMinStaffOverride(
                    bp?.min_staff != null ? String(bp.min_staff) : ""
                  );
                }}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900"
              >
                {brandProcesses.map((bp) => (
                  <option key={bp.id} value={bp.id}>
                    {brandById.get(bp.brand_id)?.name || bp.brand_id} —{" "}
                    {processById.get(bp.process_id)?.name || bp.process_id} (Min{" "}
                    {bp.min_staff})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="change-working-rule"
                  className="block text-[11px] font-medium text-slate-600"
                >
                  Working Rule
                </label>
                <select
                  id="change-working-rule"
                  name="changeWorkingRule"
                  value={ruleOverride || activeBp?.working_rule || ""}
                  onChange={(e) => setRuleOverride(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900"
                >
                  {Object.entries(RULE_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="change-min-staff"
                  className="block text-[11px] font-medium text-slate-600"
                >
                  Minimum Daily Staff
                </label>
                <input
                  id="change-min-staff"
                  name="changeMinStaff"
                  type="number"
                  min={1}
                  max={10}
                  value={
                    minStaffOverride !== ""
                      ? minStaffOverride
                      : String(activeBp?.min_staff ?? 1)
                  }
                  onChange={(e) => setMinStaffOverride(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900"
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleApplyRuleChange}
            disabled={applyingRule || !activeBp}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
          >
            {applyingRule && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Update Rule &amp; Re-Validate Roster
          </button>
        </div>
      </div>
    </section>
  );
}
