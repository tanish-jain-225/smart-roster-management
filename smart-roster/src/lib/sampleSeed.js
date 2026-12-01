import { generateMonthlyRoster } from "./rosterEngine.js";
import {
  fetchPlanningDataset,
  persistRosterEntriesAndConflicts,
} from "./rosterData.js";

export const SAMPLE_PODS = [
  { name: "Pod Alpha" },
  { name: "Pod Beta" },
  { name: "Pod Gamma" },
  { name: "Pod Delta" },
];

export const SAMPLE_PROCESSES = [
  { name: "Customer Support (CS)" },
  { name: "Abandoned Cart Conversions (ACC)" },
  { name: "Retention" },
  { name: "Non-Delivery Report Management (NDR)" },
];

export const SAMPLE_EMPLOYEES = [
  // Pod Alpha
  { full_name: "Aarav Mehta", email: "aarav.mehta@opsflow.io", pod: "Pod Alpha", weekly_off_day: 0, lead: true },
  { full_name: "Diya Nair", email: "diya.nair@opsflow.io", pod: "Pod Alpha", weekly_off_day: 0 },
  { full_name: "Rohan Kulkarni", email: "rohan.kulkarni@opsflow.io", pod: "Pod Alpha", weekly_off_day: 2 },
  { full_name: "Sneha Iyer", email: "sneha.iyer@opsflow.io", pod: "Pod Alpha", weekly_off_day: 3 },
  { full_name: "Kabir Sharma", email: "kabir.sharma@opsflow.io", pod: "Pod Alpha", weekly_off_day: 0 },
  { full_name: "Meera Joshi", email: "meera.joshi@opsflow.io", pod: "Pod Alpha", weekly_off_day: 4 },
  { full_name: "Vikram Rao", email: "vikram.rao@opsflow.io", pod: "Pod Alpha", weekly_off_day: 1 },
  { full_name: "Ananya Verma", email: "ananya.verma@opsflow.io", pod: "Pod Alpha", weekly_off_day: 6 },
  // Pod Beta
  { full_name: "Siddharth Kapoor", email: "siddharth.kapoor@opsflow.io", pod: "Pod Beta", weekly_off_day: 0, lead: true },
  { full_name: "Priya Menon", email: "priya.menon@opsflow.io", pod: "Pod Beta", weekly_off_day: 0 },
  { full_name: "Arjun Desai", email: "arjun.desai@opsflow.io", pod: "Pod Beta", weekly_off_day: 2 },
  { full_name: "Neha Gupta", email: "neha.gupta@opsflow.io", pod: "Pod Beta", weekly_off_day: 3 },
  { full_name: "Karan Malhotra", email: "karan.malhotra@opsflow.io", pod: "Pod Beta", weekly_off_day: 5 },
  { full_name: "Ishita Banerjee", email: "ishita.banerjee@opsflow.io", pod: "Pod Beta", weekly_off_day: 0 },
  { full_name: "Nikhil Bhatia", email: "nikhil.bhatia@opsflow.io", pod: "Pod Beta", weekly_off_day: 1 },
  { full_name: "Tanya Chatterjee", email: "tanya.chatterjee@opsflow.io", pod: "Pod Beta", weekly_off_day: 4 },
  // Pod Gamma
  { full_name: "Devendra Singh", email: "devendra.singh@opsflow.io", pod: "Pod Gamma", weekly_off_day: 0, lead: true },
  { full_name: "Pooja Reddy", email: "pooja.reddy@opsflow.io", pod: "Pod Gamma", weekly_off_day: 0 },
  { full_name: "Aditya Saxena", email: "aditya.saxena@opsflow.io", pod: "Pod Gamma", weekly_off_day: 2 },
  { full_name: "Ritu Tiwari", email: "ritu.tiwari@opsflow.io", pod: "Pod Gamma", weekly_off_day: 3 },
  { full_name: "Harsh Vardhan", email: "harsh.vardhan@opsflow.io", pod: "Pod Gamma", weekly_off_day: 6 },
  { full_name: "Komal Agarwal", email: "komal.agarwal@opsflow.io", pod: "Pod Gamma", weekly_off_day: 1 },
  { full_name: "Manish Mishra", email: "manish.mishra@opsflow.io", pod: "Pod Gamma", weekly_off_day: 4 },
  { full_name: "Shreya Patel", email: "shreya.patel@opsflow.io", pod: "Pod Gamma", weekly_off_day: 5 },
  // Pod Delta
  { full_name: "Varun Krishnan", email: "varun.krishnan@opsflow.io", pod: "Pod Delta", weekly_off_day: 0, lead: true },
  { full_name: "Nandini Bose", email: "nandini.bose@opsflow.io", pod: "Pod Delta", weekly_off_day: 0 },
  { full_name: "Pranav Gokhale", email: "pranav.gokhale@opsflow.io", pod: "Pod Delta", weekly_off_day: 2 },
  { full_name: "Swati Hegde", email: "swati.hegde@opsflow.io", pod: "Pod Delta", weekly_off_day: 3 },
  { full_name: "Yash Chopra", email: "yash.chopra@opsflow.io", pod: "Pod Delta", weekly_off_day: 5 },
  { full_name: "Aishwarya Pillai", email: "aishwarya.pillai@opsflow.io", pod: "Pod Delta", weekly_off_day: 1 },
  { full_name: "Gaurav Saini", email: "gaurav.saini@opsflow.io", pod: "Pod Delta", weekly_off_day: 4 },
  { full_name: "Kavya Nambiar", email: "kavya.nambiar@opsflow.io", pod: "Pod Delta", weekly_off_day: 6 },
];

