"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  RefreshCw,
  ShieldAlert,
  XCircle,
} from "lucide-react";

const STATUS_BADGE = {
  ready: {
    label: "Ready",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
    Icon: CheckCircle2,
  },
  permission_denied: {
    label: "Permission Denied",
    className: "bg-amber-50 text-amber-800 border-amber-200",
    Icon: ShieldAlert,
  },
  missing_table: {
    label: "Missing Table",
    className: "bg-rose-50 text-rose-700 border-rose-200",
    Icon: XCircle,
  },
  error: {
    label: "Error",
    className: "bg-rose-50 text-rose-700 border-rose-200",
    Icon: AlertTriangle,
  },
};

export default function SetupStatusPanel() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchHealth = useCallback(async () => {
    const res = await fetch("/api/health", { cache: "no-store" });
    return await res.json();
  }, []);

  const checkHealth = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchHealth();
      setHealth(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to check health");
    } finally {
      setLoading(false);
    }
  }, [fetchHealth]);

  useEffect(() => {
    let active = true;
    fetchHealth()
      .then((data) => {
        if (active) setHealth(data);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to check health");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchHealth]);

  const summary = health?.summary;
  const needsPermissions = (summary?.permissionDenied ?? 0) > 0;
  const needsSchema = (summary?.missing ?? 0) > 0;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Database className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Supabase Connection & Schema Readiness
            </h2>
            <p className="text-sm text-slate-500">
              Live check via <code className="text-xs">/api/health</code> using{" "}
              <code className="text-xs">@supabase/ssr</code>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={checkHealth}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          {loading ? "Checking..." : "Re-check Connection"}
        </button>
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          Failed to reach health endpoint: {error}
        </div>
      )}

      {health && (
        <div className="mt-5 space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="text-xs font-medium text-slate-500">
                Supabase Env
              </div>
              <div className="mt-1 text-lg font-semibold text-slate-900">
                {health.envConfigured ? "Configured" : "Missing"}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="text-xs font-medium text-slate-500">
                Gemini AI Key
              </div>
              <div className="mt-1 text-lg font-semibold text-slate-900">
                {health.geminiConfigured ? "Configured" : "Optional"}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="text-xs font-medium text-slate-500">
                Tables Ready
              </div>
              <div className="mt-1 text-lg font-semibold text-emerald-700">
                {summary?.ready ?? 0} / {summary?.total ?? 0}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="text-xs font-medium text-slate-500">
                Permission Blocked
              </div>
              <div className="mt-1 text-lg font-semibold text-amber-700">
                {summary?.permissionDenied ?? 0}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="text-xs font-medium text-slate-500">
                Missing Tables
              </div>
              <div className="mt-1 text-lg font-semibold text-rose-700">
                {summary?.missing ?? 0}
              </div>
            </div>
          </div>

          {(needsPermissions || needsSchema) && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <p className="font-semibold">Action needed in Supabase SQL Editor:</p>
              <ul className="mt-1.5 list-disc space-y-1 pl-5">
                {needsSchema && (
                  <li>
                    Run <code>supabase/schema.sql</code> to create any missing
                    tables, then run <code>supabase/seed.sql</code> for the
                    32-employee sample dataset.
                  </li>
                )}
                {needsPermissions && (
                  <li>
                    Existing tables returned Postgres <code>42501</code>{" "}
                    (permission denied for <code>anon</code>). Run{" "}
                    <code>supabase/permissions.sql</code> in your Supabase SQL
                    Editor to grant table privileges and RLS policies.
                  </li>
                )}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {health.tables?.map((item) => {
              const badge = STATUS_BADGE[item.status] ?? STATUS_BADGE.error;
              const Icon = badge.Icon;
              return (
                <div
                  key={item.table}
                  className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5"
                >
                  <div>
                    <div className="font-mono text-xs font-semibold text-slate-800">
                      public.{item.table}
                    </div>
                    <div className="text-xs text-slate-500">
                      {item.status === "ready"
                        ? `${item.count} rows`
                        : item.code
                          ? `Code ${item.code}`
                          : "Unavailable"}
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${badge.className}`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {badge.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
