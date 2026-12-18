'use client';

import { useEffect, useState, use } from 'react';
import Link from 'next/link';
import { ArrowLeft, CalendarPlus, Check, Edit3, Save, Sparkles } from 'lucide-react';

interface Ingredient {
  name: string;
  quantity: number;
  unit: string;
  category: string;
}

interface RecipeDetail {
  id: number;
  title: string;
  description: string;
  cuisine: string;
  prepTimeMins: number;
  cookTimeMins: number;
  servings: number;
  steps: string[];
  tags: string[];
  isAiGenerated: boolean;
  aiProviderUsed: string | null;
  graphContext: Record<string, unknown> | null;
  ingredients: Ingredient[];
}

export default function RecipeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [recipe, setRecipe] = useState<RecipeDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  // Editable fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [servings, setServings] = useState(4);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [stepsText, setStepsText] = useState('');

  // Quick add to planner
  const [planDay, setPlanDay] = useState(0);
  const [planSlot, setPlanSlot] = useState<'breakfast' | 'lunch' | 'dinner'>('dinner');
  const [plannedMsg, setPlannedMsg] = useState('');

  useEffect(() => {
    fetch(`/api/recipes/${id}`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        if (d.recipe) {
          setRecipe(d.recipe);
          setTitle(d.recipe.title);
          setDescription(d.recipe.description);
          setServings(d.recipe.servings);
          setIngredients(d.recipe.ingredients || []);
          setStepsText((d.recipe.steps || []).join('\n'));
        }
        setLoading(false);
      });
  }, [id]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const steps = stepsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const res = await fetch(`/api/recipes/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title,
        description,
        servings: Number(servings),
        ingredients,
        steps,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setRecipe(data.recipe);
      setEditing(false);
      setSavedMsg('Recipe updated!');
      setTimeout(() => setSavedMsg(''), 3000);
    }
    setSaving(false);
  }

  async function handleAddToPlan() {
    const res = await fetch('/api/planner', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        dayOfWeek: planDay,
        mealSlot: planSlot,
        recipeId: Number(id),
        servings: recipe?.servings || 4,
      }),
    });
    if (res.ok) {
      setPlannedMsg('Added to weekly meal plan!');
      setTimeout(() => setPlannedMsg(''), 3000);
    }
  }

  if (loading) return <div className="h-64 animate-pulse rounded-2xl bg-[#DCE3DC]/50" />;
  if (!recipe) return <div className="p-8 text-center">Recipe not found.</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/recipes" className="inline-flex items-center gap-1.5 text-sm font-medium text-[#526358] hover:text-[#16231B]">
          <ArrowLeft className="h-4 w-4" /> Back to Recipes
        </Link>
        <div className="flex items-center gap-2">
          {savedMsg && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1F6E43]">
              <Check className="h-4 w-4" /> {savedMsg}
            </span>
          )}
          <button
            onClick={() => setEditing(!editing)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE3DC] bg-white px-4 py-2 text-sm font-semibold hover:bg-emerald-50"
          >
            <Edit3 className="h-4 w-4" />
            {editing ? 'Cancel Edit' : 'Edit Recipe'}
          </button>
        </div>
      </div>

      {editing ? (
        <form onSubmit={handleSave} className="space-y-4 rounded-2xl border border-[#DCE3DC] bg-white p-6">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#526358]">Title</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-[#DCE3DC] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#526358]">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-[#DCE3DC] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#526358]">Servings</label>
            <input
              type="number"
              min={1}
              value={servings}
              onChange={(e) => setServings(Number(e.target.value))}
              className="w-32 rounded-lg border border-[#DCE3DC] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#526358]">Steps (one per line)</label>
            <textarea
              rows={5}
              value={stepsText}
              onChange={(e) => setStepsText(e.target.value)}
              className="w-full rounded-lg border border-[#DCE3DC] px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F6E43] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#175432]"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      ) : (
        <div className="space-y-6 rounded-2xl border border-[#DCE3DC] bg-white p-6 sm:p-8">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#526358]">
              <span className="rounded-full bg-[#FAF9F5] px-2.5 py-1 font-medium">{recipe.cuisine}</span>
              <span>Prep {recipe.prepTimeMins}m · Cook {recipe.cookTimeMins}m · {recipe.servings} servings</span>
              {recipe.isAiGenerated && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 font-semibold text-[#1F6E43]">
                  <Sparkles className="h-3 w-3" /> GraphRAG ({recipe.aiProviderUsed})
                </span>
              )}
            </div>
            <h1 className="mt-3 font-display text-3xl font-bold text-[#16231B]">{recipe.title}</h1>
            <p className="mt-2 text-[#526358]">{recipe.description}</p>
          </div>

          <div className="grid gap-8 md:grid-cols-3">
            <div className="space-y-3">
              <h2 className="font-display text-xl font-bold">Ingredients</h2>
              <ul className="space-y-2 text-sm">
                {recipe.ingredients.map((ing, i) => (
                  <li key={i} className="flex justify-between border-b border-[#DCE3DC]/50 pb-1.5">
                    <span>{ing.name}</span>
                    <span className="font-medium text-[#526358]">
                      {ing.quantity} {ing.unit}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3 md:col-span-2">
              <h2 className="font-display text-xl font-bold">Instructions</h2>
              <ol className="space-y-3 text-sm leading-relaxed">
                {recipe.steps.map((step, idx) => (
                  <li key={idx} className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-[#1F6E43]">
                      {idx + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          {/* Add to Meal Plan */}
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#DCE3DC] bg-[#FAF9F5] p-4">
            <CalendarPlus className="h-5 w-5 text-[#1F6E43]" />
            <span className="text-sm font-semibold">Add to this week&apos;s plan:</span>
            <select
              value={planDay}
              onChange={(e) => setPlanDay(Number(e.target.value))}
              className="rounded-lg border border-[#DCE3DC] bg-white px-2.5 py-1.5 text-sm"
            >
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, idx) => (
                <option key={d} value={idx}>{d}</option>
              ))}
            </select>
            <select
              value={planSlot}
              onChange={(e) => setPlanSlot(e.target.value as 'breakfast' | 'lunch' | 'dinner')}
              className="rounded-lg border border-[#DCE3DC] bg-white px-2.5 py-1.5 text-sm"
            >
              <option value="breakfast">Breakfast</option>
              <option value="lunch">Lunch</option>
              <option value="dinner">Dinner</option>
            </select>
            <button
              onClick={handleAddToPlan}
              className="rounded-lg bg-[#1F6E43] px-4 py-1.5 text-sm font-semibold text-white hover:bg-[#175432]"
            >
              Add to Plan
            </button>
            {plannedMsg && <span className="text-xs font-semibold text-[#1F6E43]">{plannedMsg}</span>}
          </div>
        </div>
      )}
    </div>
  );
}
