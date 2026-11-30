import { NextResponse } from "next/server";
import { isGeminiConfigured, upgradeRecipeFromPagePhoto } from "@/lib/gemini";
import { getSupabaseServerClient } from "@/lib/supabase";

export const maxDuration = 45;

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const recipeId = String(formData.get("recipeId") || "").trim();
    const recipeTitle = String(formData.get("recipeTitle") || "").trim();
    const photo = formData.get("photo");

    if (!recipeId || !(photo instanceof File)) {
      return NextResponse.json({ error: "recipeId and photo are required" }, { status: 400 });
    }

    if (!isGeminiConfigured()) {
      return NextResponse.json(
        {
          error:
            "GEMINI_API_KEY is not configured yet. Add your Gemini API key in Vercel to upgrade recipes from full page photos.",
          needsGeminiKey: true,
        },
        { status: 503 }
      );
    }

    const buf = Buffer.from(await photo.arrayBuffer());
    const upgraded = await upgradeRecipeFromPagePhoto(
      {
        mimeType: photo.type || "image/jpeg",
        base64Data: buf.toString("base64"),
      },
      recipeTitle
    );

    const supabase = getSupabaseServerClient();
    if (supabase) {
      await supabase
        .from("recipes")
        .update({
          ingredients: upgraded.ingredients,
          csa_produce: upgraded.csa_produce,
          full_ingredients_text: upgraded.full_ingredients_text,
          dietary: upgraded.dietary,
          dietary_note: upgraded.dietary_note,
          blood_sugar_tier: upgraded.blood_sugar_tier,
          blood_sugar_note: upgraded.blood_sugar_note,
          source_detail: "full_page",
        })
        .eq("id", recipeId);
    }

    return NextResponse.json({
      recipeId,
      ...upgraded,
      source_detail: "full_page",
    });
  } catch (err) {
    console.error("POST /api/upgrade-recipe error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed upgrading recipe" },
      { status: 500 }
    );
  }
}
