import type { ScannedBookDraft } from "./types";

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

interface InlineImage {
  mimeType: string;
  base64Data: string;
}

async function callGeminiJson<T>(prompt: string, images: InlineImage[]): Promise<T> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured");
  }

  const parts: Array<Record<string, unknown>> = [{ text: prompt }];
  for (const img of images) {
    parts.push({
      inline_data: {
        mime_type: img.mimeType,
        data: img.base64Data,
      },
    });
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts }],
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.15,
      },
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Gemini API error (${res.status}): ${text.slice(0, 300)}`);
  }

  const json = await res.json();
  const rawText: string | undefined = json?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error("Gemini returned an empty response");
  }

  return JSON.parse(rawText) as T;
}

export async function lookupIsbnMetadata(isbn: string): Promise<{
  isbn13: string;
  title?: string;
  author?: string;
  publisher?: string;
  year?: number;
} | null> {
  const clean = isbn.replace(/[^0-9Xx]/g, "");
  if (clean.length < 10) return null;

  try {
    const res = await fetch(
      `https://openlibrary.org/api/books?bibkeys=ISBN:${clean}&format=json&jscmd=data`,
      { next: { revalidate: 86400 } }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const entry = data[`ISBN:${clean}`];
    if (!entry) return null;

    const yearMatch = String(entry.publish_date || "").match(/\d{4}/);
    return {
      isbn13: clean,
      title: entry.title,
      author: entry.authors?.[0]?.name,
      publisher: entry.publishers?.[0]?.name,
      year: yearMatch ? Number(yearMatch[0]) : undefined,
    };
  } catch {
    return null;
  }
}

export async function extractBookFromPhotos(
  images: InlineImage[],
  knownBookMeta?: { isbn13?: string; title?: string; author?: string; publisher?: string; year?: number }
): Promise<ScannedBookDraft> {
  const prompt = `You are indexing a physical cookbook for a pescetarian household that receives a weekly CSA produce box and prioritizes blood-sugar-friendly cooking (preventing pre-diabetes).

You are given phone photos from ONE cookbook (possibly rotated sideways, possibly with overhead glare on glossy paper). The photos may include the cover/ISBN, Table of Contents (either recipe-by-recipe OR chapter-only), and back-of-book Index pages.

KNOWN BOOK METADATA (if already looked up from ISBN):
${JSON.stringify(knownBookMeta || {})}

CRITICAL EXTRACTION RULES:
1. Handle rotated photos accurately.
2. Ignore non-recipe front/back matter (Introduction, Acknowledgments, Tools, About storing/buying, Photo-only italic page numbers when a text start page exists).
3. DEDUPLICATE by start page: cookbook indexes often list inverted duplicates like "Brandade, Kohlrabi, 350" and "Kohlrabi Brandade, 350". Merge them into ONE canonical Title-Case recipe and union all ingredients.
4. GLARE HEALING: If a TOC page number is washed out by glare, cross-check the back-of-book Index to recover the exact page number ("verified_via_index"). If still unreadable, estimate the page number in order and mark page_confidence = "low_glare" and add a warning.
5. CHAPTER-ONLY TOCs: If the TOC only lists chapters/seasons with page ranges, use each recipe's page number to assign its section, season, and hero vegetable.
6. HIDDEN MEAT CHECK (VERY IMPORTANT): Check index headings like "chicken", "beef", "pork", "lamb", "sausage", "salami", "pancetta", "prosciutto", "ham", "bacon", "nduja", "bone broth". If a recipe whose title sounds vegetarian or seafood appears under a meat heading, mark hidden_meat_caught = true, set dietary = "adaptable" (if easily omitted/swapped, e.g. chicken stock -> veg stock or skip salami) or "exclude" (if meat-centered), and explain clearly in dietary_note.
7. CSA PRODUCE NORMALIZATION: Extract canonical lowercase produce names (e.g. "kale", "swiss chard", "kohlrabi", "turnip", "celery root", "winter squash", "summer squash", "zucchini", "green bean", "green onion", "tomato", "radish", "fennel", "cabbage", "broccoli", "cauliflower", "brussels sprouts", "collard greens", "beet", "carrot", "artichoke", "asparagus", "snap pea", "fava bean", "eggplant", "sweet pepper", "cucumber", "mushroom").
8. BLOOD-SUGAR TIER (culinary guide, not medical advice):
   - "everyday": naturally balanced (seafood, legumes, eggs, tofu, nuts, high-fiber non-starchy veg, low refined carbs/sugar)
   - "easy_tweaks": carb/pasta/rice/potato/fruit-forward dishes that work well with concrete swaps (give a 1-sentence swap in blood_sugar_note, e.g. chickpea pasta, half the rice, halve honey, add fish/beans)
   - "occasional": desserts, heavy baked goods, sweet smoothies, bread-centric treats

Return strict JSON matching this exact TypeScript shape:
{
  "book": {
    "isbn13": "string or empty",
    "title": "Full Book Title",
    "short_title": "Short spine title",
    "author": "Author Name",
    "publisher": "Publisher",
    "year": 2024
  },
  "recipes": [
    {
      "title": "Canonical Recipe Title",
      "page": 123,
      "page_confidence": "high" | "low_glare" | "verified_via_index",
      "section": "Chapter or Section Name",
      "course": "main" | "side" | "salad" | "soup" | "breakfast" | "staple" | "dessert",
      "season": "Spring" | "Early Summer" | "Midsummer" | "Late Summer" | "Summer" | "Fall" | "Winter" | "Fall / Winter" | "Year-Round",
      "dietary": "seafood" | "vegetarian" | "vegan" | "adaptable" | "exclude" | "verify",
      "dietary_note": "string or null",
      "hidden_meat_caught": false,
      "blood_sugar_tier": "everyday" | "easy_tweaks" | "occasional",
      "blood_sugar_note": "Concise 1-sentence culinary blood-sugar guidance or swap tip",
      "ingredients": ["canonical lowercase ingredients"],
      "csa_produce": ["subset that are fresh CSA produce/herbs"]
    }
  ],
  "warnings": ["Any glare-flagged pages or missing index letters the user should double-check"]
}`;

  return callGeminiJson<ScannedBookDraft>(prompt, images);
}

