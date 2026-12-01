"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertOctagon, AlertTriangle, CheckCircle2, Loader2, X } from "lucide-react";
import { DAY_NAMES, ENTRY_STATUS } from "@/lib/rosterEngine";
import { STATUS_META } from "@/lib/rosterUtils";

const EDITABLE_STATUSES = [
  ENTRY_STATUS.WORKING,
  ENTRY_STATUS.WEEKLY_OFF,
  ENTRY_STATUS.PUBLIC_HOLIDAY,
  ENTRY_STATUS.PLANNED_LEAVE,
  ENTRY_STATUS.COMP_OFF,
  ENTRY_STATUS.SICK_LEAVE,
  ENTRY_STATUS.UNAVAILABLE,
];

export default function EntryEditModal({
  rosterId,
  target,
  dataset,
  onClose,
  onSaved,
}) {
  const currentStatus = target?.entry?.status || ENTRY_STATUS.WORKING;
  const [nextStatus, setNextStatus] = useState(currentStatus);
  const [preview, setPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const brandById = useMemo(
    () => new Map((dataset?.brands || []).map((b) => [b.id, b])),
    [dataset]
  );
  const processById = useMemo(
    () => new Map((dataset?.processes || []).map((p) => [p.id, p])),
    [dataset]
  );

  const empAssignments = useMemo(() => {
    if (!target?.employee) return [];
    return (dataset?.assignments || [])
      .filter((a) => a.employee_id === target.employee.id)
      .map((a) => ({
        brand: brandById.get(a.brand_id)?.name || a.brand_id,
        process: processById.get(a.process_id)?.name || a.process_id,
      }));
  }, [target, dataset, brandById, processById]);

  useEffect(() => {
    if (!target || nextStatus === currentStatus) {
      return;
    }

    let active = true;
    (async () => {
      setPreviewLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/rosters/${rosterId}/entries`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            employeeId: target.employee.id,
            workDate: target.workDate,
            status: nextStatus,
            dryRun: true,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Preview failed");
        if (active) setPreview(data.impact);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Preview failed");
        }
      } finally {
        if (active) setPreviewLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [rosterId, target, nextStatus, currentStatus]);

  const visiblePreview = nextStatus === currentStatus ? null : preview;

  if (!target) return null;

  const handleApply = async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/rosters/${rosterId}/entries`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employeeId: target.employee.id,
          workDate: target.workDate,
          status: nextStatus,
          dryRun: false,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      onSaved(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Edit Schedule Override
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              {target.employee.full_name} · {target.workDate} · Pref. Off:{" "}
              {DAY_NAMES[target.employee.weekly_off_day] || "Sun"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
            <div className="font-medium text-slate-700">
              Assigned Client Processes ({empAssignments.length}):
            </div>
            <div className="mt-1 text-slate-600">
              {empAssignments.length > 0
                ? empAssignments
                    .map((a) => `${a.brand} (${a.process})`)
                    .join(" · ")
                : "No brand assignments"}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Select New Day Status
            </label>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {EDITABLE_STATUSES.map((st) => {
                const meta = STATUS_META[st] || STATUS_META.working;
                const active = nextStatus === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setNextStatus(st)}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                      active
                        ? "border-indigo-600 bg-indigo-50 text-indigo-900 ring-1 ring-indigo-600"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <span
                      className={`inline-flex h-5 w-6 items-center justify-center rounded border font-mono text-[10px] font-semibold ${meta.cellClass}`}
                    >
                      {meta.short}
                    </span>
                    <span className="truncate">{meta.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {previewLoading && (
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
              <Loader2 className="h-4 w-4 animate-spin" />
              Validating coverage impact across all assigned brands...
            </div>
          )}

          {visiblePreview && !previewLoading && (
            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
              <div className="flex items-center justify-between font-semibold text-slate-800">
                <span>Live Validation Preview</span>
                <span>
                  Coverage: {visiblePreview.beforeSummary.coveredSlots} →{" "}
                  {visiblePreview.afterSummary.coveredSlots} /{" "}
                  {visiblePreview.afterSummary.totalOperatingSlots}
                </span>
              </div>

              {visiblePreview.newlyIntroducedConflicts.length === 0 ? (
                <div className="flex items-center gap-1.5 text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  No new conflicts introduced by this change.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {visiblePreview.newlyIntroducedConflicts.map((c, i) => (
                    <div
                      key={i}
                      className={`flex items-start gap-2 rounded-lg border px-2.5 py-2 ${
                        c.severity === "critical"
                          ? "border-rose-200 bg-rose-50 text-rose-900"
                          : "border-amber-200 bg-amber-50 text-amber-900"
                      }`}
                    >
                      {c.severity === "critical" ? (
                        <AlertOctagon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      ) : (
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      )}
                      <span>{c.message}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {error}
            </div>
          )}
        </div>

        <div className="mt-6 flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleApply}
            disabled={saving || nextStatus === currentStatus}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
          >
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {saving ? "Saving..." : "Apply Override"}
          </button>
        </div>
      </div>
    </div>
  );
}
