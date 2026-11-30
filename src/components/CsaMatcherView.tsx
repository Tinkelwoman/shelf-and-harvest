"use client";

import { useMemo, useRef, useState } from "react";
import { Camera, Loader2, Sparkles, X } from "lucide-react";
import {
  matchRecipesToCsa,
  parseCsaText,
  POPULAR_CSA_CHIPS,
  SEASONAL_CSA_PRESETS,
} from "@/lib/produce";
import type { Book, CookingLog, Recipe } from "@/lib/types";
import RecipeCard from "./RecipeCard";

interface CsaMatcherViewProps {
  books: Book[];
  recipes: Recipe[];
  logs: Record<string, CookingLog>;
  csaItems: string[];
  savedThisWeek: string[];
  onToggleThisWeek: (recipeId: string) => void;
  onChangeCsaItems: (items: string[]) => void;
  onSelectRecipe: (recipe: Recipe) => void;
  onOpenPlanner: () => void;
}

export default function CsaMatcherView({
  books,
  recipes,
  logs,
  csaItems,
  savedThisWeek,
  onToggleThisWeek,
  onChangeCsaItems,
  onSelectRecipe,
  onOpenPlanner,
}: CsaMatcherViewProps) {
  const [rawInput, setRawInput] = useState("");
  const [bloodSugarFilter, setBloodSugarFilter] = useState<
    "everyday" | "everyday_or_tweaks" | "all"
  >("everyday_or_tweaks");
  const [includeAdaptable, setIncludeAdaptable] = useState(true);
  const [seafoodOnly, setSeafoodOnly] = useState(false);
  const [includeDessertsAndStaples, setIncludeDessertsAndStaples] = useState(false);
  const [scanningPhoto, setScanningPhoto] = useState(false);
  const [photoNotice, setPhotoNotice] = useState<string | null>(null);
  const [showAllChips, setShowAllChips] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const bookMap = useMemo(() => new Map(books.map((b) => [b.id, b])), [books]);

  const toggleItem = (item: string) => {
    if (csaItems.includes(item)) {
      onChangeCsaItems(csaItems.filter((i) => i !== item));
    } else {
      onChangeCsaItems([...csaItems, item]);
    }
  };

  const handleParseText = () => {
    if (!rawInput.trim()) return;
    const parsed = parseCsaText(rawInput);
    if (parsed.length > 0) {
      onChangeCsaItems(Array.from(new Set([...csaItems, ...parsed])));
      setRawInput("");
      setPhotoNotice(null);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setScanningPhoto(true);
    setPhotoNotice(null);

    try {
      const form = new FormData();
      form.append("photo", file);
      const res = await fetch("/api/scan-csa", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) {
        setPhotoNotice(data.error || "Could not scan CSA photo.");
      } else if (Array.isArray(data.items) && data.items.length > 0) {
        onChangeCsaItems(Array.from(new Set([...csaItems, ...data.items])));
        setPhotoNotice(
          data.rawSummary
            ? `Added from photo: ${data.rawSummary}`
            : `Added ${data.items.length} produce items from photo.`
        );
      }
    } catch {
      setPhotoNotice("Network error while scanning CSA photo.");
    } finally {
      setScanningPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const matches = useMemo(
    () =>
      matchRecipesToCsa(recipes, csaItems, {
        includeAdaptable,
        bloodSugarFilter,
        seafoodOnly,
        includeDessertsAndStaples,
      }),
    [recipes, csaItems, includeAdaptable, bloodSugarFilter, seafoodOnly, includeDessertsAndStaples]
  );

  const visibleChips = showAllChips ? POPULAR_CSA_CHIPS : POPULAR_CSA_CHIPS.slice(0, 14);

  return (
    <div className="stack-lg">
      <div>
        <h1 className="page-heading">What&apos;s in this week&apos;s CSA box?</h1>
        <p className="page-lead">
          Paste your farm newsletter, snap a photo, or tap produce below to find blood-sugar-friendly
          pescetarian recipes across your cookbooks—complete with exact page numbers.
        </p>
      </div>

      {/* CSA Box Input Panel */}
      <section className="panel stack-md" aria-label="CSA produce selector">
        {/* Quick seasonal box presets */}
        <div className="stack-sm" style={{ gap: 6 }}>
          <div className="section-label" style={{ margin: 0 }}>
            Quick Seasonal Box Presets
          </div>
          <div className="chip-strip">
            {SEASONAL_CSA_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                id={`preset-${preset.id}`}
                className="chip preset"
                onClick={() => onChangeCsaItems(preset.items)}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Paste or Snap CSA list */}
        <div className="stack-sm">
          <textarea
            id="csa-text-input"
            className="textarea-field"
            placeholder="Paste your CSA list or type items (e.g., 'lacinato kale, hakurei turnips, delicata squash, celeriac, scallions')..."
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleParseText();
              }
            }}
          />

          <div className="row-between">
            <div className="row-wrap">
              <button
                type="button"
                id="parse-csa-btn"
                className="btn btn-primary btn-sm"
                onClick={handleParseText}
                disabled={!rawInput.trim()}
              >
                Add to Box
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                style={{ display: "none" }}
                onChange={handlePhotoUpload}
              />
              <button
                type="button"
                id="snap-csa-btn"
                className="btn btn-secondary btn-sm"
                disabled={scanningPhoto}
                onClick={() => fileInputRef.current?.click()}
              >
                {scanningPhoto ? <Loader2 size={14} /> : <Camera size={14} />}
                {scanningPhoto ? "Reading box..." : "Snap CSA Photo"}
              </button>
            </div>

            {csaItems.length > 0 && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onChangeCsaItems([])}
              >
                Clear box
              </button>
            )}
          </div>
        </div>

        {photoNotice && <div className="callout callout-ochre">{photoNotice}</div>}

        {/* Active Box Chips */}
        {csaItems.length > 0 && (
          <div className="stack-sm" style={{ gap: 6 }}>
            <div className="row-between">
              <span className="section-label" style={{ margin: 0 }}>
                Your Active Box ({csaItems.length} items)
              </span>
              <button
                type="button"
                id="plan-from-box-btn"
                className="btn btn-secondary btn-sm"
                onClick={onOpenPlanner}
              >
                <Sparkles size={14} /> Plan 4 Dinners from Box
              </button>
            </div>
            <div className="row-wrap">
              {csaItems.map((item) => (
                <button
                  key={item}
                  type="button"
                  className="chip selected"
                  onClick={() => toggleItem(item)}
                  aria-label={`Remove ${item}`}
                >
                  {item}
                  <X size={13} />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Tap-to-add popular CSA items */}
        <div className="stack-sm" style={{ gap: 6 }}>
          <div className="row-between">
            <span className="section-label" style={{ margin: 0 }}>
              Tap to Toggle Produce
            </span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setShowAllChips((s) => !s)}
            >
              {showAllChips ? "Show fewer" : `Show all (${POPULAR_CSA_CHIPS.length})`}
            </button>
          </div>
          <div className="row-wrap">
            {visibleChips.map((item) => {
              const isSelected = csaItems.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  className={`chip ${isSelected ? "selected" : ""}`}
                  onClick={() => toggleItem(item)}
                >
                  {item}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Filter Bar */}
      <div className="row-between">
        <div>
          <strong style={{ fontSize: 16 }}>
            {matches.length} {matches.length === 1 ? "recipe" : "recipes"} matched
          </strong>
          {csaItems.length > 0 && (
            <span style={{ fontSize: 13, color: "var(--ink-muted)", marginLeft: 8 }}>
              ranked by CSA overlap &amp; blood-sugar fit
            </span>
          )}
        </div>

        <div className="chip-strip">
          <button
            type="button"
            className={`chip ${bloodSugarFilter === "everyday" ? "selected" : ""}`}
            onClick={() =>
              setBloodSugarFilter(bloodSugarFilter === "everyday" ? "everyday_or_tweaks" : "everyday")
            }
          >
            Everyday Only
          </button>
          <button
            type="button"
            className={`chip ${seafoodOnly ? "selected" : ""}`}
            onClick={() => setSeafoodOnly((s) => !s)}
          >
            Seafood Only
          </button>
          <button
            type="button"
            className={`chip ${includeAdaptable ? "selected" : ""}`}
            onClick={() => setIncludeAdaptable((s) => !s)}
          >
            Include Adaptable
          </button>
          <button
            type="button"
            className={`chip ${includeDessertsAndStaples ? "selected" : ""}`}
            onClick={() => setIncludeDessertsAndStaples((s) => !s)}
          >
            + Sauces &amp; Desserts
          </button>
        </div>
      </div>

      {/* Results Grid */}
      {csaItems.length === 0 ? (
        <div className="panel" style={{ textAlign: "center", padding: "36px 20px" }}>
          <p style={{ margin: "0 0 8px", fontWeight: 600 }}>Pick a seasonal preset or tap a few veggies above</p>
          <p className="disclaimer">
            Every match shows the exact cookbook, page number, blood-sugar tier, and any hidden meat
            ingredients caught in the index.
          </p>
        </div>
      ) : matches.length === 0 ? (
        <div className="panel" style={{ textAlign: "center", padding: "36px 20px" }}>
          <p style={{ margin: "0 0 8px", fontWeight: 600 }}>No exact matches under current filters</p>
          <p className="disclaimer">
            Try turning off &ldquo;Seafood Only&rdquo; or &ldquo;Everyday Only&rdquo; to see
            Easy-Tweak recipes.
          </p>
        </div>
      ) : (
        <div className="recipe-grid">
          {matches.slice(0, 60).map((m) => (
            <RecipeCard
              key={m.recipe.id}
              recipe={m.recipe}
              book={bookMap.get(m.recipe.book_id)}
              matchedProduce={m.matchedProduce}
              log={logs[m.recipe.id]}
              isSavedThisWeek={savedThisWeek.includes(m.recipe.id)}
              onToggleThisWeek={onToggleThisWeek}
              onSelect={onSelectRecipe}
            />
          ))}
        </div>
      )}
    </div>
  );
}
