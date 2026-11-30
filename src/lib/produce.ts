import type { Recipe } from "./types";

/**
 * Canonical CSA produce aliases so farm-box terms match cookbook index terms reliably.
 */
export const PRODUCE_ALIASES: Record<string, string[]> = {
  kale: ["lacinato kale", "dinosaur kale", "tuscan kale", "curly kale", "red russian kale", "cavolo nero", "kale"],
  "green onion": ["scallion", "scallions", "spring onion", "spring onions", "green onions", "green onion"],
  "winter squash": [
    "delicata",
    "delicata squash",
    "butternut",
    "butternut squash",
    "kabocha",
    "acorn squash",
    "honeynut",
    "hubbard",
    "pumpkin",
    "squash",
    "winter squash",
  ],
  "summer squash": ["yellow squash", "pattypan", "patty pan", "crookneck", "courgette", "zucchini", "summer squash"],
  zucchini: ["courgette", "zucchini", "summer squash"],
  "celery root": ["celeriac", "celery root"],
  "swiss chard": ["chard", "rainbow chard", "red chard", "swiss chard"],
  "collard greens": ["collards", "collard", "collard greens"],
  "green bean": ["string bean", "string beans", "wax bean", "wax beans", "haricots verts", "snap beans", "green beans", "green bean"],
  tomato: ["tomatoes", "cherry tomato", "cherry tomatoes", "sungold", "sungolds", "heirloom tomato", "heirloom tomatoes", "green tomato", "green tomatoes", "roma tomato", "tomato"],
  "broccoli rabe": ["rapini", "raab", "broccoli raab", "broccoli rabe"],
  "brussels sprouts": ["brussel sprouts", "brussels", "brussels sprouts"],
  "snap pea": ["sugar snap pea", "sugar snap peas", "snap peas", "snow pea", "snow peas", "snap pea"],
  "english pea": ["shelling pea", "shelling peas", "garden peas", "sweet peas", "english peas", "english pea"],
  "fava bean": ["broad bean", "broad beans", "fava beans", "favas", "fava bean"],
  "shell bean": ["cranberry bean", "borlotti", "cannellini", "shelling beans", "fresh beans", "shell beans", "shell bean"],
  turnip: ["tokyo turnip", "tokyo turnips", "hakurei", "hakurei turnips", "purple top turnip", "turnips", "turnip"],
  "turnip greens": ["turnip tops", "turnip greens"],
  beet: ["beets", "chioggia beet", "golden beet", "red beet", "beetroot", "beet"],
  "beet greens": ["beet tops", "beet greens"],
  carrot: ["carrots", "baby carrots", "rainbow carrots", "carrot"],
  "carrot greens": ["carrot tops", "carrot greens"],
  radish: ["radishes", "watermelon radish", "french breakfast radish", "daikon", "radish"],
  "radish greens": ["radish tops", "radish greens"],
  "sweet pepper": ["bell pepper", "bell peppers", "jimmy nardello", "sweet peppers", "shishito", "sweet pepper"],
  chile: ["chili", "chiles", "chilis", "jalapeno", "jalapeño", "serrano", "fresno", "hot pepper", "chile"],
  "leafy greens": ["greens", "salad greens", "braising greens", "mustard greens", "tatsoi", "bok choy", "leafy greens"],
  "bitter greens": ["chicory", "endive", "frisee", "dandelion greens", "escarole", "radicchio", "bitter greens"],
  lettuce: ["little gem", "little gems", "butter lettuce", "romaine", "bibb", "head lettuce", "mesclun", "lettuce"],
  mushroom: ["mushrooms", "shiitake", "oyster mushroom", "cremini", "chanterelle", "maitake", "trumpet mushroom", "enoki", "mushroom"],
  cabbage: ["napa cabbage", "savoy cabbage", "red cabbage", "green cabbage", "cabbage"],
  potato: ["potatoes", "new potatoes", "fingerling", "yukon gold", "red potato", "potato"],
  "sweet potato": ["sweet potatoes", "yam", "yams", "garnet yam", "sweet potato"],
  cucumber: ["cucumbers", "lemon cucumber", "persian cucumber", "kirby", "english cucumber", "cucumber"],
  eggplant: ["eggplants", "aubergine", "japanese eggplant", "fairytale eggplant", "eggplant"],
  artichoke: ["artichokes", "baby artichoke", "artichoke"],
  asparagus: ["asparagus"],
  kohlrabi: ["kohlrabi"],
  fennel: ["fennel bulb", "anise bulb", "fennel"],
  parsnip: ["parsnips", "parsnip"],
  rutabaga: ["rutabagas", "swede", "rutabaga"],
  leek: ["leeks", "baby leeks", "leek"],
  onion: ["onions", "red onion", "yellow onion", "sweet onion", "shallot", "shallots", "onion"],
  celery: ["celery"],
  broccoli: ["broccoli", "broccolini", "spigarello"],
  cauliflower: ["cauliflower", "romanesco"],
  spinach: ["baby spinach", "spinach"],
  arugula: ["rocket", "baby arugula", "arugula"],
  radicchio: ["radicchio"],
  escarole: ["escarole"],
  watercress: ["watercress"],
  corn: ["sweet corn", "corn on the cob", "corn"],
  avocado: ["avocados", "avocado"],
  garlic: ["green garlic", "garlic scapes", "garlic"],
  ramps: ["wild leeks", "ramps"],
  apple: ["apples", "honeycrisp", "apple"],
  peach: ["peaches", "nectarine", "nectarines", "peach"],
  plum: ["plums", "pluot", "pluots", "plum"],
  apricot: ["apricots", "apricot"],
  melon: ["cantaloupe", "honeydew", "melon"],
  orange: ["oranges", "blood orange", "cara cara", "tangerine", "citrus", "orange"],
  lemon: ["lemons", "meyer lemon", "lemon"],
  basil: ["basil"],
  cilantro: ["coriander", "cilantro"],
  mint: ["mint"],
  parsley: ["parsley"],
  dill: ["dill"],
  tarragon: ["tarragon"],
  thyme: ["thyme"],
  rosemary: ["rosemary"],
  ginger: ["fresh ginger", "ginger"],
  tomatillo: ["tomatillos", "tomatillo"],
  rhubarb: ["rhubarb"],
};

