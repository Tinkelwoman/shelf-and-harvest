"use client";

import { BookOpen, Plus } from "lucide-react";
import type { Book, Recipe } from "@/lib/types";

interface BookshelfViewProps {
  books: Book[];
  recipes: Recipe[];
  onBrowseBook: (bookId: string) => void;
  onGoToScanner: () => void;
}

export default function BookshelfView({
  books,
  recipes,
  onBrowseBook,
  onGoToScanner,
}: BookshelfViewProps) {
  return (
    <div className="stack-lg">
      <div className="row-between">
        <div>
          <h1 className="page-heading">Your Cookbook Shelf</h1>
          <p className="page-lead" style={{ marginBottom: 0 }}>
            {books.length} indexed {books.length === 1 ? "cookbook" : "cookbooks"} ·{" "}
            {recipes.length} recipes searchable across your kitchen.
          </p>
        </div>

        <button type="button" className="btn btn-primary" onClick={onGoToScanner}>
          <Plus size={16} /> Add Book
        </button>
      </div>

      <div className="book-grid">
        {books.map((book) => {
          const bookRecipes = recipes.filter((r) => r.book_id === book.id);
          const pescetarianCount = bookRecipes.filter(
            (r) => r.dietary !== "exclude" && r.dietary !== "verify"
          ).length;
          const seafoodCount = bookRecipes.filter((r) => r.dietary === "seafood").length;
          const everydayCount = bookRecipes.filter(
            (r) => r.blood_sugar_tier === "everyday" && r.dietary !== "exclude"
          ).length;
          const hiddenCaught = bookRecipes.filter((r) => r.hidden_meat_caught).length;

          return (
            <article key={book.id} className="book-card">
              <div className="book-spine" style={{ backgroundColor: book.cover_accent }} />
              <div className="book-body">
                <div>
                  <h2
                    style={{
                      fontFamily: "var(--font-serif), Georgia, serif",
                      fontSize: 21,
                      margin: "0 0 4px",
                      lineHeight: 1.2,
                    }}
                  >
                    {book.title}
                  </h2>
                  <div style={{ fontSize: 13.5, color: "var(--ink-muted)" }}>
                    {book.author}
                    {book.year ? ` · ${book.year}` : ""}
                    {book.isbn13 ? ` · ISBN ${book.isbn13}` : ""}
                  </div>
                </div>

                <div className="stat-row">
                  <span>
                    <strong>{bookRecipes.length}</strong> recipes
                  </span>
                  <span>
                    <strong>{pescetarianCount}</strong> pescetarian/adaptable
                  </span>
                  <span>
                    <strong>{seafoodCount}</strong> seafood
                  </span>
                  <span>
                    <strong>{everydayCount}</strong> Everyday blood-sugar
                  </span>
                </div>

                {hiddenCaught > 0 && (
                  <div className="disclaimer">
                    Index caught <strong>{hiddenCaught}</strong> hidden meat/broth{" "}
                    {hiddenCaught === 1 ? "recipe" : "recipes"} automatically.
                  </div>
                )}

                <div style={{ marginTop: "auto", paddingTop: 6 }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onBrowseBook(book.id)}
                  >
                    <BookOpen size={14} /> Browse {book.short_title}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
