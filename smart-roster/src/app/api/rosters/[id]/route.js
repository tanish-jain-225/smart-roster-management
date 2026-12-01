import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { fetchValidatedRosterDetail } from "@/lib/rosterData";

export async function GET(_request, context) {
  try {
    const { id } = await context.params;
    const supabase = await createClient();
    const detail = await fetchValidatedRosterDetail(supabase, id);
    if (detail.notFound) {
      return NextResponse.json({ error: "Roster not found" }, { status: 404 });
    }
    return NextResponse.json(detail);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to fetch roster" },
      { status: 500 }
    );
  }
}

export async function PATCH(request, context) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const status = body?.status;
    const forcePublish = Boolean(body?.forcePublish);

    if (!["draft", "published"].includes(status)) {
      return NextResponse.json(
        { error: "Status must be 'draft' or 'published'." },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const detail = await fetchValidatedRosterDetail(supabase, id);
    if (detail.notFound) {
      return NextResponse.json({ error: "Roster not found" }, { status: 404 });
    }

    if (
      status === "published" &&
      detail.summary.criticalConflicts > 0 &&
      !forcePublish
    ) {
      return NextResponse.json(
        {
          error: `Roster has ${detail.summary.criticalConflicts} unresolved critical conflict(s). Resolve them or pass forcePublish=true to publish.`,
          summary: detail.summary,
        },
        { status: 409 }
      );
    }

    const { data, error } = await supabase
      .from("rosters")
      .update({ status })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ...detail, roster: data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update roster" },
      { status: 500 }
    );
  }
}

export async function DELETE(_request, context) {
  try {
    const { id } = await context.params;
    const supabase = await createClient();
    const { error } = await supabase.from("rosters").delete().eq("id", id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete roster" },
      { status: 500 }
    );
  }
}