const SINGLE_BRANDS = [
  ["GlowVeda", "diya.nair@opsflow.io"],
  ["PureBotanics", "rohan.kulkarni@opsflow.io"],
  ["VelvetSkin", "sneha.iyer@opsflow.io"],
  ["AromaCraft", "diya.nair@opsflow.io"],
  ["UrbanLoom", "priya.menon@opsflow.io"],
  ["StrideWear", "arjun.desai@opsflow.io"],
  ["KnitHaus", "neha.gupta@opsflow.io"],
  ["DenimForge", "karan.malhotra@opsflow.io"],
  ["VoltEdge", "pooja.reddy@opsflow.io"],
  ["NestAura", "aditya.saxena@opsflow.io"],
  ["SoundPulse", "ritu.tiwari@opsflow.io"],
  ["BrewCraft", "harsh.vardhan@opsflow.io"],
  ["VitalRoots", "nandini.bose@opsflow.io"],
  ["ZenBites", "pranav.gokhale@opsflow.io"],
  ["RoastTheory", "swati.hegde@opsflow.io"],
  ["HydroFuel", "yash.chopra@opsflow.io"],
];

const MULTI_BRANDS = ["LuminaBeauty", "VogueThread", "SmartHaven", "NutriPeak"];

const MULTI_CONFIGS = [
  {
    brand: "LuminaBeauty",
    rules: [
      ["Customer Support (CS)", "365_days", 2],
      ["Abandoned Cart Conversions (ACC)", "no_sundays_no_holidays", 1],
      ["Non-Delivery Report Management (NDR)", "daily_except_holidays", 1],
    ],
    assign: [
      ["Customer Support (CS)", ["kabir.sharma@opsflow.io", "meera.joshi@opsflow.io", "ananya.verma@opsflow.io"]],
      ["Abandoned Cart Conversions (ACC)", ["vikram.rao@opsflow.io"]],
      ["Non-Delivery Report Management (NDR)", ["vikram.rao@opsflow.io"]],
    ],
  },
  {
    brand: "VogueThread",
    rules: [
      ["Customer Support (CS)", "daily_except_holidays", 1],
      ["Abandoned Cart Conversions (ACC)", "no_sundays_no_holidays", 1],
      ["Non-Delivery Report Management (NDR)", "daily_except_holidays", 1],
    ],
    assign: [
      ["Customer Support (CS)", ["ishita.banerjee@opsflow.io", "nikhil.bhatia@opsflow.io"]],
      ["Abandoned Cart Conversions (ACC)", ["nikhil.bhatia@opsflow.io"]],
      ["Non-Delivery Report Management (NDR)", ["tanya.chatterjee@opsflow.io"]],
    ],
  },
  {
    brand: "SmartHaven",
    rules: [
      ["Customer Support (CS)", "365_days", 1],
      ["Retention", "no_sundays_no_holidays", 1],
      ["Non-Delivery Report Management (NDR)", "daily_except_holidays", 1],
    ],
    assign: [
      ["Customer Support (CS)", ["komal.agarwal@opsflow.io", "manish.mishra@opsflow.io"]],
      ["Retention", ["shreya.patel@opsflow.io"]],
      ["Non-Delivery Report Management (NDR)", ["shreya.patel@opsflow.io"]],
    ],
  },
  {
    brand: "NutriPeak",
    rules: [
      ["Customer Support (CS)", "daily_except_holidays", 2],
      ["Abandoned Cart Conversions (ACC)", "no_sundays_no_holidays", 1],
      ["Non-Delivery Report Management (NDR)", "daily_except_holidays", 1],
    ],
    assign: [
      ["Customer Support (CS)", ["aishwarya.pillai@opsflow.io", "gaurav.saini@opsflow.io", "kavya.nambiar@opsflow.io"]],
      ["Abandoned Cart Conversions (ACC)", ["kavya.nambiar@opsflow.io"]],
      ["Non-Delivery Report Management (NDR)", ["kavya.nambiar@opsflow.io"]],
    ],
  },
];

