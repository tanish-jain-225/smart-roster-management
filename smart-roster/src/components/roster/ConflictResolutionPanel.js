"use client";

import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  Sparkles,
  UserPlus,
} from "lucide-react";

export default function ConflictResolutionPanel({
  rosterId,
  conflicts = [],
  onRosterUpdated,
  onNextStep,
}) {
  const criticalConflicts = conflicts.filter((c) => c.severity === "critical");
  const warningConflicts = conflicts.filter((c) => c.severity === "warning");

  const [assigningKey, setAssigningKey] = useState(null);
  const [explainingKey, setExplainingKey] = useState(null);
  const [explanations, setExplanations] = useState({});
  const [actionError, setActionError] = useState(null);
  const [actionSuccess, setActionSuccess] = useState(null);

  const handleAssignBackup = async (conflict, backup) => {
    const key = `${conflict.conflict_date}-${conflict.brand_id}-${conflict.process_id}-${backup.employee_id}`;
    setAssigningKey(key);
    setActionError(null);
    setActionSuccess(null);

    try {
      const res = await fetch(`/api/rosters/${rosterId}/simulate-change`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          changeType: "assign_backup",
          employeeId: backup.employee_id,
          brandId: conflict.brand_id,
          processId: conflict.process_id,
          workDate: conflict.conflict_date,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to assign backup");
      onRosterUpdated(data);
      setActionSuccess(
        `Assigned ${backup.full_name} for ${conflict.conflict_date}. Remaining critical conflicts: ${data.summary?.criticalConflicts ?? 0}.`
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Backup assignment failed"
      );
    } finally {
      setAssigningKey(null);
    }
  };

  const getConflictKey = (c) =>
    `${c.conflict_date}-${c.brand_id || ""}-${c.process_id || ""}-${c.conflict_type}`;

  const handleExplainConflict = async (conflict) => {
    const key = getConflictKey(conflict);
    setExplainingKey(key);
    setActionError(null);
    try {
      const res = await fetch("/api/conflicts/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conflict }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gemini explanation failed");
      setExplanations((prev) => ({ ...prev, [key]: data.explanation }));
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Could not fetch explanation"
      );
    } finally {
      setExplainingKey(null);
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Conflict Detection &amp; Resolution Center
          </h3>
          <p className="text-xs text-slate-500">
            {criticalConflicts.length} critical coverage/leave issue(s) and{" "}
            {warningConflicts.length} preference/streak warning(s).
          </p>
        </div>
        {onNextStep && (
          <button
            type="button"
            onClick={onNextStep}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
          >
            Next: 4. Handle Changes
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {actionError && (
        <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
          {actionError}
        </div>
      )}

      {actionSuccess && (
        <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
          {actionSuccess}
        </div>
      )}

      {criticalConflicts.length === 0 ? (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          All client coverage requirements are satisfied for this month — you
          can now click <strong>Publish Roster</strong> above or proceed to{" "}
          <strong>4. Handle Changes</strong>.
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {criticalConflicts.map((c) => {
            const explainKey = getConflictKey(c);
            const explanation = explanations[explainKey];
            const isExplaining = explainingKey === explainKey;

            return (
              <div
                key={explainKey}
                className="rounded-xl border border-rose-200 bg-rose-50/70 p-4 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold text-rose-950">
                      {c.message}
                    </div>
                    <div className="mt-1 font-mono text-[10px] uppercase text-rose-700">
                      {c.conflict_type.replace(/_/g, " ")} · {c.conflict_date}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleExplainConflict(c)}
                    disabled={isExplaining}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-indigo-700 transition hover:bg-indigo-50 disabled:opacity-60"
                  >
                    {isExplaining ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    )}
                    {isExplaining ? "Analyzing..." : "Ask Gemini AI"}
                  </button>
                </div>

                {c.suggested_backups?.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-medium text-rose-900">
                      One-click assign backup:
                    </span>
                    {c.suggested_backups.map((b) => {
                      const assignKey = `${c.conflict_date}-${c.brand_id}-${c.process_id}-${b.employee_id}`;
                      const busy = assigningKey === assignKey;
                      return (
                        <button
                          key={b.employee_id}
                          type="button"
                          onClick={() => handleAssignBackup(c, b)}
                          disabled={busy}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-800 transition hover:border-indigo-300 hover:bg-indigo-50 disabled:opacity-50"
                        >
                          {busy ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <UserPlus className="h-3 w-3 text-indigo-600" />
                          )}
                          {b.full_name} ({b.same_pod ? "Same Pod" : "Cross-Pod"} ·{" "}
                          {b.assigned_brand_count} brands)
                        </button>
                      );
                    })}
                  </div>
                )}

                {explanation && (
                  <div className="mt-3 whitespace-pre-line rounded-lg border border-indigo-200 bg-white p-3 text-xs leading-relaxed text-slate-700">
                    <div className="mb-1 flex items-center gap-1 font-semibold text-indigo-700">
                      <Sparkles className="h-3.5 w-3.5" />
                      Gemini Ops Recommendation
                    </div>
                    {explanation}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {warningConflicts.length > 0 && (
        <details className="mt-4">
          <summary className="cursor-pointer text-xs font-semibold text-amber-800">
            View {warningConflicts.length} preference / consecutive working day
            warnings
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
  );
}
