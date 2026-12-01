import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { resetToSampleDataset } from "../src/lib/sampleSeed.js";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const val = trimmed.slice(eqIndex + 1).trim();
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

loadEnvLocal();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key =
  process.env.SUPABASE_SECRET_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!url || !key) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY in .env.local"
  );
  process.exit(1);
}

const supabase = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const force = process.argv.includes("--force");

resetToSampleDataset(supabase, { force })
  .then((res) => {
    if (res.skipped) {
      console.log(
        `Database already has ${res.employeeCount} employees. Pass --force to wipe and re-seed.`
      );
    } else {
      console.log(
        `Seeded ${res.counts.pods} pods, ${res.counts.employees} employees, ${res.counts.brands} brands, ${res.counts.processes} processes, ${res.counts.brandProcesses} brand_processes, ${res.counts.assignments} assignments + Dec 2026 roster.`
      );
    }
  })
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  });
