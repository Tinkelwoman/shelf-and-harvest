"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BookMarked,
  CalendarHeart,
  Camera,
  Leaf,
  Search,
  Sprout,
} from "lucide-react";
import { SEASONAL_CSA_PRESETS } from "@/lib/produce";
import type { Book, CookingLog, Recipe } from "@/lib/types";
import BookScannerView from "./BookScannerView";
import BookshelfView from "./BookshelfView";
import BrowseView from "./BrowseView";
import CsaMatcherView from "./CsaMatcherView";
import PwaManager from "./PwaManager";
import RecipeDetailSheet from "./RecipeDetailSheet";
import WeeklyPlannerView from "./WeeklyPlannerView";

type TabId = "csa" | "browse" | "planner" | "scan" | "shelf";

interface CookbookAppProps {
  initialBooks: Book[];
  initialRecipes: Recipe[];
}

const STORAGE_KEYS = {
  books: "shelf-harvest-extra-books-v1",
  recipes: "shelf-harvest-extra-recipes-v1",
  logs: "shelf-harvest-logs-v1",
  csa: "shelf-harvest-active-csa-v1",
  week: "shelf-harvest-saved-week-v1",
};

const TABS: Array<{ id: TabId; label: string; shortLabel: string; icon: typeof Sprout }> = [
  { id: "csa", label: "CSA Box", shortLabel: "CSA Box", icon: Sprout },
  { id: "browse", label: "Browse", shortLabel: "Browse", icon: Search },
  { id: "planner", label: "This Week", shortLabel: "Week", icon: CalendarHeart },
  { id: "scan", label: "Add Book", shortLabel: "Scan", icon: Camera },
  { id: "shelf", label: "Bookshelf", shortLabel: "Shelf", icon: BookMarked },
];

