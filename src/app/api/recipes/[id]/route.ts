import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { recipes, recipeIngredients } from '@/db/schema';
import { canonicalizeIngredient } from '@/lib/shopping-math';

const updateRecipeSchema = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  description: z.string().trim().min(2).max(600).optional(),
  cuisine: z.string().trim().min(1).max(60).optional(),
  prepTimeMins: z.coerce.number().int().min(0).max(600).optional(),
  cookTimeMins: z.coerce.number().int().min(0).max(600).optional(),
  servings: z.coerce.number().int().min(1).max(50).optional(),
  steps: z.array(z.string().trim().min(1)).min(1).optional(),
  tags: z.array(z.string().trim()).optional(),
  ingredients: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(120),
        quantity: z.coerce.number().positive().max(100000),
        unit: z.string().trim().min(1).max(20),
        category: z.string().trim().min(1).max(50).default('Pantry'),
      })
    )
    .optional(),
});

export async function GET(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isInteger(numId)) return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });

  const [recipe] = await db.select().from(recipes).where(eq(recipes.id, numId)).limit(1);
  if (!recipe) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const ingredients = await db
    .select()
    .from(recipeIngredients)
    .where(eq(recipeIngredients.recipeId, numId));

  return NextResponse.json({ recipe: { ...recipe, ingredients } });
}

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isInteger(numId)) return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });

  const body = await req.json();
  const parsed = updateRecipeSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { ingredients, ...fields } = parsed.data;
  const [updated] = await db
    .update(recipes)
    .set({ ...fields, updatedAt: new Date() })
    .where(eq(recipes.id, numId))
    .returning();

  if (!updated) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  if (ingredients) {
    await db.delete(recipeIngredients).where(eq(recipeIngredients.recipeId, numId));
    if (ingredients.length > 0) {
      await db.insert(recipeIngredients).values(
        ingredients.map((i) => ({
          recipeId: numId,
          name: i.name,
          canonicalName: canonicalizeIngredient(i.name),
          quantity: i.quantity,
          unit: i.unit,
          category: i.category,
        }))
      );
    }
  }

  const freshIngs = await db
    .select()
    .from(recipeIngredients)
    .where(eq(recipeIngredients.recipeId, numId));

  return NextResponse.json({ recipe: { ...updated, ingredients: freshIngs } });
}

export async function DELETE(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isInteger(numId)) return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });

  const [deleted] = await db.delete(recipes).where(eq(recipes.id, numId)).returning();
  if (!deleted) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json({ deletedId: numId });
}
