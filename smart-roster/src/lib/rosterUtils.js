import { DAY_NAMES, ENTRY_STATUS, getDayOfWeek } from "@/lib/rosterEngine";

export const STATUS_META = {
  [ENTRY_STATUS.WORKING]: {
    short: "W",
    label: "Working",
    cellClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
    pillClass: "bg-emerald-100 text-emerald-800",
  },
  [ENTRY_STATUS.WEEKLY_OFF]: {
    short: "WO",
    label: "Weekly Off",
    cellClass: "bg-slate-100 text-slate-600 border-slate-200",
    pillClass: "bg-slate-200 text-slate-700",
  },
  [ENTRY_STATUS.PUBLIC_HOLIDAY]: {
    short: "PH",
    label: "Public Holiday",
    cellClass: "bg-sky-50 text-sky-700 border-sky-200",
    pillClass: "bg-sky-100 text-sky-800",
  },
  [ENTRY_STATUS.PLANNED_LEAVE]: {
    short: "PL",
    label: "Planned Leave",
    cellClass: "bg-rose-50 text-rose-700 border-rose-200",
    pillClass: "bg-rose-100 text-rose-800",
  },
  [ENTRY_STATUS.COMP_OFF]: {
    short: "CO",
    label: "Comp-Off",
    cellClass: "bg-amber-50 text-amber-800 border-amber-200",
    pillClass: "bg-amber-100 text-amber-800",
  },
  [ENTRY_STATUS.SICK_LEAVE]: {
    short: "SL",
    label: "Sick Leave",
    cellClass: "bg-rose-50 text-rose-700 border-rose-200",
    pillClass: "bg-rose-100 text-rose-800",
  },
  [ENTRY_STATUS.UNAVAILABLE]: {
    short: "UN",
    label: "Unavailable",
    cellClass: "bg-red-100 text-red-800 border-red-300",
    pillClass: "bg-red-100 text-red-800",
  },
};

export const UNSCHEDULED_META = {
  short: "—",
  label: "Unscheduled (Regenerate roster)",
  cellClass: "bg-white text-slate-400 border-dashed border-slate-300",
  pillClass: "bg-slate-100 text-slate-500",
};

export const RULE_LABELS = {
  "365_days": "365 Days (Incl. Sun & Holidays)",
  daily_except_holidays: "Daily Except Public Holidays",
  no_sundays_no_holidays: "Mon–Sat (No Sun & Holidays)",
  weekdays_only: "Mon–Fri Only",
};

export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export function formatMonthLabel(year, month) {
  return `${MONTH_NAMES[(month - 1) % 12] || month} ${year}`;
}

export function getDateHeaderParts(dateStr) {
  const dayNum = Number(dateStr.slice(8, 10));
  const dow = getDayOfWeek(dateStr);
  return {
    dayNum,
    dow,
    dowLabel: DAY_NAMES[dow],
    isSunday: dow === 0,
  };
}

export function buildEntryLookup(entries = []) {
  const map = new Map();
  for (const entry of entries) {
    map.set(`${entry.employee_id}::${entry.work_date}`, entry);
  }
  return map;
}

export function buildCoverageLookup(dailyCoverage = []) {
  const map = new Map();
  for (const item of dailyCoverage) {
    map.set(`${item.brand_id}::${item.process_id}::${item.work_date}`, item);
  }
  return map;
}

export function exportRosterToCsv({ roster, dataset, dates, entries }) {
  const podById = new Map(dataset.pods.map((p) => [p.id, p]));
  const entryLookup = buildEntryLookup(entries);

  const header = [
    "Employee",
    "Email",
    "Pod",
    "Preferred Off",
    ...dates,
  ].join(",");

  const rows = dataset.employees
    .filter((e) => e.is_active !== false)
    .map((emp) => {
      const podName = podById.get(emp.pod_id)?.name || "Unassigned";
      const prefOff = DAY_NAMES[emp.weekly_off_day] || "Sun";
      const cells = dates.map((d) => {
        const st = entryLookup.get(`${emp.id}::${d}`)?.status || "";
        return STATUS_META[st]?.short || st;
      });
      return [
        `"${emp.full_name.replace(/"/g, '""')}"`,
        `"${(emp.email || "").replace(/"/g, '""')}"`,
        `"${podName.replace(/"/g, '""')}"`,
        prefOff,
        ...cells,
      ].join(",");
    });

  const csv = [header, ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `smart-roster-${roster.year}-${String(roster.month).padStart(2, "0")}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
