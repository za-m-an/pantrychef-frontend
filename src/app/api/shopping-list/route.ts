import { NextRequest, NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import {
  mealPlans,
  recipes,
  recipeIngredients,
  pantryItems,
  shoppingListItems,
} from '@/db/schema';
import {
  canonicalizeIngredient,
  computeShoppingList,
  currentMondayIso,
  type PlannedNeed,
} from '@/lib/shopping-math';

export async function GET(req: NextRequest) {
  const weekStart = req.nextUrl.searchParams.get('weekStart') || currentMondayIso();

  const plans = await db
    .select({
      planServings: mealPlans.servings,
      recipeId: mealPlans.recipeId,
      recipeServings: recipes.servings,
    })
    .from(mealPlans)
    .innerJoin(recipes, eq(mealPlans.recipeId, recipes.id))
    .where(eq(mealPlans.weekStart, weekStart));

  const allIngs = await db.select().from(recipeIngredients);
  const ingsByRecipe = new Map<number, typeof allIngs>();
  for (const ing of allIngs) {
    const arr = ingsByRecipe.get(ing.recipeId) ?? [];
    arr.push(ing);
    ingsByRecipe.set(ing.recipeId, arr);
  }

  const needs: PlannedNeed[] = [];
  for (const p of plans) {
    const scale = p.planServings / Math.max(1, p.recipeServings);
    const ings = ingsByRecipe.get(p.recipeId) ?? [];
    for (const ing of ings) {
      needs.push({
        canonicalName: ing.canonicalName,
        displayName: ing.name,
        quantity: ing.quantity * scale,
        unit: ing.unit,
        category: ing.category,
      });
    }
  }

  const pantry = await db.select().from(pantryItems);
  const computed = computeShoppingList(needs, pantry);

  const savedRows = await db
    .select()
    .from(shoppingListItems)
    .where(eq(shoppingListItems.weekStart, weekStart));

  const checkedSet = new Set(
    savedRows.filter((r) => !r.isManual && r.isChecked).map((r) => r.canonicalName)
  );
  const manualItems = savedRows.filter((r) => r.isManual);

  return NextResponse.json({
    weekStart,
    plannedMealsCount: plans.length,
    computedItems: computed.map((c) => ({
      ...c,
      isChecked: checkedSet.has(c.canonicalName),
    })),
    manualItems,
  });
}

const toggleSchema = z.object({
  weekStart: z.string().optional(),
  canonicalName: z.string().min(1),
  displayName: z.string().min(1),
  quantity: z.coerce.number().positive().default(1),
  unit: z.string().default('pcs'),
  category: z.string().default('Pantry'),
  isChecked: z.boolean(),
  isManual: z.boolean().default(false),
});

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  const parsed = toggleSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const weekStart = parsed.data.weekStart || currentMondayIso();
  const canonical = canonicalizeIngredient(parsed.data.canonicalName);

  const existing = await db
    .select()
    .from(shoppingListItems)
    .where(
      and(
        eq(shoppingListItems.weekStart, weekStart),
        eq(shoppingListItems.canonicalName, canonical),
        eq(shoppingListItems.isManual, parsed.data.isManual)
      )
    )
    .limit(1);

  if (existing.length > 0) {
    const [updated] = await db
      .update(shoppingListItems)
      .set({ isChecked: parsed.data.isChecked })
      .where(eq(shoppingListItems.id, existing[0].id))
      .returning();
    return NextResponse.json({ item: updated });
  }

  const [created] = await db
    .insert(shoppingListItems)
    .values({
      weekStart,
      canonicalName: canonical,
      displayName: parsed.data.displayName,
      quantity: parsed.data.quantity,
      unit: parsed.data.unit,
      category: parsed.data.category,
      isChecked: parsed.data.isChecked,
      isManual: parsed.data.isManual,
    })
    .returning();

  return NextResponse.json({ item: created });
}

const addManualSchema = z.object({
  weekStart: z.string().optional(),
  displayName: z.string().trim().min(1).max(120),
  quantity: z.coerce.number().positive().default(1),
  unit: z.string().trim().min(1).max(20).default('pcs'),
  category: z.string().trim().default('Pantry'),
});

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = addManualSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const weekStart = parsed.data.weekStart || currentMondayIso();
  const [created] = await db
    .insert(shoppingListItems)
    .values({
      weekStart,
      canonicalName: canonicalizeIngredient(parsed.data.displayName),
      displayName: parsed.data.displayName,
      quantity: parsed.data.quantity,
      unit: parsed.data.unit,
      category: parsed.data.category,
      isChecked: false,
      isManual: true,
    })
    .returning();

  return NextResponse.json({ item: created }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const id = Number(req.nextUrl.searchParams.get('id'));
  if (!Number.isInteger(id)) return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
  await db.delete(shoppingListItems).where(eq(shoppingListItems.id, id));
  return NextResponse.json({ deletedId: id });
}
