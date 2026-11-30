"use client";

import { useMemo, useState } from "react";
import {
  BookmarkCheck,
  BookmarkPlus,
  Check,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Trash2,
} from "lucide-react";
import { buildWeeklyDinnerPlan, type MatchedRecipe } from "@/lib/produce";
import type { Book, CookingLog, Recipe } from "@/lib/types";
import { BloodSugarBadge, DietaryBadge } from "./RecipeCard";

interface WeeklyPlannerViewProps {
  books: Book[];
  recipes: Recipe[];
  logs: Record<string, CookingLog>;
  csaItems: string[];
  savedThisWeek: string[];
  onToggleThisWeek: (recipeId: string) => void;
  onClearThisWeek: () => void;
  onMarkCookedQuick: (recipeId: string) => Promise<void>;
  onSelectRecipe: (recipe: Recipe) => void;
}

const NIGHT_LABELS = [
  "Idea 1 · Seafood",
  "Idea 2 · Plant-Forward",
  "Idea 3 · Seafood",
  "Idea 4 · Plant-Forward",
];

export default function WeeklyPlannerView({
  books,
  recipes,
  logs,
  csaItems,
  savedThisWeek,
  onToggleThisWeek,
  onClearThisWeek,
  onMarkCookedQuick,
  onSelectRecipe,
}: WeeklyPlannerViewProps) {
  const [excludedIds, setExcludedIds] = useState<string[]>([]);
  const [checkedGroceries, setCheckedGroceries] = useState<Record<string, boolean>>({});

  const bookMap = useMemo(() => new Map(books.map((b) => [b.id, b])), [books]);
  const recipeMap = useMemo(() => new Map(recipes.map((r) => [r.id, r])), [recipes]);
  const csaSet = useMemo(() => new Set(csaItems.map((i) => i.toLowerCase())), [csaItems]);

  const savedRecipes = useMemo(
    () =>
      savedThisWeek
        .map((id) => recipeMap.get(id))
        .filter((r): r is Recipe => Boolean(r)),
    [savedThisWeek, recipeMap]
  );

  const plan: MatchedRecipe[] = useMemo(
    () => buildWeeklyDinnerPlan(recipes, csaItems, new Set([...excludedIds, ...savedThisWeek])),
    [recipes, csaItems, excludedIds, savedThisWeek]
  );

  // Shopping helper uses Saved This Week recipes if any exist, otherwise the 4 suggested dinners
  const activeMenuRecipes = useMemo(
    () => (savedRecipes.length > 0 ? savedRecipes : plan.map((p) => p.recipe)),
    [savedRecipes, plan]
  );

  const groceryList = useMemo(() => {
    const items = new Set<string>();
    for (const r of activeMenuRecipes) {
      for (const ing of r.ingredients) {
        const low = ing.toLowerCase();
        if (!csaSet.has(low) && !r.csa_produce.includes(low)) {
          items.add(low);
        }
      }
    }
    return Array.from(items).sort();
  }, [activeMenuRecipes, csaSet]);

  const coveredCsa = useMemo(() => {
    const set = new Set<string>();
    for (const r of activeMenuRecipes) {
      for (const p of r.csa_produce) {
        const low = p.toLowerCase();
        if (csaSet.has(low)) set.add(low);
      }
    }
    return Array.from(set).sort();
  }, [activeMenuRecipes, csaSet]);

  const swapSingle = (id: string) => {
    setExcludedIds((prev) => [...prev, id]);
  };

  const shuffleAll = () => {
    setExcludedIds((prev) => {
      const next = [...prev, ...plan.map((p) => p.recipe.id)];
      return next.length > 40 ? [] : next;
    });
  };

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div>
          <h1 className="page-heading">Cooking This Week</h1>
          <p className="page-lead" style={{ marginBottom: 0 }}>
            Save recipes from anywhere in your library to build this week&apos;s lineup, or cherry-pick
            from balanced CSA dinner suggestions below.
          </p>
        </div>
      </div>

      {/* SECTION 1: Saved to Cook This Week */}
      <section className="stack-md" aria-label="Saved recipes to cook this week">
        <div className="row-between">
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <BookmarkCheck size={19} color="var(--forest)" />
            <h2
              style={{
                fontFamily: "var(--font-serif), Georgia, serif",
                fontSize: 22,
                margin: 0,
              }}
            >
              Saved to Cook This Week ({savedRecipes.length})
            </h2>
          </div>

          {savedRecipes.length > 0 && (
            <button
              type="button"
              id="clear-this-week-btn"
              className="btn btn-ghost btn-sm"
              onClick={onClearThisWeek}
            >
              <Trash2 size={14} /> Clear Week
            </button>
          )}
        </div>

        {savedRecipes.length === 0 ? (
          <div className="panel" style={{ padding: "22px 20px" }}>
            <p style={{ margin: "0 0 6px", fontWeight: 600 }}>No recipes saved for this week yet</p>
            <p className="disclaimer">
              Tap <strong>Cook This Week</strong> on any recipe card in <strong>CSA Box</strong>,{" "}
              <strong>Browse</strong>, or the suggestions below—your list syncs across your phone,
              iPad, and laptop.
            </p>
          </div>
        ) : (
          <div className="plan-grid">
            {savedRecipes.map((recipe) => {
              const book = bookMap.get(recipe.book_id);
              const log = logs[recipe.id];
              const hits = recipe.csa_produce.filter((p) => csaSet.has(p.toLowerCase()));
              return (
                <article key={recipe.id} className="plan-card">
                  <div className="row-between">
                    <span className="plan-day-label" style={{ color: "var(--forest)" }}>
                      Saved for This Week
                    </span>
                    <div className="row-wrap" style={{ gap: 4 }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onMarkCookedQuick(recipe.id)}
                      >
                        <Check size={13} />
                        {log?.cooked_count ? `Cooked (${log.cooked_count}×)` : "Mark Cooked"}
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => onToggleThisWeek(recipe.id)}
                        aria-label={`Remove ${recipe.title} from this week`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  <div className="row-between" style={{ alignItems: "flex-start" }}>
                    <button
                      type="button"
                      onClick={() => onSelectRecipe(recipe)}
                      style={{
                        background: "none",
                        border: "none",
                        padding: 0,
                        textAlign: "left",
                        flex: 1,
                      }}
                    >
                      <div className="recipe-book-meta" style={{ marginBottom: 4 }}>
                        <span
                          className="book-dot"
                          style={{ backgroundColor: book?.cover_accent || "#1F4E3D" }}
                        />
                        {recipe.book_title} · {recipe.section}
                      </div>
                      <h3 className="recipe-title" style={{ fontSize: 20 }}>
                        {recipe.title}
                      </h3>
                    </button>
                    <span className="page-tag">p. {recipe.page}</span>
                  </div>

                  <div className="row-wrap">
                    <BloodSugarBadge tier={recipe.blood_sugar_tier} />
                    <DietaryBadge dietary={recipe.dietary} />
                    {hits.map((h) => (
                      <span key={h} className="badge badge-produce-hit">
                        {h}
                      </span>
                    ))}
                  </div>

                  <p className="recipe-note">{recipe.blood_sugar_note}</p>

                  {recipe.dietary_note && (
                    <div
                      className="callout callout-ochre"
                      style={{ padding: "8px 10px", fontSize: 12.5 }}
                    >
                      <strong>Note:</strong> {recipe.dietary_note}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* CSA Coverage Summary */}
      <div className="callout callout-sage">
        <strong>
          {savedRecipes.length > 0 ? "Your Saved Lineup CSA Coverage: " : "Suggested Plan CSA Coverage: "}
        </strong>
        {csaItems.length > 0 ? (
          <>
            Uses <strong>{coveredCsa.length}</strong> of your {csaItems.length} active CSA items
            {coveredCsa.length > 0 ? ` (${coveredCsa.join(", ")})` : ""}.
          </>
        ) : (
          <>Add items on the <strong>CSA Box</strong> tab to tailor suggestions to your farm share.</>
        )}
      </div>

      {/* Non-CSA Pantry & Seafood Shopping Helper */}
      {groceryList.length > 0 && (
        <section className="panel stack-sm">
          <div className="row-between">
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <ShoppingBag size={18} color="var(--forest)" />
              <h2
                style={{
                  fontFamily: "var(--font-serif), Georgia, serif",
                  fontSize: 19,
                  margin: 0,
                }}
              >
                {savedRecipes.length > 0
                  ? "Pantry & Seafood Check (Your Saved Lineup)"
                  : "Non-CSA Seafood & Pantry Check"}
              </h2>
            </div>
            <span className="disclaimer">Tap items you already have</span>
          </div>

          <div className="row-wrap">
            {groceryList.map((item) => {
              const checked = Boolean(checkedGroceries[item]);
              return (
                <button
                  key={item}
                  type="button"
                  className={`chip ${checked ? "selected" : ""}`}
                  style={checked ? { opacity: 0.55, textDecoration: "line-through" } : undefined}
                  onClick={() =>
                    setCheckedGroceries((prev) => ({ ...prev, [item]: !prev[item] }))
                  }
                >
                  {item}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* SECTION 2: Balanced Dinner Suggestions */}
      <section className="stack-md" aria-label="Balanced dinner inspiration">
        <div className="row-between">
          <div>
            <h2
              style={{
                fontFamily: "var(--font-serif), Georgia, serif",
                fontSize: 22,
                margin: "0 0 2px",
              }}
            >
              Need More Inspiration?
            </h2>
            <p className="disclaimer">
              Balanced seafood + plant-forward ideas from your CSA box. Tap <strong>Save</strong> to
              add any dish to your week.
            </p>
          </div>
          <button
            type="button"
            id="shuffle-week-btn"
            className="btn btn-secondary btn-sm"
            onClick={shuffleAll}
          >
            <Sparkles size={14} /> Fresh Ideas
          </button>
        </div>

        <div className="plan-grid">
          {plan.map((item, idx) => {
            const book = bookMap.get(item.recipe.book_id);
            return (
              <article key={item.recipe.id} className="plan-card">
                <div className="row-between">
                  <span className="plan-day-label">
                    {NIGHT_LABELS[idx] || `Idea ${idx + 1}`}
                  </span>
                  <div className="row-wrap" style={{ gap: 6 }}>
                    <button
                      type="button"
                      className="week-toggle"
                      onClick={() => onToggleThisWeek(item.recipe.id)}
                    >
                      <BookmarkPlus size={13} /> Save
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => swapSingle(item.recipe.id)}
                    >
                      <RefreshCw size={13} /> Swap
                    </button>
                  </div>
                </div>

                <div className="row-between" style={{ alignItems: "flex-start" }}>
                  <button
                    type="button"
                    onClick={() => onSelectRecipe(item.recipe)}
                    style={{
                      background: "none",
                      border: "none",
                      padding: 0,
                      textAlign: "left",
                      flex: 1,
                    }}
                  >
                    <div className="recipe-book-meta" style={{ marginBottom: 4 }}>
                      <span
                        className="book-dot"
                        style={{ backgroundColor: book?.cover_accent || "#1F4E3D" }}
                      />
                      {item.recipe.book_title} · {item.recipe.section}
                    </div>
                    <h3 className="recipe-title" style={{ fontSize: 19 }}>
                      {item.recipe.title}
                    </h3>
                  </button>
                  <span className="page-tag">p. {item.recipe.page}</span>
                </div>

                <div className="row-wrap">
                  <BloodSugarBadge tier={item.recipe.blood_sugar_tier} />
                  <DietaryBadge dietary={item.recipe.dietary} />
                  {item.matchedProduce.map((p) => (
                    <span key={p} className="badge badge-produce-hit">
                      {p}
                    </span>
                  ))}
                </div>

                <p className="recipe-note">{item.recipe.blood_sugar_note}</p>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