const REVERSE_ALIAS_MAP: Map<string, string[]> = new Map();
for (const [canonical, aliases] of Object.entries(PRODUCE_ALIASES)) {
  for (const alias of aliases) {
    const key = alias.toLowerCase().trim();
    const existing = REVERSE_ALIAS_MAP.get(key) ?? [];
    if (!existing.includes(canonical)) {
      existing.push(canonical);
    }
    REVERSE_ALIAS_MAP.set(key, existing);
  }
}

export const SEASONAL_CSA_PRESETS: Array<{
  id: string;
  label: string;
  seasonNote: string;
  items: string[];
}> = [
  {
    id: "winter",
    label: "Fall / Winter Box",
    seasonNote: "Roots, brassicas & hearty greens",
    items: ["kohlrabi", "turnip", "kale", "swiss chard", "winter squash", "celery root", "cabbage", "radish"],
  },
  {
    id: "spring",
    label: "Spring Box",
    seasonNote: "Peas, shoots, radishes & greens",
    items: ["asparagus", "snap pea", "fava bean", "radish", "lettuce", "green onion", "artichoke", "english pea"],
  },
  {
    id: "summer",
    label: "Midsummer Box",
    seasonNote: "Tomatoes, squash, beans & cukes",
    items: ["tomato", "summer squash", "zucchini", "green bean", "cucumber", "basil", "eggplant", "sweet pepper"],
  },
  {
    id: "early-fall",
    label: "Early Fall Box",
    seasonNote: "Beets, carrots, sprouts & chard",
    items: ["beet", "carrot", "brussels sprouts", "swiss chard", "collard greens", "fennel", "broccoli", "mushroom"],
  },
];

