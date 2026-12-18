'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Clock, Flag, Plus, Sparkles, Utensils } from 'lucide-react';

interface RecipeSummary {
  id: number;
  title: string;
  description: string;
  cuisine: string;
  prepTimeMins: number;
  cookTimeMins: number;
  servings: number;
  tags: string[];
  isAiGenerated: boolean;
  isFlagged: boolean;
  ingredients: { id: number; name: string }[];
}

export default function RecipesPage() {
  const [recipes, setRecipes] = useState<RecipeSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [flaggingId, setFlaggingId] = useState<number | null>(null);
  const [flagReason, setFlagReason] = useState('');

  async function load() {
    setLoading(true);
    const res = await fetch('/api/recipes', { cache: 'no-store' });
    const data = await res.json();
    setRecipes(data.recipes || []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function submitFlag(e: React.FormEvent) {
    e.preventDefault();
    if (!flaggingId || !flagReason.trim()) return;
    await fetch(`/api/recipes/${flaggingId}/flag`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: flagReason.trim() }),
    });
    setFlaggingId(null);
    setFlagReason('');
    await load();
  }

  const filtered = recipes.filter(
    (r) =>
      r.title.toLowerCase().includes(search.toLowerCase()) ||
      r.cuisine.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Saved Recipes</h1>
          <p className="text-sm text-[#526358]">
            Browse, edit, or flag recipes. AI-generated recipes are saved right here.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/ai-chef"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F6E43] px-4 py-2 text-sm font-semibold text-white hover:bg-[#175432]"
          >
            <Sparkles className="h-4 w-4" />
            AI Recipe Generator
          </Link>
        </div>
      </div>

      <input
        type="search"
        placeholder="Search by recipe title or cuisine..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full rounded-xl border border-[#DCE3DC] bg-white px-4 py-2.5 text-sm sm:max-w-md"
      />

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-44 animate-pulse rounded-2xl bg-[#DCE3DC]/50" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((recipe) => (
            <div
              key={recipe.id}
              className="flex flex-col justify-between rounded-2xl border border-[#DCE3DC] bg-white p-5"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-[#526358]">
                  <span className="font-medium">{recipe.cuisine}</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {recipe.prepTimeMins + recipe.cookTimeMins}m
                  </span>
                </div>
                <Link href={`/recipes/${recipe.id}`}>
                  <h2 className="mt-2 font-display text-lg font-bold text-[#16231B] hover:text-[#1F6E43]">
                    {recipe.title}
                  </h2>
                </Link>
                <p className="mt-1 line-clamp-2 text-sm text-[#526358]">{recipe.description}</p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#DCE3DC]/60 pt-3">
                <div className="flex items-center gap-2 text-xs text-[#526358]">
                  <Utensils className="h-3.5 w-3.5" />
                  <span>{recipe.ingredients?.length ?? 0} ingredients</span>
                  {recipe.isAiGenerated && (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-semibold text-[#1F6E43]">
                      AI
                    </span>
                  )}
                </div>
                <button
                  onClick={() => setFlaggingId(recipe.id)}
                  className="inline-flex items-center gap-1 text-xs text-[#526358] hover:text-amber-700"
                  title="Flag recipe for admin review"
                >
                  <Flag className="h-3.5 w-3.5" />
                  {recipe.isFlagged ? 'Flagged' : 'Flag'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {flaggingId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={submitFlag}
            className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl"
          >
            <h3 className="font-display text-xl font-bold">Flag Recipe for Review</h3>
            <textarea
              required
              rows={3}
              placeholder="Describe the issue (e.g. unclear cook time or ingredient ratio)..."
              value={flagReason}
              onChange={(e) => setFlagReason(e.target.value)}
              className="w-full rounded-lg border border-[#DCE3DC] p-3 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setFlaggingId(null)}
                className="rounded-lg border border-[#DCE3DC] px-4 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white"
              >
                Submit Flag
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
