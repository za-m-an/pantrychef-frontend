import Link from 'next/link';
import { asc, desc, eq } from 'drizzle-orm';
import { AlertTriangle, ArrowRight, CalendarDays, Refrigerator, ShoppingCart, Sparkles } from 'lucide-react';
import { db } from '@/db';
import { pantryItems, recipes, mealPlans } from '@/db/schema';
import { currentMondayIso, daysUntil } from '@/lib/shopping-math';

export default async function HomePage() {
  const allPantry = await db.select().from(pantryItems).orderBy(asc(pantryItems.expiryDate));
  const publicRecipes = await db
    .select()
    .from(recipes)
    .where(eq(recipes.isPublic, true))
    .orderBy(desc(recipes.createdAt));
  const weekPlans = await db
    .select()
    .from(mealPlans)
    .where(eq(mealPlans.weekStart, currentMondayIso()));

  const expiringSoon = allPantry.filter((item) => {
    const d = daysUntil(item.expiryDate);
    return d >= 0 && d <= 3;
  });
  const expired = allPantry.filter((item) => daysUntil(item.expiryDate) < 0);

  return (
    <div className="space-y-8">
      {/* Editorial Hero — No Sign-Up Wall */}
      <section className="rounded-3xl border border-[#DCE3DC] bg-white p-6 shadow-sm sm:p-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-3">
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#16231B] sm:text-5xl">
              Plan meals from what is already in your kitchen.
            </h1>
            <p className="text-base text-[#526358] sm:text-lg">
              Track expiring ingredients, schedule your weekly menu, auto-compute your exact grocery list, and synthesize new recipes with our Culinary Knowledge Graph.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/ai-chef"
                className="inline-flex items-center gap-2 rounded-xl bg-[#1F6E43] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#175432]"
              >
                <Sparkles className="h-4 w-4" />
                Cook Expiring Items with AI
              </Link>
              <Link
                href="/pantry"
                className="inline-flex items-center gap-2 rounded-xl border border-[#DCE3DC] bg-[#FAF9F5] px-5 py-3 text-sm font-semibold text-[#16231B] transition hover:bg-emerald-50"
              >
                <Refrigerator className="h-4 w-4" />
                Manage Pantry ({allPantry.length})
              </Link>
            </div>
          </div>

          {/* Live Kitchen KPIs */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:w-[380px] lg:grid-cols-2">
            <div className="rounded-2xl border border-[#DCE3DC] bg-[#FAF9F5] p-4">
              <p className="text-xs font-medium text-[#526358]">Pantry Items</p>
              <p className="mt-1 font-display text-2xl font-bold text-[#16231B]">{allPantry.length}</p>
            </div>
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4">
              <p className="text-xs font-medium text-amber-800">Expiring ≤ 3d</p>
              <p className="mt-1 font-display text-2xl font-bold text-amber-900">{expiringSoon.length}</p>
            </div>
            <div className="rounded-2xl border border-[#DCE3DC] bg-[#FAF9F5] p-4">
              <p className="text-xs font-medium text-[#526358]">Saved Recipes</p>
              <p className="mt-1 font-display text-2xl font-bold text-[#16231B]">{publicRecipes.length}</p>
            </div>
            <div className="rounded-2xl border border-[#DCE3DC] bg-[#FAF9F5] p-4">
              <p className="text-xs font-medium text-[#526358]">Planned Meals</p>
              <p className="mt-1 font-display text-2xl font-bold text-[#16231B]">{weekPlans.length}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Expiring Soon Spotlight */}
      {(expiringSoon.length > 0 || expired.length > 0) && (
        <section className="rounded-2xl border border-amber-300 bg-amber-50/70 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="h-5 w-5 text-amber-700" />
              <h2 className="font-display text-xl font-bold text-amber-950">
                Use Soon Before It Spoils
              </h2>
            </div>
            <Link
              href="/ai-chef?mode=expiring"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1F6E43] hover:underline"
            >
              Generate AI Rescue Recipe <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {expiringSoon.map((item) => {
              const d = daysUntil(item.expiryDate);
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-xl border border-amber-300 bg-white px-4 py-3"
                >
                  <div>
                    <p className="font-semibold text-[#16231B]">{item.name}</p>
                    <p className="text-xs text-[#526358]">
                      {item.quantity} {item.unit} · {item.category}
                    </p>
                  </div>
                  <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900">
                    {d === 0 ? 'Today' : `${d}d left`}
                  </span>
                </div>
              );
            })}
            {expired.slice(0, 2).map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-xl border border-red-300 bg-red-50 px-4 py-3"
              >
                <div>
                  <p className="font-semibold text-red-950">{item.name}</p>
                  <p className="text-xs text-red-700">
                    {item.quantity} {item.unit} · Expired {item.expiryDate}
                  </p>
                </div>
                <span className="rounded-full bg-red-200 px-2.5 py-1 text-xs font-semibold text-red-900">
                  Expired
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Quick Navigation Cards */}
      <section className="grid gap-4 md:grid-cols-2">
        <Link
          href="/planner"
          className="group rounded-2xl border border-[#DCE3DC] bg-white p-6 transition hover:border-[#1F6E43]"
        >
          <div className="flex items-center justify-between">
            <CalendarDays className="h-6 w-6 text-[#1F6E43]" />
            <ArrowRight className="h-4 w-4 text-[#526358] transition group-hover:translate-x-1" />
          </div>
          <h3 className="mt-3 font-display text-xl font-bold">Weekly Meal Planner</h3>
          <p className="mt-1 text-sm text-[#526358]">
            Assign breakfast, lunch, and dinner across the 7-day grid.
          </p>
        </Link>

        <Link
          href="/shopping-list"
          className="group rounded-2xl border border-[#DCE3DC] bg-white p-6 transition hover:border-[#1F6E43]"
        >
          <div className="flex items-center justify-between">
            <ShoppingCart className="h-6 w-6 text-[#1F6E43]" />
            <ArrowRight className="h-4 w-4 text-[#526358] transition group-hover:translate-x-1" />
          </div>
          <h3 className="mt-3 font-display text-xl font-bold">Smart Shopping List</h3>
          <p className="mt-1 text-sm text-[#526358]">
            Automatically subtracts your non-expired pantry from your weekly meal plan.
          </p>
        </Link>
      </section>

      {/* Featured Recipes */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold">Featured Kitchen Recipes</h2>
          <Link href="/recipes" className="text-sm font-semibold text-[#1F6E43] hover:underline">
            View all {publicRecipes.length} recipes
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {publicRecipes.slice(0, 6).map((recipe) => (
            <Link
              key={recipe.id}
              href={`/recipes/${recipe.id}`}
              className="flex flex-col justify-between rounded-2xl border border-[#DCE3DC] bg-white p-5 transition hover:border-[#1F6E43]"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-[#526358]">
                  <span>{recipe.cuisine}</span>
                  <span>{recipe.prepTimeMins + recipe.cookTimeMins} mins</span>
                </div>
                <h3 className="mt-2 font-display text-lg font-bold text-[#16231B]">
                  {recipe.title}
                </h3>
                <p className="mt-1 line-clamp-2 text-sm text-[#526358]">{recipe.description}</p>
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {recipe.isAiGenerated && (
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-[#1F6E43]">
                    AI GraphRAG
                  </span>
                )}
                {(recipe.tags ?? []).slice(0, 2).map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-[#FAF9F5] px-2 py-0.5 text-[11px] font-medium text-[#526358]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