/**
 * Restores the clean realistic baseline dataset (4 pods, 32 employees, 20 brands,
 * 4 processes, 44 rules, 50 assignments, 3 holidays, 5 leaves) and generates
 * the initial December 2026 draft roster.
 */
export async function resetToSampleDataset(supabase, { force = true } = {}) {
  const { count, error: checkError } = await supabase
    .from("employees")
    .select("*", { count: "exact", head: true });

  if (checkError) throw new Error(checkError.message);

  if ((count ?? 0) > 0 && !force) {
    return { skipped: true, employeeCount: count };
  }

  if (force) {
    const deleteTablesById = [
      "conflicts",
      "roster_entries",
      "rosters",
      "leaves",
      "public_holidays",
      "assignments",
      "brand_processes",
      "brands",
      "processes",
    ];
    for (const tbl of deleteTablesById) {
      const { error } = await supabase
        .from(tbl)
        .delete()
        .neq("id", "00000000-0000-0000-0000-000000000000");
      if (error) throw new Error(`${tbl}: ${error.message}`);
    }
    const { error: urErr } = await supabase
      .from("user_roles")
      .delete()
      .neq("user_id", "00000000-0000-0000-0000-000000000000");
    if (urErr) throw new Error(`user_roles: ${urErr.message}`);

    const { error: podUnlinkErr } = await supabase
      .from("pods")
      .update({ lead_employee_id: null })
      .neq("name", "");
    if (podUnlinkErr) throw new Error(podUnlinkErr.message);

    const { error: empDelErr } = await supabase
      .from("employees")
      .delete()
      .neq("id", "00000000-0000-0000-0000-000000000000");
    if (empDelErr) throw new Error(empDelErr.message);

    const { error: podDelErr } = await supabase
      .from("pods")
      .delete()
      .neq("id", "00000000-0000-0000-0000-000000000000");
    if (podDelErr) throw new Error(podDelErr.message);
  }

  const { data: pods, error: podsErr } = await supabase
    .from("pods")
    .insert(SAMPLE_PODS)
    .select();
  if (podsErr) throw new Error(podsErr.message);
  const podIdByName = Object.fromEntries(pods.map((p) => [p.name, p.id]));

  const { data: processes, error: procErr } = await supabase
    .from("processes")
    .insert(SAMPLE_PROCESSES)
    .select();
  if (procErr) throw new Error(procErr.message);
  const procIdByName = Object.fromEntries(processes.map((p) => [p.name, p.id]));

  const { data: employees, error: empErr } = await supabase
    .from("employees")
    .insert(
      SAMPLE_EMPLOYEES.map((e) => ({
        full_name: e.full_name,
        email: e.email,
        pod_id: podIdByName[e.pod],
        weekly_off_day: e.weekly_off_day,
        is_active: true,
      }))
    )
    .select();
  if (empErr) throw new Error(empErr.message);
  const empIdByEmail = Object.fromEntries(employees.map((e) => [e.email, e.id]));

  for (const e of SAMPLE_EMPLOYEES.filter((x) => x.lead)) {
    const { error } = await supabase
      .from("pods")
      .update({ lead_employee_id: empIdByEmail[e.email] })
      .eq("id", podIdByName[e.pod]);
    if (error) throw new Error(error.message);
  }

  const brandNames = [...SINGLE_BRANDS.map(([n]) => n), ...MULTI_BRANDS];
  const { data: brands, error: brandErr } = await supabase
    .from("brands")
    .insert(brandNames.map((name) => ({ name })))
    .select();
  if (brandErr) throw new Error(brandErr.message);
  const brandIdByName = Object.fromEntries(brands.map((b) => [b.name, b.id]));

  const bpRows = [];
  const assignmentRows = [];

  for (const [brandName, empEmail] of SINGLE_BRANDS) {
    const brandId = brandIdByName[brandName];
    const empId = empIdByEmail[empEmail];
    for (const procName of [
      "Customer Support (CS)",
      "Abandoned Cart Conversions (ACC)",
    ]) {
      const procId = procIdByName[procName];
      const working_rule =
        brandName === "VelvetSkin" && procName === "Customer Support (CS)"
          ? "365_days"
          : procName === "Abandoned Cart Conversions (ACC)"
            ? "no_sundays_no_holidays"
            : "daily_except_holidays";
      bpRows.push({
        brand_id: brandId,
        process_id: procId,
        working_rule,
        min_staff: 1,
      });
      assignmentRows.push({
        employee_id: empId,
        brand_id: brandId,
        process_id: procId,
      });
    }
  }

  for (const cfg of MULTI_CONFIGS) {
    const brandId = brandIdByName[cfg.brand];
    for (const [procName, working_rule, min_staff] of cfg.rules) {
      bpRows.push({
        brand_id: brandId,
        process_id: procIdByName[procName],
        working_rule,
        min_staff,
      });
    }
    for (const [procName, emails] of cfg.assign) {
      for (const email of emails) {
        assignmentRows.push({
          employee_id: empIdByEmail[email],
          brand_id: brandId,
          process_id: procIdByName[procName],
        });
      }
    }
  }

  const { error: bpErr } = await supabase.from("brand_processes").insert(bpRows);
  if (bpErr) throw new Error(bpErr.message);

  const { error: assignErr } = await supabase
    .from("assignments")
    .insert(assignmentRows);
  if (assignErr) throw new Error(assignErr.message);

  const { error: holErr } = await supabase.from("public_holidays").insert([
    { holiday_date: "2026-12-25", name: "Christmas Day" },
    { holiday_date: "2027-01-01", name: "New Year Day" },
    { holiday_date: "2027-01-26", name: "Republic Day" },
  ]);
  if (holErr) throw new Error(holErr.message);

  const { error: leaveErr } = await supabase.from("leaves").insert([
    { employee_id: empIdByEmail["diya.nair@opsflow.io"], leave_date: "2026-12-10", leave_type: "planned_leave" },
    { employee_id: empIdByEmail["kabir.sharma@opsflow.io"], leave_date: "2026-12-14", leave_type: "comp_off" },
    { employee_id: empIdByEmail["ishita.banerjee@opsflow.io"], leave_date: "2026-12-15", leave_type: "planned_leave" },
    { employee_id: empIdByEmail["komal.agarwal@opsflow.io"], leave_date: "2026-12-18", leave_type: "planned_leave" },
    { employee_id: empIdByEmail["aishwarya.pillai@opsflow.io"], leave_date: "2026-12-21", leave_type: "comp_off" },
  ]);
  if (leaveErr) throw new Error(leaveErr.message);

  // Generate clean initial December 2026 roster so landing view is ready immediately
  const dataset = await fetchPlanningDataset(supabase);
  const generated = generateMonthlyRoster({
    year: 2026,
    month: 12,
    ...dataset,
  });

  const { data: roster, error: rosterErr } = await supabase
    .from("rosters")
    .insert({
      year: 2026,
      month: 12,
      generated_at: new Date().toISOString(),
      status: "draft",
    })
    .select()
    .single();
  if (rosterErr) throw new Error(rosterErr.message);

  await persistRosterEntriesAndConflicts(
    supabase,
    roster.id,
    generated.entries,
    generated.conflicts
  );

  return {
    skipped: false,
    rosterId: roster.id,
    counts: {
      pods: pods.length,
      employees: employees.length,
      brands: brands.length,
      processes: processes.length,
      brandProcesses: bpRows.length,
      assignments: assignmentRows.length,
    },
  };
}
