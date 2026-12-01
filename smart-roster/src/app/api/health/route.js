import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

const EXPECTED_TABLES = [
  "pods",
  "employees",
  "user_roles",
  "brands",
  "processes",
  "brand_processes",
  "assignments",
  "rosters",
  "roster_entries",
  "leaves",
  "public_holidays",
  "conflicts",
];

function classifySupabaseError(error) {
  if (!error) return "ready";
  if (error.code === "42501") return "permission_denied";
  if (error.code === "PGRST205" || error.code === "42P01") {
    return "missing_table";
  }
  return "error";
}

export async function GET() {
  const hasUrl = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const hasKey = Boolean(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
  const hasSecretKey = Boolean(process.env.SUPABASE_SECRET_KEY);
  const hasGeminiKey = Boolean(process.env.GEMINI_API_KEY);

  if (!hasUrl || !hasKey) {
    return NextResponse.json(
      {
        ok: false,
        envConfigured: false,
        secretKeyConfigured: hasSecretKey,
        geminiConfigured: hasGeminiKey,
        message:
          "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local",
        tables: [],
      },
      { status: 500 }
    );
  }

  try {
    const supabase = await createClient();

    const tableChecks = await Promise.all(
      EXPECTED_TABLES.map(async (table) => {
        const { count, error } = await supabase
          .from(table)
          .select("*", { count: "exact" })
          .limit(0);

        const status = classifySupabaseError(error);
        return {
          table,
          status,
          count: status === "ready" ? count ?? 0 : null,
          code: error?.code ?? null,
          message: error?.message ?? null,
        };
      })
    );

    const readyCount = tableChecks.filter((t) => t.status === "ready").length;
    const permissionDeniedCount = tableChecks.filter(
      (t) => t.status === "permission_denied"
    ).length;
    const missingCount = tableChecks.filter(
      (t) => t.status === "missing_table"
    ).length;

    return NextResponse.json({
      ok: readyCount === EXPECTED_TABLES.length,
      envConfigured: true,
      secretKeyConfigured: hasSecretKey,
      geminiConfigured: hasGeminiKey,
      summary: {
        total: EXPECTED_TABLES.length,
        ready: readyCount,
        permissionDenied: permissionDeniedCount,
        missing: missingCount,
      },
      tables: tableChecks,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        envConfigured: true,
        message: err instanceof Error ? err.message : "Unexpected health error",
        tables: [],
      },
      { status: 500 }
    );
  }
}
