"use client";

import { useRef, useState } from "react";
import {
  AlertTriangle,
  BookPlus,
  Camera,
  CheckCircle2,
  Loader2,
  Trash2,
} from "lucide-react";
import type { Book, Recipe, ScannedBookDraft } from "@/lib/types";
import { BloodSugarBadge, DietaryBadge } from "./RecipeCard";

interface BookScannerViewProps {
  geminiConfigured: boolean;
  onSaveBook: (book: Book, recipes: Recipe[]) => Promise<void>;
}

const SPINE_COLORS = ["#1F4E3D", "#A64B2A", "#1D536D", "#7A4B2A", "#4A5D3F", "#8A3E4B"];

export default function BookScannerView({
  geminiConfigured,
  onSaveBook,
}: BookScannerViewProps) {
  const [isbn, setIsbn] = useState("");
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [scanning, setScanning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [draft, setDraft] = useState<ScannedBookDraft | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  const photoInputRef = useRef<HTMLInputElement>(null);

  const handlePhotoPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files || []);
    if (picked.length > 0) {
      setPhotos((prev) => [...prev, ...picked].slice(0, 14));
      setErrorMsg(null);
    }
    if (photoInputRef.current) photoInputRef.current.value = "";
  };

  const handleExtract = async () => {
    setScanning(true);
    setErrorMsg(null);
    setSavedBanner(null);

    try {
      const form = new FormData();
      if (isbn.trim()) form.append("isbn", isbn.trim());
      if (title.trim()) form.append("title", title.trim());
      if (author.trim()) form.append("author", author.trim());
      photos.forEach((file) => form.append("photos", file));

      const res = await fetch("/api/scan-book", { method: "POST", body: form });
      const data = await res.json();

      if (!res.ok) {
        if (data.isbnMeta?.title && !title) setTitle(data.isbnMeta.title);
        if (data.isbnMeta?.author && !author) setAuthor(data.isbnMeta.author);
        setErrorMsg(data.error || "Could not extract cookbook pages.");
      } else {
        setDraft(data as ScannedBookDraft);
        if (data.book?.title) setTitle(data.book.title);
        if (data.book?.author) setAuthor(data.book.author);
      }
    } catch {
      setErrorMsg("Network error while uploading photos.");
    } finally {
      setScanning(false);
    }
  };

  const removeDraftRecipe = (index: number) => {
    if (!draft) return;
    setDraft({
      ...draft,
      recipes: draft.recipes.filter((_, i) => i !== index),
    });
  };

  const updateDraftPage = (index: number, page: number) => {
    if (!draft) return;
    const next = [...draft.recipes];
    next[index] = { ...next[index], page, page_confidence: "high" };
    setDraft({ ...draft, recipes: next });
  };

  const handleConfirmSave = async () => {
    if (!draft) return;
    setSaving(true);
    const slug = (draft.book.short_title || draft.book.title)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const bookId = `book-${slug}-${Date.now().toString(36)}`;
    const accent = SPINE_COLORS[Math.floor(Math.random() * SPINE_COLORS.length)];

    const newBook: Book = {
      id: bookId,
      isbn13: draft.book.isbn13 || isbn.trim() || undefined,
      title: draft.book.title,
      short_title: draft.book.short_title || draft.book.title.split(":")[0].trim(),
      author: draft.book.author || "Unknown Author",
      publisher: draft.book.publisher,
      year: draft.book.year,
      cover_accent: accent,
      source_stage: "toc_and_index",
      recipe_count: draft.recipes.length,
    };

    const newRecipes: Recipe[] = draft.recipes.map((r, i) => ({
      id: `${slug}-${i + 1}-${Date.now().toString(36)}`,
      book_id: bookId,
      book_title: newBook.short_title,
      title: r.title,
      page: r.page,
      page_confidence: r.page_confidence,
      section: r.section,
      course: r.course,
      season: r.season,
      dietary: r.dietary,
      dietary_note: r.dietary_note,
      hidden_meat_caught: r.hidden_meat_caught,
      blood_sugar_tier: r.blood_sugar_tier,
      blood_sugar_note: r.blood_sugar_note,
      ingredients: r.ingredients,
      csa_produce: r.csa_produce,
      source_detail: "toc_and_index",
    }));

    await onSaveBook(newBook, newRecipes);
    setSaving(false);
    setSavedBanner(`Added "${newBook.title}" with ${newRecipes.length} recipes to your shelf!`);
    setDraft(null);
    setPhotos([]);
    setIsbn("");
    setTitle("");
    setAuthor("");
  };

  return (
    <div className="stack-lg">
      <div>
        <h1 className="page-heading">Add a Cookbook</h1>
        <p className="page-lead">
          Snap phone photos of a cookbook&apos;s Table of Contents and back-of-book Index (up to 14
          photos per batch). The pipeline auto-rotates pages, heals glared page numbers via the
          Index, and flags hidden meat or chicken stock.
        </p>
      </div>

      {!geminiConfigured && (
        <div className="callout callout-ochre">
          <strong>Cloud Vision Setup Needed for Live Photo Scanning:</strong> Add your free Google
          AI Studio <code>GEMINI_API_KEY</code> in Vercel Environment Variables to enable automatic
          TOC &amp; Index extraction. Free Open Library ISBN lookup works right away!
        </div>
      )}

      {savedBanner && (
        <div className="callout callout-sage" style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <CheckCircle2 size={18} />
          <strong>{savedBanner}</strong>
        </div>
      )}

      {/* Step 1 + 2 Upload Panel */}
      <section className="panel stack-md">
        <div className="section-label" style={{ margin: 0 }}>
          Step 1 · Book Details (Optional — auto-filled from ISBN or cover)
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: 10,
          }}
        >
          <input
            id="scan-isbn-input"
            className="input-field"
            placeholder="ISBN (e.g. 978-1-57965-631-7)"
            value={isbn}
            onChange={(e) => setIsbn(e.target.value)}
          />
          <input
            id="scan-title-input"
            className="input-field"
            placeholder="Book title (optional)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <input
            id="scan-author-input"
            className="input-field"
            placeholder="Author (optional)"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
          />
        </div>

        <div className="section-label" style={{ margin: "6px 0 0" }}>
          Step 2 · Snap Table of Contents &amp; Index Pages
        </div>

        <input
          ref={photoInputRef}
          type="file"
          accept="image/*"
          multiple
          style={{ display: "none" }}
          onChange={handlePhotoPick}
        />

        <div
          className="dropzone"
          role="button"
          tabIndex={0}
          onClick={() => photoInputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") photoInputRef.current?.click();
          }}
        >
          <Camera size={28} color="var(--forest)" />
          <strong style={{ fontSize: 15 }}>Tap to take or choose cookbook photos</strong>
          <span className="disclaimer">
            Include Cover/ISBN, Table of Contents, and Index pages (2–14 photos). Sideways shots are
            handled automatically.
          </span>
        </div>

        {photos.length > 0 && (
          <div className="stack-sm">
            <div className="row-between">
              <strong style={{ fontSize: 13.5 }}>{photos.length} photos queued</strong>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setPhotos([])}
              >
                Clear photos
              </button>
            </div>
            <div className="row-wrap">
              {photos.map((file, idx) => (
                <span key={`${file.name}-${idx}`} className="chip">
                  {file.name}
                  <button
                    type="button"
                    style={{ background: "none", border: "none", padding: 0, display: "inline-flex" }}
                    onClick={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label={`Remove ${file.name}`}
                  >
                    <Trash2 size={12} />
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="row-between">
          <span className="disclaimer">
            Tip: For large indexes (&gt;12 pages), scan in two quick batches (A–L, then M–Z).
          </span>
          <button
            type="button"
            id="extract-book-btn"
            className="btn btn-primary"
            disabled={scanning || (photos.length === 0 && !isbn.trim())}
            onClick={handleExtract}
          >
            {scanning ? <Loader2 size={16} /> : <BookPlus size={16} />}
            {scanning ? "Extracting & Tagging..." : "Extract Recipes"}
          </button>
        </div>

        {errorMsg && <div className="callout callout-terracotta">{errorMsg}</div>}
      </section>

      {/* Step 3 Review Draft */}
      {draft && (
        <section className="panel stack-md">
          <div className="row-between">
            <div>
              <span className="section-label">Step 3 · Review Extracted Recipes</span>
              <h2
                style={{
                  fontFamily: "var(--font-serif), Georgia, serif",
                  fontSize: 22,
                  margin: 0,
                }}
              >
                {draft.book.title}
              </h2>
              <p className="disclaimer">
                {draft.book.author} · {draft.recipes.length} recipes extracted
              </p>
            </div>

            <button
              type="button"
              id="confirm-save-book-btn"
              className="btn btn-primary"
              disabled={saving || draft.recipes.length === 0}
              onClick={handleConfirmSave}
            >
              {saving ? "Saving..." : `Save ${draft.recipes.length} Recipes`}
            </button>
          </div>

          {draft.warnings?.length > 0 && (
            <div className="callout callout-ochre">
              <strong>Double-check notes:</strong>
              <ul style={{ margin: "6px 0 0 18px", padding: 0 }}>
                {draft.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="review-list">
            {draft.recipes.map((r, idx) => (
              <div key={`${r.title}-${idx}`} className="review-row">
                <div className="row-between">
                  <strong style={{ fontSize: 14.5 }}>{r.title}</strong>
                  <div className="row-wrap">
                    <label style={{ fontSize: 12, color: "var(--ink-muted)" }}>
                      p.{" "}
                      <input
                        type="number"
                        value={r.page}
                        onChange={(e) => updateDraftPage(idx, Number(e.target.value) || 0)}
                        style={{
                          width: 56,
                          padding: "2px 6px",
                          borderRadius: 6,
                          border:
                            r.page_confidence === "low_glare"
                              ? "1.5px solid var(--terracotta)"
                              : "1px solid var(--border-strong)",
                          background: "var(--card)",
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => removeDraftRecipe(idx)}
                      aria-label={`Remove ${r.title}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div className="row-wrap">
                  <BloodSugarBadge tier={r.blood_sugar_tier} />
                  <DietaryBadge dietary={r.dietary} />
                  {r.page_confidence === "low_glare" && (
                    <span className="badge badge-meat-alert">
                      <AlertTriangle size={11} /> Check glare page #
                    </span>
                  )}
                  {r.hidden_meat_caught && (
                    <span className="badge badge-meat-alert">
                      <AlertTriangle size={11} /> Hidden meat caught
                    </span>
                  )}
                  {r.csa_produce.slice(0, 5).map((p) => (
                    <span key={p} className="badge badge-veg">
                      {p}
                    </span>
                  ))}
                </div>

                <p className="recipe-note">{r.blood_sugar_note}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
