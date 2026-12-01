import {
  Building2,
  CalendarCheck2,
  Layers,
  ShieldCheck,
  Users,
} from "lucide-react";
import SetupStatusPanel from "@/components/SetupStatusPanel";

const WORKSPACE_MODULES = [
  {
    title: "Team, Brands, Processes & Pods",
    description:
      "Manage 30+ specialists, pod leads, single-resource (~80%) & multi-resource (~20%) D2C brands, and CS/ACC/Retention/NDR assignments.",
    icon: Users,
  },
  {
    title: "Client-Specific Working Rules",
    description:
      "Configure 365-day, daily-except-holiday, and no-Sundays/holidays operating calendars plus per-process minimum coverage.",
    icon: Building2,
  },
  {
    title: "Monthly Roster Generation",
    description:
      "Deterministic monthly scheduler balancing client coverage, weekly offs, public holidays, approved leaves, comp-offs, and preferences.",
    icon: CalendarCheck2,
  },
  {
    title: "Conflict Detection & Change Handling",
    description:
      "Flag coverage gaps, double-bookings, and staffing shortages with manual overrides and live re-validation.",
    icon: ShieldCheck,
  },
  {
    title: "Multi-Stakeholder Roster Views",
    description:
      "Company-wide, Pod-wise, Brand-wise, Process-wise, and Employee-wise schedule views.",
    icon: Layers,
  },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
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
          <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600">
            Initial Setup &amp; Diagnostics
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-6 py-8">
        <SetupStatusPanel />

        <section>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
            System Architecture &amp; Planned Modules
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {WORKSPACE_MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <div
                  key={mod.title}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-3 text-sm font-semibold text-slate-900">
                    {mod.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    {mod.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