export const POPULAR_CSA_CHIPS = [
  "kale",
  "swiss chard",
  "kohlrabi",
  "turnip",
  "celery root",
  "winter squash",
  "cabbage",
  "broccoli",
  "cauliflower",
  "brussels sprouts",
  "collard greens",
  "beet",
  "carrot",
  "radish",
  "fennel",
  "leek",
  "tomato",
  "zucchini",
  "summer squash",
  "green bean",
  "cucumber",
  "eggplant",
  "sweet pepper",
  "asparagus",
  "snap pea",
  "fava bean",
  "artichoke",
  "arugula",
  "lettuce",
  "mushroom",
  "spinach",
  "avocado",
  "parsnip",
  "rutabaga",
];

/**
 * Parse raw user text (e.g. pasted CSA newsletter or comma-separated list) into canonical produce items.
 */
export function parseCsaText(raw: string): string[] {
  const cleaned = raw.toLowerCase();
  const found = new Set<string>();

  // 1. Check multi-word and single-word aliases by substring/word boundary
  for (const [alias, canonicals] of REVERSE_ALIAS_MAP.entries()) {
    const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`(^|[^a-z])${escaped}([^a-z]|$)`, "i");
    if (re.test(cleaned)) {
      for (const c of canonicals) found.add(c);
    }
  }

  // 2. Also accept short comma/newline tokens directly if user typed a less common item
  const tokens = raw
    .split(/[\n,;•·]+/)
    .map((t) => t.replace(/^[-*\d.)\s]+/, "").trim().toLowerCase())
    .filter((t) => t.length >= 3 && t.length <= 28);

  for (const tok of tokens) {
    const mapped = REVERSE_ALIAS_MAP.get(tok);
    if (mapped) {
      mapped.forEach((m) => found.add(m));
    } else if (found.size === 0 || tokens.length <= 15) {
      // Keep direct token if it wasn't already covered by an alias match
      const alreadyCovered = Array.from(found).some((f) => tok.includes(f) || f.includes(tok));
      if (!alreadyCovered && !/\b(box|share|week|farm|csa|organic|bunch|bag|lbs?|oz)\b/.test(tok)) {
        found.add(tok);
      }
    }
  }

  return Array.from(found);
}

export interface MatchedRecipe {
  recipe: Recipe;
  matchedProduce: string[];
  score: number;
}

export function matchRecipesToCsa(
  recipes: Recipe[],
  csaItems: string[],
  options: {
    includeAdaptable: boolean;
    bloodSugarFilter: "all" | "everyday" | "everyday_or_tweaks";
    seafoodOnly: boolean;
    includeDessertsAndStaples: boolean;
  }
): MatchedRecipe[] {
  const normalizedBox = new Set(csaItems.map((i) => i.toLowerCase().trim()));
  // Expand summer squash <-> zucchini cross-match
  if (normalizedBox.has("zucchini")) normalizedBox.add("summer squash");
  if (normalizedBox.has("summer squash")) normalizedBox.add("zucchini");

  const results: MatchedRecipe[] = [];

  for (const recipe of recipes) {
    if (recipe.dietary === "exclude" || recipe.dietary === "verify") continue;
    if (!options.includeAdaptable && recipe.dietary === "adaptable") continue;
    if (options.seafoodOnly && recipe.dietary !== "seafood") continue;
    if (!options.includeDessertsAndStaples && (recipe.course === "dessert" || recipe.course === "staple")) {
      continue;
    }
    if (options.bloodSugarFilter === "everyday" && recipe.blood_sugar_tier !== "everyday") {
      continue;
    }
    if (
      options.bloodSugarFilter === "everyday_or_tweaks" &&
      recipe.blood_sugar_tier === "occasional"
    ) {
      continue;
    }

    const hits = new Set<string>();
    for (const p of recipe.csa_produce) {
      const low = p.toLowerCase();
      if (normalizedBox.has(low)) {
        hits.add(low);
      } else {
        for (const boxItem of normalizedBox) {
          if (low.includes(boxItem) || boxItem.includes(low)) {
            hits.add(boxItem);
          }
        }
      }
    }

    if (hits.size === 0) continue;

    // Score prioritizes: more CSA matches, everyday blood-sugar tier, dinner-worthy courses, seafood balance
    let score = hits.size * 100;
    if (recipe.blood_sugar_tier === "everyday") score += 35;
    else if (recipe.blood_sugar_tier === "easy_tweaks") score += 15;
    if (recipe.course === "main" || recipe.course === "soup") score += 20;
    else if (recipe.course === "salad") score += 10;
    if (recipe.dietary === "seafood") score += 12;
    if (recipe.dietary === "adaptable") score -= 8;

    results.push({
      recipe,
      matchedProduce: Array.from(hits).sort(),
      score,
    });
  }

  results.sort((a, b) => b.score - a.score || a.recipe.title.localeCompare(b.recipe.title));
  return results;
}

