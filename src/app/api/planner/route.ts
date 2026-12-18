import { NextRequest, NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { mealPlans, recipes } from '@/db/schema';
import { currentMondayIso } from '@/lib/shopping-math';

const assignSlotSchema = z.object({
  weekStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  dayOfWeek: z.coerce.number().int().min(0).max(6),
  mealSlot: z.enum(['breakfast', 'lunch', 'dinner']),
  recipeId: z.coerce.number().int().positive(),
  servings: z.coerce.number().int().min(1).max(24).default(4),
});

export async function GET(req: NextRequest) {
  const weekStart = req.nextUrl.searchParams.get('weekStart') || currentMondayIso();
  const plans = await db
    .select({
      id: mealPlans.id,
      weekStart: mealPlans.weekStart,
      dayOfWeek: mealPlans.dayOfWeek,
      mealSlot: mealPlans.mealSlot,
      recipeId: mealPlans.recipeId,
      servings: mealPlans.servings,
      recipeTitle: recipes.title,
      recipeCuisine: recipes.cuisine,
      prepTimeMins: recipes.prepTimeMins,
      cookTimeMins: recipes.cookTimeMins,
    })
    .from(mealPlans)
    .innerJoin(recipes, eq(mealPlans.recipeId, recipes.id))
    .where(eq(mealPlans.weekStart, weekStart));

  return NextResponse.json({ weekStart, plans });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = assignSlotSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const weekStart = parsed.data.weekStart || currentMondayIso();
  // Replace existing slot if any
  await db
    .delete(mealPlans)
    .where(
      and(
        eq(mealPlans.weekStart, weekStart),
        eq(mealPlans.dayOfWeek, parsed.data.dayOfWeek),
        eq(mealPlans.mealSlot, parsed.data.mealSlot)
      )
    );

  const [created] = await db
    .insert(mealPlans)
    .values({
      weekStart,
      dayOfWeek: parsed.data.dayOfWeek,
      mealSlot: parsed.data.mealSlot,
      recipeId: parsed.data.recipeId,
      servings: parsed.data.servings,
    })
    .returning();

  return NextResponse.json({ plan: created }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const id = Number(req.nextUrl.searchParams.get('id'));
  if (!Number.isInteger(id)) return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
  await db.delete(mealPlans).where(eq(mealPlans.id, id));
  return NextResponse.json({ deletedId: id });
}
