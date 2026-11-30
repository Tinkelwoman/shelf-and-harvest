"use client";

import {
  AlertTriangle,
  BookmarkCheck,
  BookmarkPlus,
  CheckCircle2,
  Fish,
  Leaf,
  Sparkles,
  Star,
} from "lucide-react";
import type { Book, CookingLog, Recipe } from "@/lib/types";

interface RecipeCardProps {
  recipe: Recipe;
  book?: Book;
  matchedProduce?: string[];
  log?: CookingLog;
  isSavedThisWeek?: boolean;
  onToggleThisWeek?: (recipeId: string) => void;
  onSelect: (recipe: Recipe) => void;
}

export function BloodSugarBadge({ tier }: { tier: Recipe["blood_sugar_tier"] }) {
  if (tier === "everyday") {
    return (
      <span className="badge badge-everyday">
        <CheckCircle2 size={12} /> Everyday
      </span>
    );
  }
  if (tier === "easy_tweaks") {
    return (
      <span className="badge badge-tweaks">
        <Sparkles size={12} /> Easy Tweaks
      </span>
    );
  }
  return <span className="badge badge-occasional">Occasional</span>;
}

export function DietaryBadge({ dietary }: { dietary: Recipe["dietary"] }) {
  if (dietary === "seafood") {
    return (
      <span className="badge badge-seafood">
        <Fish size={12} /> Seafood
      </span>
    );
  }
  if (dietary === "vegan") {
    return (
      <span className="badge badge-veg">
        <Leaf size={12} /> Vegan
      </span>
    );
  }
  if (dietary === "vegetarian") {
    return <span className="badge badge-veg">Vegetarian</span>;
  }
  if (dietary === "adaptable") {
    return <span className="badge badge-adaptable">Adaptable</span>;
  }
  return <span className="badge badge-meat-alert">Contains Meat</span>;
}

export default function RecipeCard({
  recipe,
  book,
  matchedProduce,
  log,
  isSavedThisWeek = false,
  onToggleThisWeek,
  onSelect,
}: RecipeCardProps) {
  return (
    <article id={`recipe-card-${recipe.id}`} className="recipe-card">
      <button
        type="button"
        className="recipe-card-main"
        onClick={() => onSelect(recipe)}
      >
        <div className="recipe-card-top" style={{ width: "100%" }}>
          <span className="recipe-book-meta">
            <span
              className="book-dot"
              style={{ backgroundColor: book?.cover_accent || "#1F4E3D" }}
            />
            {recipe.book_title} · {recipe.section}
          </span>
          <span className="page-tag">p. {recipe.page}</span>
        </div>

        <h3 className="recipe-title">{recipe.title}</h3>

        {matchedProduce && matchedProduce.length > 0 && (
          <div className="row-wrap">
            {matchedProduce.map((item) => (
              <span key={item} className="badge badge-produce-hit">
                {item}
              </span>
            ))}
          </div>
        )}

        <div className="row-wrap">
          <BloodSugarBadge tier={recipe.blood_sugar_tier} />
          <DietaryBadge dietary={recipe.dietary} />
          {recipe.hidden_meat_caught && (
            <span className="badge badge-meat-alert">
              <AlertTriangle size={11} /> Index catch
            </span>
          )}
        </div>

        <p className="recipe-note">{recipe.blood_sugar_note}</p>
      </button>

      <div className="recipe-card-footer">
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          <span>
            {recipe.course.charAt(0).toUpperCase() + recipe.course.slice(1)} · {recipe.season}
          </span>
          {log?.rating ? (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 3,
                color: "#B87514",
                fontWeight: 600,
              }}
            >
              <Star size={12} fill="#D08A1E" stroke="#D08A1E" /> {log.rating}
            </span>
          ) : null}
          {log && log.cooked_count > 0 ? <span>Cooked {log.cooked_count}×</span> : null}
        </span>

        {onToggleThisWeek && (
          <button
            type="button"
            id={`save-week-${recipe.id}`}
            className={`week-toggle ${isSavedThisWeek ? "saved" : ""}`}
            onClick={() => onToggleThisWeek(recipe.id)}
            aria-pressed={isSavedThisWeek}
          >
            {isSavedThisWeek ? <BookmarkCheck size={13} /> : <BookmarkPlus size={13} />}
            {isSavedThisWeek ? "This Week" : "Cook This Week"}
          </button>
        )}
      </div>
    </article>
  );
}