export default function CookbookApp({
  initialBooks,
  initialRecipes,
}: CookbookAppProps) {
  const [activeTab, setActiveTab] = useState<TabId>("csa");
  const [browseBookFilter, setBrowseBookFilter] = useState<string>("all");
  const [books, setBooks] = useState<Book[]>(initialBooks);
  const [recipes, setRecipes] = useState<Recipe[]>(initialRecipes);
  const [logs, setLogs] = useState<Record<string, CookingLog>>({});
  const [csaItems, setCsaItems] = useState<string[]>(SEASONAL_CSA_PRESETS[0].items);
  const [savedThisWeek, setSavedThisWeek] = useState<string[]>([]);
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [storageMode, setStorageMode] = useState<"local" | "cloud">("local");
  const [geminiConfigured, setGeminiConfigured] = useState(false);

  // Hydrate from server (/api/books & /api/csa-state -> Supabase when configured) + localStorage fallback
  useEffect(() => {
    let active = true;

    async function hydrate() {
      try {
        const [booksRes, csaRes] = await Promise.all([
          fetch("/api/books"),
          fetch("/api/csa-state"),
        ]);
        if (booksRes.ok) {
          const data = await booksRes.json();
          if (!active) return;
          setStorageMode(data.mode === "cloud" ? "cloud" : "local");
          setGeminiConfigured(Boolean(data.geminiConfigured));

          if (data.mode === "cloud") {
            setBooks(data.books || initialBooks);
            setRecipes(data.recipes || initialRecipes);
            setLogs(data.logs || {});
            if (csaRes.ok) {
              const csaData = await csaRes.json();
              if (active && Array.isArray(csaData.active_csa)) {
                setCsaItems(csaData.active_csa);
              }
              if (active && Array.isArray(csaData.saved_this_week)) {
                setSavedThisWeek(csaData.saved_this_week);
              }
            }
            return;
          }
        }
      } catch {
        // Stay gracefully in local mode
      }

      if (!active) return;
      try {
        const savedBooks = JSON.parse(localStorage.getItem(STORAGE_KEYS.books) || "[]") as Book[];
        const savedRecipes = JSON.parse(
          localStorage.getItem(STORAGE_KEYS.recipes) || "[]"
        ) as Recipe[];
        const savedLogs = JSON.parse(localStorage.getItem(STORAGE_KEYS.logs) || "{}") as Record<
          string,
          CookingLog
        >;
        const savedCsa = JSON.parse(localStorage.getItem(STORAGE_KEYS.csa) || "null") as
          | string[]
          | null;
        const savedWeek = JSON.parse(localStorage.getItem(STORAGE_KEYS.week) || "null") as
          | string[]
          | null;

        if (savedBooks.length > 0) {
          setBooks((prev) => {
            const ids = new Set(prev.map((b) => b.id));
            return [...prev, ...savedBooks.filter((b) => !ids.has(b.id))];
          });
        }
        if (savedRecipes.length > 0) {
          setRecipes((prev) => {
            const map = new Map(prev.map((r) => [r.id, r]));
            savedRecipes.forEach((r) => map.set(r.id, r));
            return Array.from(map.values());
          });
        }
        if (Object.keys(savedLogs).length > 0) setLogs(savedLogs);
        if (Array.isArray(savedCsa)) setCsaItems(savedCsa);
        if (Array.isArray(savedWeek)) setSavedThisWeek(savedWeek);
      } catch {
        // Ignore malformed localStorage
      }
    }

    hydrate();
    return () => {
      active = false;
    };
  }, [initialBooks, initialRecipes]);

  const handleCsaChange = (items: string[]) => {
    setCsaItems(items);
    try {
      localStorage.setItem(STORAGE_KEYS.csa, JSON.stringify(items));
    } catch {
      // Ignore storage quota issues
    }
    fetch("/api/csa-state", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active_csa: items }),
    }).catch(() => {
      // Already saved locally
    });
  };

  const persistThisWeek = (next: string[]) => {
    setSavedThisWeek(next);
    try {
      localStorage.setItem(STORAGE_KEYS.week, JSON.stringify(next));
    } catch {
      // Ignore
    }
    fetch("/api/csa-state", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ saved_this_week: next }),
    }).catch(() => {
      // Already saved locally
    });
  };

  const handleToggleThisWeek = (recipeId: string) => {
    const next = savedThisWeek.includes(recipeId)
      ? savedThisWeek.filter((id) => id !== recipeId)
      : [...savedThisWeek, recipeId];
    persistThisWeek(next);
  };

  const handleClearThisWeek = () => {
    persistThisWeek([]);
  };

  const handleSaveLog = async (log: CookingLog) => {
    setLogs((prev) => {
      const next = { ...prev, [log.recipe_id]: log };
      try {
        localStorage.setItem(STORAGE_KEYS.logs, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });

    try {
      await fetch("/api/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(log),
      });
    } catch {
      // Already saved locally
    }
  };

  const handleMarkCookedQuick = async (recipeId: string) => {
    const existing = logs[recipeId];
    const nextLog: CookingLog = {
      recipe_id: recipeId,
      cooked_count: (existing?.cooked_count ?? 0) + 1,
      last_cooked: new Date().toISOString(),
      rating: existing?.rating ?? null,
      glucose_response: existing?.glucose_response ?? null,
      notes: existing?.notes ?? "",
    };
    await handleSaveLog(nextLog);
  };

  const handleSaveBook = async (newBook: Book, newRecipes: Recipe[]) => {
    setBooks((prev) => [...prev, newBook]);
    setRecipes((prev) => [...prev, ...newRecipes]);

    try {
      const existingBooks = JSON.parse(localStorage.getItem(STORAGE_KEYS.books) || "[]") as Book[];
      const existingRecipes = JSON.parse(
        localStorage.getItem(STORAGE_KEYS.recipes) || "[]"
      ) as Recipe[];
      localStorage.setItem(STORAGE_KEYS.books, JSON.stringify([...existingBooks, newBook]));
      localStorage.setItem(STORAGE_KEYS.recipes, JSON.stringify([...existingRecipes, ...newRecipes]));
    } catch {
      // Ignore
    }

    try {
      await fetch("/api/books", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ book: newBook, recipes: newRecipes }),
      });
    } catch {
      // Saved locally
    }
  };

  const handleRecipeUpgraded = (updated: Recipe) => {
    setRecipes((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    setSelectedRecipe(updated);
    try {
      const existing = JSON.parse(
        localStorage.getItem(STORAGE_KEYS.recipes) || "[]"
      ) as Recipe[];
      const map = new Map(existing.map((r) => [r.id, r]));
      map.set(updated.id, updated);
      localStorage.setItem(STORAGE_KEYS.recipes, JSON.stringify(Array.from(map.values())));
    } catch {
      // Ignore
    }
  };

  const selectedBook = useMemo(
    () => (selectedRecipe ? books.find((b) => b.id === selectedRecipe.book_id) : undefined),
    [selectedRecipe, books]
  );

  return (
    <div className="app-shell">
      <header className="top-header">
        <div className="top-header-inner">
          <div className="brand">
            <div className="brand-mark" aria-hidden="true">
              <Leaf size={18} />
            </div>
            <div>
              <p className="brand-title">Shelf &amp; Harvest</p>
              <p className="brand-subtitle">
                {books.length} books · {recipes.length} recipes
              </p>
            </div>
          </div>

          <nav className="desktop-nav" aria-label="Main navigation">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  id={`nav-${tab.id}`}
                  className={`nav-pill ${activeTab === tab.id ? "active" : ""}`}
                  onClick={() => {
                    if (tab.id !== "browse") setBrowseBookFilter("all");
                    setActiveTab(tab.id);
                  }}
                >
                  <Icon size={15} />
                  {tab.label}
                  {tab.id === "planner" && savedThisWeek.length > 0 && (
                    <span className="nav-count">{savedThisWeek.length}</span>
                  )}
                </button>
              );
            })}
          </nav>

          <span className="status-chip" title="Database sync status">
            <span className={`status-dot ${storageMode === "local" ? "local" : ""}`} />
            {storageMode === "cloud" ? "Supabase Sync" : "Local Mode"}
          </span>
        </div>
      </header>

      <PwaManager />

      <main className="main-content">
        {activeTab === "csa" && (
          <CsaMatcherView
            books={books}
            recipes={recipes}
            logs={logs}
            csaItems={csaItems}
            savedThisWeek={savedThisWeek}
            onToggleThisWeek={handleToggleThisWeek}
            onChangeCsaItems={handleCsaChange}
            onSelectRecipe={setSelectedRecipe}
            onOpenPlanner={() => setActiveTab("planner")}
          />
        )}

        {activeTab === "browse" && (
          <BrowseView
            key={browseBookFilter}
            books={books}
            recipes={recipes}
            logs={logs}
            savedThisWeek={savedThisWeek}
            onToggleThisWeek={handleToggleThisWeek}
            initialBookFilter={browseBookFilter}
            onSelectRecipe={setSelectedRecipe}
          />
        )}

        {activeTab === "planner" && (
          <WeeklyPlannerView
            books={books}
            recipes={recipes}
            logs={logs}
            csaItems={csaItems}
            savedThisWeek={savedThisWeek}
            onToggleThisWeek={handleToggleThisWeek}
            onClearThisWeek={handleClearThisWeek}
            onMarkCookedQuick={handleMarkCookedQuick}
            onSelectRecipe={setSelectedRecipe}
          />
        )}

        {activeTab === "scan" && (
          <BookScannerView
            geminiConfigured={geminiConfigured}
            onSaveBook={handleSaveBook}
          />
        )}

        {activeTab === "shelf" && (
          <BookshelfView
            books={books}
            recipes={recipes}
            onBrowseBook={(bookId) => {
              setBrowseBookFilter(bookId);
              setActiveTab("browse");
            }}
            onGoToScanner={() => setActiveTab("scan")}
          />
        )}
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav className="bottom-nav" aria-label="Mobile navigation">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              id={`mobile-nav-${tab.id}`}
              className={`bottom-tab ${activeTab === tab.id ? "active" : ""}`}
              onClick={() => {
                if (tab.id !== "browse") setBrowseBookFilter("all");
                setActiveTab(tab.id);
              }}
            >
              <Icon size={20} />
              <span>{tab.shortLabel}</span>
              {tab.id === "planner" && savedThisWeek.length > 0 && (
                <span className="bottom-tab-count">{savedThisWeek.length}</span>
              )}
            </button>
          );
        })}
      </nav>

      {selectedRecipe && (
        <RecipeDetailSheet
          recipe={selectedRecipe}
          book={selectedBook}
          log={logs[selectedRecipe.id]}
          isSavedThisWeek={savedThisWeek.includes(selectedRecipe.id)}
          onToggleThisWeek={handleToggleThisWeek}
          onClose={() => setSelectedRecipe(null)}
          onSaveLog={handleSaveLog}
          onRecipeUpgraded={handleRecipeUpgraded}
        />
      )}
    </div>
  );
}