export async function extractCsaFromPhoto(image: InlineImage): Promise<{
  items: string[];
  rawSummary: string;
}> {
  const prompt = `Extract all fresh fruits, vegetables, roots, greens, and herbs from this CSA farm box photo or newsletter screenshot.
Return strict JSON:
{
  "items": ["canonical lowercase singular names like kale, kohlrabi, swiss chard, winter squash, turnip, tomato, green onion, celery root, radish, fennel"],
  "rawSummary": "Short 1-line summary of the box contents"
}`;
  return callGeminiJson<{ items: string[]; rawSummary: string }>(prompt, [image]);
}

export async function upgradeRecipeFromPagePhoto(
  image: InlineImage,
  recipeTitle: string
): Promise<{
  ingredients: string[];
  csa_produce: string[];
  full_ingredients_text: string;
  dietary: "seafood" | "vegetarian" | "vegan" | "adaptable" | "exclude";
  dietary_note: string | null;
  blood_sugar_tier: "everyday" | "easy_tweaks" | "occasional";
  blood_sugar_note: string;
}> {
  const prompt = `You are analyzing a photo of a single cookbook recipe page for "${recipeTitle}".
The user is pescetarian and cooking for themselves and their wife whose blood sugar is approaching pre-diabetes.

Extract the full ingredient list (no copyrighted narrative prose—just clean ingredient quantities & items), verify whether any hidden meat/poultry/broth is present, and give practical, encouraging blood-sugar-friendly culinary guidance and specific swaps if helpful.

Return strict JSON:
{
  "ingredients": ["canonical lowercase key ingredients"],
  "csa_produce": ["canonical lowercase fresh produce/herbs"],
  "full_ingredients_text": "Bulleted plain-text list of ingredients with quantities",
  "dietary": "seafood" | "vegetarian" | "vegan" | "adaptable" | "exclude",
  "dietary_note": "string or null",
  "blood_sugar_tier": "everyday" | "easy_tweaks" | "occasional",
  "blood_sugar_note": "2-sentence specific culinary blood-sugar analysis & swap tips based on exact ingredients"
}`;
  return callGeminiJson(prompt, [image]);
}
