"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Download,
  Loader2,
  Play,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import SetupStatusPanel from "@/components/SetupStatusPanel";
import RosterMatrixTable from "@/components/roster/RosterMatrixTable";
import PodRosterView from "@/components/roster/PodRosterView";
import BrandRosterView from "@/components/roster/BrandRosterView";
import ProcessRosterView from "@/components/roster/ProcessRosterView";
import EmployeeRosterView from "@/components/roster/EmployeeRosterView";
import {
  MONTH_NAMES,
  exportRosterToCsv,
  formatMonthLabel,
} from "@/lib/rosterUtils";

const STAKEHOLDER_VIEWS = [
  { id: "company", label: "Company-Wide" },
  { id: "pod", label: "Pod-Wise" },
  { id: "brand", label: "Brand-Wise" },
  { id: "process", label: "Process-Wise" },
  { id: "employee", label: "Employee-Wise" },
];

export default function RosterWorkspace() {
  const [topTab, setTopTab] = useState("planner");
  const [stakeholderView, setStakeholderView] = useState("company");
  const [selectedYear, setSelectedYear] = useState(2026);
  const [selectedMonth, setSelectedMonth] = useState(12);
  const [respectWeeklyOffsAsHard, setRespectWeeklyOffsAsHard] = useState(false);

  const [dataset, setDataset] = useState(null);
  const [rosterDetail, setRosterDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [banner, setBanner] = useState(null);

  const loadRosterById = useCallback(async (id) => {
    const res = await fetch(`/api/rosters/${id}`, { cache: "no-store" });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || "Failed to load roster");
    }
    return await res.json();
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const wsRes = await fetch("/api/workspace", { cache: "no-store" });
        if (!wsRes.ok) {
          const err = await wsRes.json().catch(() => ({}));
          throw new Error(err.error || "Failed to load workspace");
        }
        const ws = await wsRes.json();
        if (!active) return;
        setDataset(ws);

        const targetId = ws.rosters?.[0]?.id || null;
        if (targetId) {
          const detail = await loadRosterById(targetId);
          if (!active) return;
          setRosterDetail(detail);
          setSelectedYear(detail.roster.year);
          setSelectedMonth(detail.roster.month);
        } else {
          setRosterDetail(null);
        }
      } catch (err) {
        if (active) {
          setBanner({
            type: "error",
            text: err instanceof Error ? err.message : "Failed to initialize",
          });
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [loadRosterById]);

  const handleGenerate = async () => {
    setGenerating(true);
    setBanner(null);
    try {
      const res = await fetch("/api/rosters/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          year: Number(selectedYear),
          month: Number(selectedMonth),
          respectWeeklyOffsAsHard,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Generation failed");

      setRosterDetail(data);
      setDataset(data.dataset);
      setBanner({
        type: data.summary.criticalConflicts === 0 ? "success" : "warning",
        text: `Generated ${formatMonthLabel(data.roster.year, data.roster.month)} roster: ${data.summary.coveredSlots}/${data.summary.totalOperatingSlots} slots covered, ${data.summary.criticalConflicts} critical conflict(s).`,
      });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : "Generation failed",
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleTogglePublish = async () => {
    if (!rosterDetail?.roster) return;
    const nextStatus =
      rosterDetail.roster.status === "published" ? "draft" : "published";
    setPublishing(true);
    setBanner(null);

    try {
      const res = await fetch(`/api/rosters/${rosterDetail.roster.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not update publish status");
      }
      setRosterDetail(data);
      setBanner({
        type: "success",
        text: `Roster marked as ${nextStatus.toUpperCase()}.`,
      });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : "Publish update failed",
      });
    } finally {
      setPublishing(false);
    }
  };

  const handleSelectSavedRoster = async (id) => {
    if (!id) return;
    setLoading(true);
    setBanner(null);
    try {
      const detail = await loadRosterById(id);
      setRosterDetail(detail);
      setSelectedYear(detail.roster.year);
      setSelectedMonth(detail.roster.month);
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : "Could not load roster",
      });
    } finally {
      setLoading(false);
    }
  };

  const summary = rosterDetail?.summary;
  const activeDataset = rosterDetail?.dataset || dataset;

  const coveragePct = useMemo(() => {
    if (!summary?.totalOperatingSlots) return "0.0";
    return (
      (summary.coveredSlots / summary.totalOperatingSlots) *
      100
    ).toFixed(1);
  }, [summary]);

  const criticalConflicts = useMemo(
    () =>
      (rosterDetail?.conflicts || []).filter((c) => c.severity === "critical"),
    [rosterDetail]
  );

  const warningConflicts = useMemo(
    () =>
      (rosterDetail?.conflicts || []).filter((c) => c.severity === "warning"),
    [rosterDetail]
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex h-2.5 w-2.5 rounded-full bg-indigo-600" />
              <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                Smart Roster Management
              </span>
            </div>
            <h1 className="mt-0.5 text-xl font-bold text-slate-900">
              Operations &amp; Coverage Control Center
            </h1>
          </div>

          <nav className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTopTab("planner")}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                topTab === "planner"
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              Roster Views
            </button>
            <button
              type="button"
              onClick={() => setTopTab("diagnostics")}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                topTab === "diagnostics"
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              System Diagnostics
            </button>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] space-y-6 px-6 py-6">
        {topTab === "diagnostics" ? (
          <SetupStatusPanel />
        ) : (
          <>
            {/* Generation & Roster Controls */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="flex flex-wrap items-end gap-3">
                  <div>
                    <label
                      htmlFor="month-select"
                      className="block text-xs font-medium text-slate-500"
                    >
                      Month
                    </label>
                    <select
                      id="month-select"
                      value={selectedMonth}
                      onChange={(e) => setSelectedMonth(Number(e.target.value))}
                      className="mt-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-400"
                    >
                      {MONTH_NAMES.map((name, idx) => (
                        <option key={name} value={idx + 1}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="year-select"
                      className="block text-xs font-medium text-slate-500"
                    >
                      Year
                    </label>
                    <select
                      id="year-select"
                      value={selectedYear}
                      onChange={(e) => setSelectedYear(Number(e.target.value))}
                      className="mt-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-400"
                    >
                      {[2026, 2027, 2028].map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                  </div>

                  {activeDataset?.rosters?.length > 0 && (
                    <div>
                      <label
                        htmlFor="saved-roster-select"
                        className="block text-xs font-medium text-slate-500"
                      >
                        Saved Rosters
                      </label>
                      <select
                        id="saved-roster-select"
                        value={rosterDetail?.roster?.id || ""}
                        onChange={(e) =>
                          handleSelectSavedRoster(e.target.value)
                        }
                        className="mt-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-400"
                      >
                        {activeDataset.rosters.map((r) => (
                          <option key={r.id} value={r.id}>
                            {formatMonthLabel(r.year, r.month)} ({r.status})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <label className="mb-1 flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
                    <input
                      type="checkbox"
                      checked={respectWeeklyOffsAsHard}
                      onChange={(e) =>
                        setRespectWeeklyOffsAsHard(e.target.checked)
                      }
                      className="h-3.5 w-3.5 accent-indigo-600"
                    />
                    Treat weekly off as hard constraint
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleGenerate}
                    disabled={generating}
                    className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
                  >
                    {generating ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Play className="h-4 w-4" />
                    )}
                    {generating ? "Generating..." : "Generate Monthly Roster"}
                  </button>

                  {rosterDetail?.roster && (
                    <>
                      <button
                        type="button"
                        onClick={handleTogglePublish}
                        disabled={publishing}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
                          rosterDetail.roster.status === "published"
                            ? "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <ShieldCheck className="h-4 w-4" />
                        {rosterDetail.roster.status === "published"
                          ? "Published (Revert to Draft)"
                          : "Publish Roster"}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          exportRosterToCsv({
                            roster: rosterDetail.roster,
                            dataset: activeDataset,
                            dates: rosterDetail.dates,
                            entries: rosterDetail.entries,
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                      >
                        <Download className="h-4 w-4" />
                        Export CSV
                      </button>
                    </>
                  )}
                </div>
              </div>

              {banner && (
                <div
                  className={`mt-4 rounded-xl border px-4 py-3 text-xs font-medium ${
                    banner.type === "error"
                      ? "border-rose-200 bg-rose-50 text-rose-800"
                      : banner.type === "warning"
                        ? "border-amber-200 bg-amber-50 text-amber-900"
                        : "border-emerald-200 bg-emerald-50 text-emerald-800"
                  }`}
                >
                  {banner.text}
                </div>
              )}
            </section>

            {loading ? (
              <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white p-12 text-sm text-slate-500">
                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                Loading roster workspace...
              </div>
            ) : !rosterDetail ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
                <Calendar className="mx-auto h-8 w-8 text-indigo-500" />
                <h2 className="mt-3 text-base font-semibold text-slate-900">
                  No Roster Generated Yet
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Select a month and click{" "}
                  <strong>Generate Monthly Roster</strong> to compute employee
                  schedules and brand coverage validation.
                </p>
              </div>
            ) : (
              <>
                {/* Summary KPI Strip */}
                <section className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="text-xs font-medium text-slate-500">
                      Active Roster
                    </div>
                    <div className="mt-1 text-lg font-bold text-slate-900">
                      {formatMonthLabel(
                        rosterDetail.roster.year,
                        rosterDetail.roster.month
                      )}
                    </div>
                    <div className="text-[11px] uppercase tracking-wide text-indigo-600">
                      {rosterDetail.roster.status}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="text-xs font-medium text-slate-500">
                      Team &amp; Brands
                    </div>
                    <div className="mt-1 text-lg font-bold text-slate-900">
                      {summary.totalEmployees} staff
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {activeDataset.brands.length} brands ·{" "}
                      {activeDataset.pods.length} pods
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="text-xs font-medium text-slate-500">
                      Slot Coverage
                    </div>
                    <div className="mt-1 text-lg font-bold text-emerald-700">
                      {coveragePct}%
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {summary.coveredSlots} / {summary.totalOperatingSlots}{" "}
                      operating slots
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                      Critical Conflicts
                      <AlertOctagon className="h-4 w-4 text-rose-500" />
                    </div>
                    <div
                      className={`mt-1 text-lg font-bold ${
                        summary.criticalConflicts > 0
                          ? "text-rose-700"
                          : "text-emerald-700"
                      }`}
                    >
                      {summary.criticalConflicts}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {summary.isPublishReady
                        ? "Ready to publish"
                        : "Blocks publish"}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                      Preference Warnings
                      <AlertTriangle className="h-4 w-4 text-amber-500" />
                    </div>
                    <div className="mt-1 text-lg font-bold text-amber-700">
                      {summary.warningConflicts}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Weekly-off overrides &amp; 7d streaks
                    </div>
                  </div>
                </section>

                {/* 5 Stakeholder View Switcher */}
                <section className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
                  {STAKEHOLDER_VIEWS.map((view) => (
                    <button
                      key={view.id}
                      type="button"
                      onClick={() => setStakeholderView(view.id)}
                      className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                        stakeholderView === view.id
                          ? "bg-slate-900 text-white shadow-xs"
                          : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {view.label}
                    </button>
                  ))}
                </section>

                {/* Active Stakeholder View */}
                {stakeholderView === "company" && (
                  <RosterMatrixTable
                    title="Company-Wide Monthly Roster"
                    subtitle={`Complete schedule across all ${activeDataset.pods.length} operational pods and ${summary.totalEmployees} active employees`}
                    employees={activeDataset.employees}
                    pods={activeDataset.pods}
                    dates={rosterDetail.dates}
                    entries={rosterDetail.entries}
                    publicHolidays={activeDataset.publicHolidays}
                    assignments={activeDataset.assignments}
                    brands={activeDataset.brands}
                  />
                )}

                {stakeholderView === "pod" && (
                  <PodRosterView
                    dataset={activeDataset}
                    dates={rosterDetail.dates}
                    entries={rosterDetail.entries}
                  />
                )}

                {stakeholderView === "brand" && (
                  <BrandRosterView
                    dataset={activeDataset}
                    dates={rosterDetail.dates}
                    dailyCoverage={rosterDetail.dailyCoverage}
                  />
                )}

                {stakeholderView === "process" && (
                  <ProcessRosterView
                    dataset={activeDataset}
                    dates={rosterDetail.dates}
                    dailyCoverage={rosterDetail.dailyCoverage}
                  />
                )}

                {stakeholderView === "employee" && (
                  <EmployeeRosterView
                    dataset={activeDataset}
                    dates={rosterDetail.dates}
                    entries={rosterDetail.entries}
                  />
                )}

                {/* Detected Conflicts & Warnings Preview */}
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">
                        Conflict &amp; Validation Summary
                      </h3>
                      <p className="text-xs text-slate-500">
                        {criticalConflicts.length} critical gap(s) and{" "}
                        {warningConflicts.length} preference/streak warning(s)
                        detected.
                      </p>
                    </div>
                  </div>

                  {criticalConflicts.length === 0 ? (
                    <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
                      <CheckCircle2 className="h-4 w-4" />
                      All client coverage requirements are satisfied for this
                      month.
                    </div>
                  ) : (
                    <div className="mt-4 space-y-2.5">
                      {criticalConflicts.map((c, idx) => (
                        <div
                          key={`${c.conflict_date}-${c.brand_id}-${c.process_id}-${idx}`}
                          className="rounded-xl border border-rose-200 bg-rose-50/70 p-3.5 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-semibold text-rose-900">
                              {c.message}
                            </span>
                            <span className="rounded bg-rose-200/70 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-rose-900">
                              {c.conflict_type.replace(/_/g, " ")}
                            </span>
                          </div>
                          {c.suggested_backups?.length > 0 && (
                            <div className="mt-1.5 text-[11px] text-rose-800">
                              Suggested pod backups:{" "}
                              {c.suggested_backups
                                .map(
                                  (b) =>
                                    `${b.full_name} (${b.same_pod ? "Same Pod" : "Cross-Pod"}, ${b.assigned_brand_count} brands)`
                                )
                                .join(" · ")}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {warningConflicts.length > 0 && (
                    <details className="mt-4">
                      <summary className="cursor-pointer text-xs font-semibold text-amber-800">
                        View {warningConflicts.length} preference / consecutive
                        working day warnings
                      </summary>
                      <div className="mt-2 max-h-60 space-y-1.5 overflow-y-auto">
                        {warningConflicts.slice(0, 50).map((w, idx) => (
                          <div
                            key={`${w.conflict_date}-${w.employee_id}-${idx}`}
                            className="rounded-lg border border-amber-200 bg-amber-50/60 px-3 py-2 text-xs text-amber-900"
                          >
                            {w.message}
                          </div>
                        ))}
                      </div>
                    </details>
                  )}
                </section>
              </>
            )}
          </>
        )}
      </main>
    </div>
  );
}
