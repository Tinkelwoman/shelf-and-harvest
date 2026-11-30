import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment.");
  process.exit(1);
}

const supabase = createClient(url, key, { auth: { persistSession: false } });
const seedPath = path.join(process.cwd(), "src", "data", "seed-data.json");
const seed = JSON.parse(fs.readFileSync(seedPath, "utf8"));

async function main() {
  console.log(`Seeding ${seed.books.length} books and ${seed.recipes.length} recipes...`);

  const { error: bookErr } = await supabase
    .from("books")
    .upsert(seed.books, { onConflict: "id" });
  if (bookErr) throw bookErr;

  // Batch recipes in chunks of 100
  for (let i = 0; i < seed.recipes.length; i += 100) {
    const chunk = seed.recipes.slice(i, i + 100);
    const { error: recErr } = await supabase
      .from("recipes")
      .upsert(chunk, { onConflict: "id" });
    if (recErr) throw recErr;
  }

  console.log("Done! Your Supabase cookbook index is now seeded with Health Nut & Six Seasons.");
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
