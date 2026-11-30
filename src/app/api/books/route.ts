import { NextResponse } from "next/server";
import seedData from "@/data/seed-data.json";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase";
import { isGeminiConfigured } from "@/lib/gemini";
import type { Book, Recipe } from "@/lib/types";

export async function GET() {
  const supabase = getSupabaseServerClient();

  if (!supabase) {
    return NextResponse.json({
      mode: "local",
      geminiConfigured: isGeminiConfigured(),
      books: seedData.books as Book[],
      recipes: seedData.recipes as Recipe[],
      logs: {},
    });
  }

  try {
    const [booksRes, recipesRes, logsRes] = await Promise.all([
      supabase.from("books").select("*").order("title"),
      supabase.from("recipes").select("*").order("page"),
      supabase.from("cooking_logs").select("*"),
    ]);

    if (booksRes.error) throw booksRes.error;
    if (recipesRes.error) throw recipesRes.error;
    if (logsRes.error) throw logsRes.error;

    const books = (booksRes.data?.length ? booksRes.data : seedData.books) as Book[];
    const recipes = (recipesRes.data?.length ? recipesRes.data : seedData.recipes) as Recipe[];
    const logsMap: Record<string, unknown> = {};
    for (const row of logsRes.data || []) {
      logsMap[row.recipe_id] = row;
    }

    return NextResponse.json({
      mode: isSupabaseConfigured() ? "cloud" : "local",
      geminiConfigured: isGeminiConfigured(),
      books,
      recipes,
      logs: logsMap,
    });
  } catch (err) {
    console.error("Failed loading from Supabase, falling back to bundled seed:", err);
    return NextResponse.json({
      mode: "local",
      geminiConfigured: isGeminiConfigured(),
      books: seedData.books as Book[],
      recipes: seedData.recipes as Recipe[],
      logs: {},
    });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { book: Book; recipes: Recipe[] };
    if (!body?.book?.title || !Array.isArray(body?.recipes)) {
      return NextResponse.json({ error: "Invalid book payload" }, { status: 400 });
    }

    const supabase = getSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ saved: "local", book: body.book, recipeCount: body.recipes.length });
    }

    const { error: bookErr } = await supabase
      .from("books")
      .upsert(body.book, { onConflict: "id" });
    if (bookErr) throw bookErr;

    if (body.recipes.length > 0) {
      const { error: recErr } = await supabase
        .from("recipes")
        .upsert(body.recipes, { onConflict: "id" });
      if (recErr) throw recErr;
    }

    return NextResponse.json({ saved: "cloud", book: body.book, recipeCount: body.recipes.length });
  } catch (err) {
    console.error("POST /api/books error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed saving book" },
      { status: 500 }
    );
  }
}
