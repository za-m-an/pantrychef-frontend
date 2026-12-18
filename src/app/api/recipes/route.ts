import { NextRequest, NextResponse } from 'next/server';
import { desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { recipes, recipeIngredients } from '@/db/schema';
import { canonicalizeIngredient } from '@/lib/shopping-math';

const ingredientInputSchema = z.object({
  name: z.string().trim().min(1).max(120),
  quantity: z.coerce.number().positive().max(100000),
  unit: z.string().trim().min(1).max(20).default('pcs'),
  category: z.string().trim().min(1).max(50).default('Pantry'),
});

const createRecipeSchema = z.object({
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().min(2).max(600),
  cuisine: z.string().trim().min(1).max(60).default('International'),
  prepTimeMins: z.coerce.number().int().min(0).max(600).default(15),
  cookTimeMins: z.coerce.number().int().min(0).max(600).default(25),
  servings: z.coerce.number().int().min(1).max(50).default(4),
  steps: z.array(z.string().trim().min(1)).min(1),
  tags: z.array(z.string().trim()).default([]),
  ingredients: z.array(ingredientInputSchema).min(1),
  isPublic: z.boolean().default(true),
});

export async function GET() {
  const allRecipes = await db
    .select()
    .from(recipes)
    .where(eq(recipes.isPublic, true))
    .orderBy(desc(recipes.createdAt));

  const allIngs = await db.select().from(recipeIngredients);
  const ingsByRecipe = new Map<number, typeof allIngs>();
  for (const ing of allIngs) {
    const list = ingsByRecipe.get(ing.recipeId) ?? [];
    list.push(ing);
    ingsByRecipe.set(ing.recipeId, list);
  }

  return NextResponse.json({
    recipes: allRecipes.map((r) => ({
      ...r,
      ingredients: ingsByRecipe.get(r.id) ?? [],
    })),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = createRecipeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }
    const { ingredients, ...recipeFields } = parsed.data;
    const [created] = await db.insert(recipes).values(recipeFields).returning();

    const createdIngs = await db
      .insert(recipeIngredients)
      .values(
        ingredients.map((i) => ({
          recipeId: created.id,
          name: i.name,
          canonicalName: canonicalizeIngredient(i.name),
          quantity: i.quantity,
          unit: i.unit,
          category: i.category,
        }))
      )
      .returning();

    return NextResponse.json({ recipe: { ...created, ingredients: createdIngs } }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create recipe' },
      { status: 500 }
    );
  }
}
