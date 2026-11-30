"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { Book, CookingLog, CourseType, Recipe } from "@/lib/types";
import RecipeCard from "./RecipeCard";

interface BrowseViewProps {
  books: Book[];
  recipes: Recipe[];
  logs: Record<string, CookingLog>;
  savedThisWeek: string[];
  onToggleThisWeek: (recipeId: string) => void;
  initialBookFilter?: string;
  onSelectRecipe: (recipe: Recipe) => void;
}

const COURSE_OPTIONS: Array<{ value: "all" | CourseType; label: string }> = [
  { value: "all", label: "All courses" },
  { value: "main", label: "Mains" },
  { value: "salad", label: "Salads" },
  { value: "soup", label: "Soups & Stews" },
  { value: "side", label: "Sides" },
  { value: "breakfast", label: "Breakfast" },
  { value: "staple", label: "Sauces & Staples" },
  { value: "dessert", label: "Desserts" },
];

export default function BrowseView({
  books,
  recipes,
  logs,
  savedThisWeek,
  onToggleThisWeek,
  initialBookFilter = "all",
  onSelectRecipe,
}: BrowseViewProps) {
  const [query, setQuery] = useState("");
  const [bookFilter, setBookFilter] = useState(initialBookFilter);
  const [dietFilter, setDietFilter] = useState<
    "pescetarian" | "seafood" | "veg_vegan" | "adaptable" | "all_including_excluded"
  >("pescetarian");
  const [bsFilter, setBsFilter] = useState<"all" | "everyday" | "easy_tweaks" | "occasional">(
    "all"
  );
  const [courseFilter, setCourseFilter] = useState<"all" | CourseType>("all");
  const [cookedOnly, setCookedOnly] = useState(false);

  const bookMap = useMemo(() => new Map(books.map((b) => [b.id, b])), [books]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return recipes.filter((r) => {
      if (bookFilter !== "all" && r.book_id !== bookFilter) return false;

      if (dietFilter === "pescetarian") {
        if (r.dietary === "exclude" || r.dietary === "verify") return false;
      } else if (dietFilter === "seafood") {
        if (r.dietary !== "seafood") return false;
      } else if (dietFilter === "veg_vegan") {
        if (r.dietary !== "vegetarian" && r.dietary !== "vegan") return false;
      } else if (dietFilter === "adaptable") {
        if (r.dietary !== "adaptable") return false;
      }

      if (bsFilter !== "all" && r.blood_sugar_tier !== bsFilter) return false;
      if (courseFilter !== "all" && r.course !== courseFilter) return false;
      if (cookedOnly && !(logs[r.id]?.cooked_count > 0)) return false;

      if (q) {
        const haystack = [
          r.title,
          r.book_title,
          r.section,
          r.blood_sugar_note,
          r.dietary_note || "",
          ...r.ingredients,
          ...r.csa_produce,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [recipes, bookFilter, dietFilter, bsFilter, courseFilter, cookedOnly, query, logs]);

  return (
    <div className="stack-lg">
      <div>
        <h1 className="page-heading">Browse Cookbook Index</h1>
        <p className="page-lead">
          Search across all {recipes.length} indexed recipes by ingredient, dish, chapter, or book.
          Meat dishes are hidden by default.
        </p>
      </div>

      <section className="panel stack-md">
        <div style={{ position: "relative" }}>
          <Search
            size={17}
            style={{
              position: "absolute",
              left: 14,
              top: "50%",
              transform: "translateY(-50%)",
              color: "var(--ink-faint)",
            }}
          />
          <input
            id="browse-search-input"
            type="search"
            className="input-field"
            style={{ paddingLeft: 40 }}
            placeholder="Search recipes, ingredients, or notes (e.g., salmon, tonnato, kohlrabi, lentils)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        {/* Filter Selects */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
            gap: 10,
          }}
        >
          <select
            id="filter-book"
            className="select-field"
            value={bookFilter}
            onChange={(e) => setBookFilter(e.target.value)}
            aria-label="Filter by cookbook"
          >
            <option value="all">All Books ({books.length})</option>
            {books.map((b) => (
              <option key={b.id} value={b.id}>
                {b.short_title} ({b.recipe_count})
              </option>
            ))}
          </select>

          <select
            id="filter-diet"
            className="select-field"
            value={dietFilter}
            onChange={(e) => setDietFilter(e.target.value as typeof dietFilter)}
            aria-label="Filter by dietary style"
          >
            <option value="pescetarian">Pescetarian + Adaptable</option>
            <option value="seafood">Seafood Only</option>
            <option value="veg_vegan">Vegetarian &amp; Vegan</option>
            <option value="adaptable">Adaptable (Swap Notes)</option>
            <option value="all_including_excluded">Show All (incl. Meat)</option>
          </select>

          <select
            id="filter-blood-sugar"
            className="select-field"
            value={bsFilter}
            onChange={(e) => setBsFilter(e.target.value as typeof bsFilter)}
            aria-label="Filter by blood-sugar tier"
          >
            <option value="all">All Blood-Sugar Tiers</option>
            <option value="everyday">Everyday (Balanced)</option>
            <option value="easy_tweaks">Easy Tweaks</option>
            <option value="occasional">Occasional</option>
          </select>
        </div>

        {/* Course Strip */}
        <div className="chip-strip">
          {COURSE_OPTIONS.map((c) => (
            <button
              key={c.value}
              type="button"
              className={`chip ${courseFilter === c.value ? "selected" : ""}`}
              onClick={() => setCourseFilter(c.value)}
            >
              {c.label}
            </button>
          ))}
          <button
            type="button"
            className={`chip ${cookedOnly ? "selected" : ""}`}
            onClick={() => setCookedOnly((s) => !s)}
          >
            Cooked Before
          </button>
        </div>
      </section>

      <div className="row-between">
        <strong>
          Showing {filtered.length} of {recipes.length} recipes
        </strong>
        {(query || bookFilter !== "all" || bsFilter !== "all" || courseFilter !== "all" || cookedOnly) && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              setQuery("");
              setBookFilter("all");
              setDietFilter("pescetarian");
              setBsFilter("all");
              setCourseFilter("all");
              setCookedOnly(false);
            }}
          >
            Reset filters
          </button>
        )}
      </div>

      <div className="recipe-grid">
        {filtered.slice(0, 90).map((recipe) => (
          <RecipeCard
            key={recipe.id}
            recipe={recipe}
            book={bookMap.get(recipe.book_id)}
            log={logs[recipe.id]}
            isSavedThisWeek={savedThisWeek.includes(recipe.id)}
            onToggleThisWeek={onToggleThisWeek}
            onSelect={onSelectRecipe}
          />
        ))}
      </div>
    </div>
  );
}
