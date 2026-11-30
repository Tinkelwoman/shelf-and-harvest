export type DietaryType =
  | "seafood"
  | "vegetarian"
  | "vegan"
  | "adaptable"
  | "exclude"
  | "verify";

export type BloodSugarTier = "everyday" | "easy_tweaks" | "occasional";

export type CourseType =
  | "main"
  | "side"
  | "salad"
  | "soup"
  | "breakfast"
  | "staple"
  | "dessert";

export interface Book {
  id: string;
  isbn13?: string;
  title: string;
  short_title: string;
  author: string;
  publisher?: string;
  year?: number;
  cover_accent: string;
  source_stage: string;
  recipe_count: number;
}

export interface Recipe {
  id: string;
  book_id: string;
  book_title: string;
  title: string;
  page: number;
  page_confidence?: "high" | "low_glare" | "verified_via_index";
  section: string;
  course: CourseType;
  season: string;
  dietary: DietaryType;
  dietary_note: string | null;
  hidden_meat_caught: boolean;
  blood_sugar_tier: BloodSugarTier;
  blood_sugar_note: string;
  ingredients: string[];
  csa_produce: string[];
  source_detail: "toc_only" | "toc_and_index" | "chapter_toc_and_index" | "full_page";
  full_ingredients_text?: string;
}

export type GlucoseResponse = "steady" | "okay_with_tweak" | "spiky" | null;

export interface CookingLog {
  recipe_id: string;
  cooked_count: number;
  last_cooked: string | null;
  rating: number | null;
  glucose_response: GlucoseResponse;
  notes: string;
}

export interface SeedDataset {
  books: Book[];
  recipes: Recipe[];
}

export interface ScannedBookDraft {
  book: {
    isbn13?: string;
    title: string;
    short_title: string;
    author: string;
    publisher?: string;
    year?: number;
  };
  recipes: Array<{
    title: string;
    page: number;
    page_confidence: "high" | "low_glare" | "verified_via_index";
    section: string;
    course: CourseType;
    season: string;
    dietary: DietaryType;
    dietary_note: string | null;
    hidden_meat_caught: boolean;
    blood_sugar_tier: BloodSugarTier;
    blood_sugar_note: string;
    ingredients: string[];
    csa_produce: string[];
  }>;
  warnings: string[];
}
