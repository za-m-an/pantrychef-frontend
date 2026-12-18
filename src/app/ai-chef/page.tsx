'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, Edit3, Network, Sparkles } from 'lucide-react';
import { daysUntil } from '@/lib/shopping-math';

interface PantryItem {
  id: number;
  name: string;
  quantity: number;
  unit: string;
  expiryDate: string;
}

interface GeneratedResult {
  recipe: {
    id: number;
    title: string;
    description: string;
    cuisine: string;
    prepTimeMins: number;
    cookTimeMins: number;
    servings: number;
    steps: string[];
    ingredients: { name: string; quantity: number; unit: string }[];
  };
  generationMeta: { mode: string; provider: string; model: string };
  graphContext: {
    synergyPairs?: { source: string; target: string; weight: number; rationale: string }[];
    substitutions?: { missing: string; substituteFromPantry: string; rationale: string }[];
    recommendedTechniques?: string[];
    cuisineArchetype?: string;
  };
}

export default function AiChefPage() {
  const [pantry, setPantry] = useState<PantryItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [cuisine, setCuisine] = useState('Any');
  const [dietary, setDietary] = useState('None');
  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState<GeneratedResult | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/pantry', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        const items: PantryItem[] = d.items || [];
        setPantry(items);
        const expiring = items
          .filter((i) => {
            const days = daysUntil(i.expiryDate);
            return days >= 0 && days <= 3;
          })
          .map((i) => i.id);
        setSelectedIds(expiring.length > 0 ? expiring.slice(0, 4) : items.slice(0, 3).map((i) => i.id));
      });
  }, []);

  function toggleItem(id: number) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function handleGenerate() {
    if (selectedIds.length === 0) return;
    setGenerating(true);
    setError('');
    try {
      const res = await fetch('/api/ai/generate-recipe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pantryItemIds: selectedIds,
          cuisine,
          dietary,
          maxMinutes: 40,
          servings: 4,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Generation failed');
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate recipe');
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">AI GraphRAG Chef</h1>
        <p className="text-sm text-[#526358]">
          Select pantry items to traverse our Culinary Knowledge Graph and generate a saved, editable recipe.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 rounded-2xl border border-[#DCE3DC] bg-white p-5 lg:col-span-1">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">1. Select Ingredients</h2>
            <span className="text-xs text-[#526358]">{selectedIds.length} selected</span>
          </div>
          <div className="max-h-80 space-y-1.5 overflow-y-auto pr-1">
            {pantry.map((item) => {
              const checked = selectedIds.includes(item.id);
              const d = daysUntil(item.expiryDate);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleItem(item.id)}
                  className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-sm transition ${
                    checked
                      ? 'border-[#1F6E43] bg-emerald-50 font-medium'
                      : 'border-[#DCE3DC] bg-white hover:bg-[#FAF9F5]'
                  }`}
                >
                  <span>{item.name}</span>
                  <span className="flex items-center gap-1.5 text-xs">
                    {d >= 0 && d <= 3 && (
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-amber-900">
                        {d}d
                      </span>
                    )}
                    {checked && <Check className="h-4 w-4 text-[#1F6E43]" />}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2">
            <select
              value={cuisine}
              onChange={(e) => setCuisine(e.target.value)}
              className="rounded-lg border border-[#DCE3DC] bg-white px-2.5 py-2 text-sm"
            >
              <option value="Any">Any Cuisine</option>
              <option value="Mediterranean">Mediterranean</option>
              <option value="East Asian">East Asian</option>
              <option value="Italian">Italian</option>
            </select>
            <select
              value={dietary}
              onChange={(e) => setDietary(e.target.value)}
              className="rounded-lg border border-[#DCE3DC] bg-white px-2.5 py-2 text-sm"
            >
              <option value="None">No Restriction</option>
              <option value="Vegetarian">Vegetarian</option>
              <option value="Gluten-Free">Gluten-Free</option>
            </select>
          </div>

          <button
            onClick={handleGenerate}
            disabled={generating || selectedIds.length === 0}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1F6E43] px-4 py-3 text-sm font-semibold text-white hover:bg-[#175432] disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" />
            {generating ? 'Traversing GraphRAG...' : 'Generate & Save Recipe'}
          </button>
          {error && <p className="text-xs text-red-600">{error}</p>}
        </div>

        <div className="lg:col-span-2">
          {result ? (
            <div className="space-y-5 rounded-2xl border border-[#DCE3DC] bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-[#1F6E43]">
                  Saved to Recipes · {result.generationMeta.provider}/{result.generationMeta.model}
                </span>
                <Link
                  href={`/recipes/${result.recipe.id}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F6E43] px-4 py-2 text-sm font-semibold text-white hover:bg-[#175432]"
                >
                  <Edit3 className="h-4 w-4" />
                  Open & Edit Recipe
                </Link>
              </div>

              <div>
                <h2 className="font-display text-2xl font-bold">{result.recipe.title}</h2>
                <p className="mt-1 text-sm text-[#526358]">{result.recipe.description}</p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <h3 className="font-semibold">Ingredients</h3>
                  <ul className="mt-2 space-y-1 text-sm text-[#526358]">
                    {result.recipe.ingredients.map((ing, i) => (
                      <li key={i}>
                        • {ing.name} ({ing.quantity} {ing.unit})
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="font-semibold">Steps</h3>
                  <ol className="mt-2 space-y-1.5 text-sm text-[#526358]">
                    {result.recipe.steps.map((s, i) => (
                      <li key={i}>
                        {i + 1}. {s}
                      </li>
                    ))}
                  </ol>
                </div>
              </div>

              {result.graphContext && (
                <div className="rounded-xl border border-[#DCE3DC] bg-[#FAF9F5] p-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#16231B]">
                    <Network className="h-4 w-4 text-[#1F6E43]" />
                    Culinary Knowledge Graph Subgraph
                  </div>
                  <p className="mt-1 text-xs text-[#526358]">
                    Archetype: {result.graphContext.cuisineArchetype || 'Balanced'} · Techniques:{' '}
                    {(result.graphContext.recommendedTechniques || []).join(', ') || 'Pan-Sear'}
                  </p>
                  {result.graphContext.synergyPairs && result.graphContext.synergyPairs.length > 0 && (
                    <ul className="mt-2 space-y-1 text-xs text-[#526358]">
                      {result.graphContext.synergyPairs.slice(0, 3).map((pair, idx) => (
                        <li key={idx}>
                          {pair.source} ↔ {pair.target} ({pair.weight}): {pair.rationale}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="flex h-full min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#DCE3DC] bg-white p-8 text-center">
              <Sparkles className="h-8 w-8 text-[#1F6E43]" />
              <h3 className="mt-3 font-display text-xl font-bold">Ready to Cook From Your Pantry</h3>
              <p className="mt-1 max-w-md text-sm text-[#526358]">
                Pick ingredients on the left (expiring items are pre-selected) and click Generate. Your new recipe is saved automatically so you can edit it anytime.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
