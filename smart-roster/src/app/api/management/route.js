import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

const ENTITY_TABLES = {
  pod: "pods",
  employee: "employees",
  brand: "brands",
  process: "processes",
  brand_process: "brand_processes",
  assignment: "assignments",
  leave: "leaves",
  public_holiday: "public_holidays",
};

function resolveTable(entity) {
  return ENTITY_TABLES[entity] || null;
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { entity, payload } = body || {};
    const table = resolveTable(entity);

    if (!table || !payload || typeof payload !== "object") {
      return NextResponse.json(
        { error: "Valid entity and payload object are required." },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from(table)
      .insert(payload)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ data }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Create failed" },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  try {
    const body = await request.json();
    const { entity, id, payload } = body || {};
    const table = resolveTable(entity);

    if (!table || !id || !payload || typeof payload !== "object") {
      return NextResponse.json(
        { error: "Valid entity, id, and payload object are required." },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from(table)
      .update(payload)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Update failed" },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  try {
    const body = await request.json();
    const { entity, id } = body || {};
    const table = resolveTable(entity);

    if (!table || !id) {
      return NextResponse.json(
        { error: "Valid entity and id are required." },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const { error } = await supabase.from(table).delete().eq("id", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Delete failed" },
      { status: 500 }
    );
  }
}
