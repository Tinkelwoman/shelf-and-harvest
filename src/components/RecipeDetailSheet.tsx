"use client";

import { useRef, useState } from "react";
import {
  AlertTriangle,
  BookmarkCheck,
  BookmarkPlus,
  BookOpen,
  Camera,
  Check,
  Loader2,
  Star,
  X,
} from "lucide-react";
import type { Book, CookingLog, GlucoseResponse, Recipe } from "@/lib/types";
import { BloodSugarBadge, DietaryBadge } from "./RecipeCard";

interface RecipeDetailSheetProps {
  recipe: Recipe;
  book?: Book;
  log?: CookingLog;
  isSavedThisWeek: boolean;
  onToggleThisWeek: (recipeId: string) => void;
  onClose: () => void;
  onSaveLog: (log: CookingLog) => Promise<void>;
  onRecipeUpgraded: (updated: Recipe) => void;
}

const GLUCOSE_OPTIONS: Array<{ value: Exclude<GlucoseResponse, null>; label: string }> = [
  { value: "steady", label: "Steady response" },
  { value: "okay_with_tweak", label: "Good with swap" },
  { value: "spiky", label: "Watch portion" },
];

export default function RecipeDetailSheet({
  recipe,
  book,
  log,
  isSavedThisWeek,
  onToggleThisWeek,
  onClose,
  onSaveLog,
  onRecipeUpgraded,
}: RecipeDetailSheetProps) {
  const [rating, setRating] = useState<number | null>(log?.rating ?? null);
  const [cookedCount, setCookedCount] = useState<number>(log?.cooked_count ?? 0);
  const [lastCooked, setLastCooked] = useState<string | null>(log?.last_cooked ?? null);
  const [glucoseResponse, setGlucoseResponse] = useState<GlucoseResponse>(
    log?.glucose_response ?? null
  );
  const [notes, setNotes] = useState<string>(log?.notes ?? "");
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  const [upgrading, setUpgrading] = useState(false);
  const [upgradeMessage, setUpgradeMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const persistLog = async (overrides?: Partial<CookingLog>) => {
    setSaving(true);
    const nextLog: CookingLog = {
      recipe_id: recipe.id,
      cooked_count: overrides?.cooked_count ?? cookedCount,
      last_cooked: overrides?.last_cooked !== undefined ? overrides.last_cooked : lastCooked,
      rating: overrides?.rating !== undefined ? overrides.rating : rating,
      glucose_response:
        overrides?.glucose_response !== undefined ? overrides.glucose_response : glucoseResponse,
      notes: overrides?.notes !== undefined ? overrides.notes : notes,
    };
    await onSaveLog(nextLog);
    setSaving(false);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  const handleMarkCooked = async () => {
    const nextCount = cookedCount + 1;
    const now = new Date().toISOString();
    setCookedCount(nextCount);
    setLastCooked(now);
    await persistLog({ cooked_count: nextCount, last_cooked: now });
  };

  const handleUpgradePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUpgrading(true);
    setUpgradeMessage(null);

    try {
      const form = new FormData();
      form.append("recipeId", recipe.id);
      form.append("recipeTitle", recipe.title);
      form.append("photo", file);

      const res = await fetch("/api/upgrade-recipe", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) {
        setUpgradeMessage(data.error || "Could not analyze recipe page.");
      } else {
        onRecipeUpgraded({
          ...recipe,
          ingredients: data.ingredients || recipe.ingredients,
          csa_produce: data.csa_produce || recipe.csa_produce,
          full_ingredients_text: data.full_ingredients_text,
          dietary: data.dietary || recipe.dietary,
          dietary_note: data.dietary_note ?? recipe.dietary_note,
          blood_sugar_tier: data.blood_sugar_tier || recipe.blood_sugar_tier,
          blood_sugar_note: data.blood_sugar_note || recipe.blood_sugar_note,
          source_detail: "full_page",
        });
        setUpgradeMessage("Upgraded with exact ingredients and tailored blood-sugar notes!");
      }
    } catch {
      setUpgradeMessage("Network error while analyzing recipe photo.");
    } finally {
      setUpgrading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div
      className="sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={recipe.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="sheet-panel stack-md">
        <div className="row-between" style={{ alignItems: "flex-start" }}>
          <div className="stack-sm" style={{ gap: 4 }}>
            <span className="recipe-book-meta">
              <span
                className="book-dot"
                style={{ backgroundColor: book?.cover_accent || "#1F4E3D" }}
              />
              {book?.title || recipe.book_title}
            </span>
            <h2
              style={{
                fontFamily: "var(--font-serif), Georgia, serif",
                fontSize: 24,
                lineHeight: 1.2,
                letterSpacing: "-0.02em",
                margin: 0,
              }}
            >
              {recipe.title}
            </h2>
          </div>

          <button
            type="button"
            id="close-recipe-detail"
            className="btn btn-ghost"
            onClick={onClose}
            aria-label="Close recipe details"
          >
            <X size={20} />
          </button>
        </div>

        {/* Save to Cook This Week Bar */}
        <div className="row-wrap">
          <button
            type="button"
            id="detail-save-week-btn"
            className={`btn ${isSavedThisWeek ? "btn-primary" : "btn-secondary"}`}
            style={{ width: "100%" }}
            onClick={() => onToggleThisWeek(recipe.id)}
            aria-pressed={isSavedThisWeek}
          >
            {isSavedThisWeek ? <BookmarkCheck size={17} /> : <BookmarkPlus size={17} />}
            {isSavedThisWeek ? "Saved to Cook This Week ✓" : "Save to Cook This Week"}
          </button>
        </div>

        {/* Location Bar */}
        <div
          className="row-between"
          style={{
            background: "var(--paper)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-md)",
            padding: "12px 14px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <BookOpen size={18} color="var(--forest)" />
            <div>
              <div style={{ fontWeight: 700, fontSize: 15 }}>
                Page {recipe.page}
                {recipe.page_confidence === "low_glare" ? " (check glare)" : ""}
              </div>
              <div style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>
                {recipe.section} · {recipe.season} · {recipe.course}
              </div>
            </div>
          </div>

          <div className="row-wrap">
            <BloodSugarBadge tier={recipe.blood_sugar_tier} />
            <DietaryBadge dietary={recipe.dietary} />
          </div>
        </div>

        {/* Dietary / Hidden Meat Catch Callout */}
        {recipe.dietary_note && (
          <div
            className={`callout ${
              recipe.hidden_meat_caught || recipe.dietary === "exclude"
                ? "callout-terracotta"
                : "callout-ochre"
            }`}
          >
            <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
              <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>
                  {recipe.hidden_meat_caught
                    ? "Hidden ingredient caught in Index: "
                    : "Pescetarian note: "}
                </strong>
                {recipe.dietary_note}
              </div>
            </div>
          </div>
        )}

        {/* Blood-Sugar Guidance */}
        <div
          className={`callout ${
            recipe.blood_sugar_tier === "everyday" ? "callout-sage" : "callout-ochre"
          }`}
        >
          <strong>Blood-Sugar Kitchen Guide: </strong>
          {recipe.blood_sugar_note}
          <p className="disclaimer" style={{ marginTop: 6 }}>
            Culinary guide focused on fiber, protein, healthy fats &amp; lower refined carbs—not
            medical advice.
          </p>
        </div>

        {/* Produce & Ingredients */}
        <div className="stack-sm">
          <div className="section-label" style={{ marginBottom: 2 }}>
            CSA Produce &amp; Indexed Ingredients
          </div>
          <div className="row-wrap">
            {recipe.csa_produce.map((p) => (
              <span key={`csa-${p}`} className="badge badge-produce-hit">
                {p}
              </span>
            ))}
            {recipe.ingredients
              .filter((i) => !recipe.csa_produce.includes(i))
              .map((i) => (
                <span key={`ing-${i}`} className="badge badge-veg">
                  {i}
                </span>
              ))}
          </div>
        </div>

        {/* Optional Upgraded Full Ingredient List */}
        {recipe.full_ingredients_text && (
          <div
            style={{
              background: "var(--paper)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-md)",
              padding: "12px 14px",
              whiteSpace: "pre-line",
              fontSize: 13.5,
            }}
          >
            <div className="section-label">Full Ingredient List (from recipe photo)</div>
            {recipe.full_ingredients_text}
          </div>
        )}

        {/* Snap Full Recipe Page Upgrade */}
        <div className="row-between" style={{ paddingTop: 4 }}>
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 600 }}>Cooking this tonight?</div>
            <div style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>
              Snap the recipe page to extract exact ingredients &amp; deeper swap tips.
            </div>
          </div>
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              style={{ display: "none" }}
              onChange={handleUpgradePhoto}
            />
            <button
              type="button"
              id="upgrade-recipe-photo-btn"
              className="btn btn-secondary btn-sm"
              disabled={upgrading}
              onClick={() => fileInputRef.current?.click()}
            >
              {upgrading ? <Loader2 size={14} /> : <Camera size={14} />}
              {upgrading ? "Analyzing..." : "Snap Page"}
            </button>
          </div>
        </div>

        {upgradeMessage && <div className="callout callout-ochre">{upgradeMessage}</div>}

        {/* Kitchen Log & Personal Notes */}
        <div
          className="stack-sm"
          style={{
            borderTop: "1px solid var(--border)",
            paddingTop: 16,
          }}
        >
          <div className="row-between">
            <span className="section-label" style={{ margin: 0 }}>
              Our Kitchen Log &amp; Tweaks
            </span>
            <button
              type="button"
              id="mark-cooked-btn"
              className="btn btn-primary btn-sm"
              onClick={handleMarkCooked}
            >
              <Check size={14} />
              {cookedCount > 0 ? `Cooked ${cookedCount}× (+1)` : "Mark Cooked"}
            </button>
          </div>

          <div className="row-between">
            <div className="stars" aria-label="Star rating">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  className={`star-btn ${(rating || 0) >= n ? "filled" : ""}`}
                  onClick={() => {
                    setRating(n);
                    persistLog({ rating: n });
                  }}
                  aria-label={`Rate ${n} stars`}
                >
                  <Star size={20} fill={(rating || 0) >= n ? "#D08A1E" : "none"} />
                </button>
              ))}
            </div>

            <div className="row-wrap">
              {GLUCOSE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`chip ${glucoseResponse === opt.value ? "selected" : ""}`}
                  style={{ fontSize: 12, padding: "4px 10px" }}
                  onClick={() => {
                    const next = glucoseResponse === opt.value ? null : opt.value;
                    setGlucoseResponse(next);
                    persistLog({ glucose_response: next });
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <textarea
            id="recipe-personal-notes"
            className="textarea-field"
            placeholder="Save personal tweaks (e.g., 'Swapped white rice for farro, added roasted salmon — great steady energy!')"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />

          <div className="row-between">
            <span className="disclaimer">
              {lastCooked
                ? `Last cooked ${new Date(lastCooked).toLocaleDateString()}`
                : "Not logged yet"}
            </span>
            <button
              type="button"
              id="save-notes-btn"
              className="btn btn-secondary btn-sm"
              disabled={saving}
              onClick={() => persistLog()}
            >
              {savedToast ? "Saved!" : saving ? "Saving..." : "Save Notes"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
