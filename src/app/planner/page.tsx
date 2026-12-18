'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CalendarDays, Plus, ShoppingCart, Trash2 } from 'lucide-react';

interface PlanSlot {
  id: number;
  dayOfWeek: number;
  mealSlot: 'breakfast' | 'lunch' | 'dinner';
  recipeId: number;
  servings: number;
  recipeTitle: string;
  recipeCuisine: string;
}

interface RecipeOption {
  id: number;
  title: string;
  servings: number;
}

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const SLOTS: ('breakfast' | 'lunch' | 'dinner')[] = ['breakfast', 'lunch', 'dinner'];

export default function PlannerPage() {
  const [plans, setPlans] = useState<PlanSlot[]>([]);
  const [recipes, setRecipes] = useState<RecipeOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState(0);
  const [selectedSlot, setSelectedSlot] = useState<'breakfast' | 'lunch' | 'dinner'>('dinner');
  const [selectedRecipeId, setSelectedRecipeId] = useState<number>(0);

  async function load() {
    setLoading(true);
    const [pRes, rRes] = await Promise.all([
      fetch('/api/planner', { cache: 'no-store' }),
      fetch('/api/recipes', { cache: 'no-store' }),
    ]);
    const pData = await pRes.json();
    const rData = await rRes.json();
    setPlans(pData.plans || []);
    const list = rData.recipes || [];
    setRecipes(list);
    if (list.length > 0 && selectedRecipeId === 0) {
      setSelectedRecipeId(list[0].id);
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleAssign(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedRecipeId) return;
    await fetch('/api/planner', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        dayOfWeek: selectedDay,
        mealSlot: selectedSlot,
        recipeId: selectedRecipeId,
        servings: 4,
      }),
    });
    await load();
  }

  async function handleRemove(id: number) {
    await fetch(`/api/planner?id=${id}`, { method: 'DELETE' });
    setPlans((prev) => prev.filter((p) => p.id !== id));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Weekly Meal Planner</h1>
          <p className="text-sm text-[#526358]">
            Plan your 7-day menu. Your shopping list updates automatically from this grid.
          </p>
        </div>
        <Link
          href="/shopping-list"
          className="inline-flex items-center gap-2 rounded-xl bg-[#1F6E43] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#175432]"
        >
          <ShoppingCart className="h-4 w-4" />
          View Auto Shopping List
        </Link>
      </div>

      {/* Assign Meal Form */}
      <form
        onSubmit={handleAssign}
        className="grid gap-3 rounded-2xl border border-[#DCE3DC] bg-white p-5 sm:grid-cols-4"
      >
        <select
          value={selectedDay}
          onChange={(e) => setSelectedDay(Number(e.target.value))}
          className="rounded-lg border border-[#DCE3DC] bg-white px-3 py-2 text-sm"
        >
          {DAYS.map((d, idx) => (
            <option key={d} value={idx}>{d}</option>
          ))}
        </select>
        <select
          value={selectedSlot}
          onChange={(e) => setSelectedSlot(e.target.value as 'breakfast' | 'lunch' | 'dinner')}
          className="rounded-lg border border-[#DCE3DC] bg-white px-3 py-2 text-sm capitalize"
        >
          {SLOTS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          value={selectedRecipeId}
          onChange={(e) => setSelectedRecipeId(Number(e.target.value))}
          className="rounded-lg border border-[#DCE3DC] bg-white px-3 py-2 text-sm"
        >
          {recipes.map((r) => (
            <option key={r.id} value={r.id}>{r.title}</option>
          ))}
        </select>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1F6E43] px-4 py-2 text-sm font-semibold text-white hover:bg-[#175432]"
        >
          <Plus className="h-4 w-4" /> Assign Meal
        </button>
      </form>

      {/* 7-Day Grid */}
      {loading ? (
        <div className="h-64 animate-pulse rounded-2xl bg-[#DCE3DC]/50" />
      ) : (
        <div className="grid gap-4 md:grid-cols-7">
          {DAYS.map((dayName, dayIdx) => (
            <div key={dayName} className="rounded-2xl border border-[#DCE3DC] bg-white p-3">
              <div className="mb-3 flex items-center gap-1.5 border-b border-[#DCE3DC] pb-2">
                <CalendarDays className="h-4 w-4 text-[#1F6E43]" />
                <h2 className="font-display text-sm font-bold">{dayName}</h2>
              </div>
              <div className="space-y-2.5">
                {SLOTS.map((slot) => {
                  const match = plans.find((p) => p.dayOfWeek === dayIdx && p.mealSlot === slot);
                  return (
                    <div key={slot} className="rounded-xl bg-[#FAF9F5] p-2.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#526358]">
                        {slot}
                      </p>
                      {match ? (
                        <div className="mt-1 flex items-start justify-between gap-1">
                          <Link
                            href={`/recipes/${match.recipeId}`}
                            className="text-xs font-semibold text-[#16231B] hover:text-[#1F6E43]"
                          >
                            {match.recipeTitle}
                          </Link>
                          <button
                            onClick={() => handleRemove(match.id)}
                            className="text-[#526358] hover:text-red-600"
                            aria-label="Remove meal"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <p className="mt-1 text-xs text-[#526358]/60">Empty</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
