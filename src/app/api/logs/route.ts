import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase";
import type { CookingLog } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const log = (await request.json()) as CookingLog;
    if (!log?.recipe_id) {
      return NextResponse.json({ error: "recipe_id is required" }, { status: 400 });
    }

    const supabase = getSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ saved: "local", log });
    }

    const { error } = await supabase.from("cooking_logs").upsert(
      {
        recipe_id: log.recipe_id,
        cooked_count: log.cooked_count,
        last_cooked: log.last_cooked,
        rating: log.rating,
        glucose_response: log.glucose_response,
        notes: log.notes,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "recipe_id" }
    );

    if (error) throw error;
    return NextResponse.json({ saved: "cloud", log });
  } catch (err) {
    console.error("POST /api/logs error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed saving log" },
      { status: 500 }
    );
  }
}
