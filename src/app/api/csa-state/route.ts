import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase";

const STATE_ID = "default_household";

export async function GET() {
  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ mode: "local", active_csa: null, saved_this_week: null });
  }

  try {
    const { data, error } = await supabase
      .from("household_state")
      .select("active_csa, saved_this_week, updated_at")
      .eq("id", STATE_ID)
      .maybeSingle();

    if (error) throw error;
    return NextResponse.json({
      mode: "cloud",
      active_csa: data?.active_csa ?? null,
      saved_this_week: data?.saved_this_week ?? null,
      updated_at: data?.updated_at ?? null,
    });
  } catch (err) {
    console.error("GET /api/csa-state error:", err);
    return NextResponse.json({ mode: "local", active_csa: null, saved_this_week: null });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      active_csa?: string[];
      saved_this_week?: string[];
    };

    const hasCsa = Array.isArray(body?.active_csa);
    const hasWeek = Array.isArray(body?.saved_this_week);
    if (!hasCsa && !hasWeek) {
      return NextResponse.json(
        { error: "active_csa or saved_this_week array required" },
        { status: 400 }
      );
    }

    const supabase = getSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({
        saved: "local",
        active_csa: body.active_csa,
        saved_this_week: body.saved_this_week,
      });
    }

    // Preserve existing column values on partial updates
    const { data: existing } = await supabase
      .from("household_state")
      .select("active_csa, saved_this_week")
      .eq("id", STATE_ID)
      .maybeSingle();

    const payload = {
      id: STATE_ID,
      active_csa: hasCsa ? body.active_csa! : existing?.active_csa ?? [],
      saved_this_week: hasWeek ? body.saved_this_week! : existing?.saved_this_week ?? [],
      updated_at: new Date().toISOString(),
    };

    const { error } = await supabase
      .from("household_state")
      .upsert(payload, { onConflict: "id" });

    if (error) throw error;
    return NextResponse.json({ saved: "cloud", ...payload });
  } catch (err) {
    console.error("POST /api/csa-state error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed saving household state" },
      { status: 500 }
    );
  }
}