/**
 * Generate a balanced 4-dinner plan (aiming for 2 seafood + 2 plant/legume dinners,
 * maximizing distinct CSA items used and prioritizing blood-sugar Everyday dishes).
 */
export function buildWeeklyDinnerPlan(
  recipes: Recipe[],
  csaItems: string[],
  excludeIds: Set<string> = new Set()
): MatchedRecipe[] {
  const candidates = matchRecipesToCsa(recipes, csaItems, {
    includeAdaptable: true,
    bloodSugarFilter: "everyday_or_tweaks",
    seafoodOnly: false,
    includeDessertsAndStaples: false,
  }).filter(
    (m) =>
      !excludeIds.has(m.recipe.id) &&
      (m.recipe.course === "main" || m.recipe.course === "soup" || m.recipe.course === "salad")
  );

  // If no CSA items selected yet, pick top blood-sugar everyday mains/soups across books
  const pool: MatchedRecipe[] =
    candidates.length >= 4
      ? candidates
      : recipes
          .filter(
            (r) =>
              !excludeIds.has(r.id) &&
              r.dietary !== "exclude" &&
              r.dietary !== "verify" &&
              r.blood_sugar_tier === "everyday" &&
              (r.course === "main" || r.course === "soup")
          )
          .map((r) => ({ recipe: r, matchedProduce: r.csa_produce.slice(0, 2), score: 50 }));

  const picked: MatchedRecipe[] = [];
  const usedIds = new Set<string>();
  const usedProduce = new Set<string>();

  const pickBest = (predicate: (m: MatchedRecipe) => boolean) => {
    let best: MatchedRecipe | null = null;
    let bestVal = -Infinity;
    for (const m of pool) {
      if (usedIds.has(m.recipe.id) || !predicate(m)) continue;
      const novelProduce = m.matchedProduce.filter((p) => !usedProduce.has(p)).length;
      const val = m.score + novelProduce * 45 + (m.recipe.blood_sugar_tier === "everyday" ? 25 : 0);
      if (val > bestVal) {
        bestVal = val;
        best = m;
      }
    }
    if (best) {
      picked.push(best);
      usedIds.add(best.recipe.id);
      best.matchedProduce.forEach((p) => usedProduce.add(p));
    }
  };

  // Aim for: 2 seafood dinners + 2 vegetarian/vegan dinners, ideally spanning multiple books
  pickBest((m) => m.recipe.dietary === "seafood");
  pickBest((m) => m.recipe.dietary === "vegan" || m.recipe.dietary === "vegetarian");
  pickBest((m) => m.recipe.dietary === "seafood");
  pickBest((m) => m.recipe.dietary !== "exclude");

  // Fill to 4 if pool was narrow
  while (picked.length < 4) {
    const before = picked.length;
    pickBest(() => true);
    if (picked.length === before) break;
  }

  return picked;
}
