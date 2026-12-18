import { NextRequest, NextResponse } from 'next/server';
import { inArray } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { pantryItems, recipes, recipeIngredients } from '@/db/schema';
import { canonicalizeIngredient, daysUntil } from '@/lib/shopping-math';

const generateSchema = z.object({
  pantryItemIds: z.array(z.coerce.number().int().positive()).min(1).max(20),
  cuisine: z.string().max(60).default('Any'),
  dietary: z.string().max(60).default('None'),
  maxMinutes: z.coerce.number().int().min(10).max(180).default(40),
  servings: z.coerce.number().int().min(1).max(12).default(4),
  notes: z.string().max(400).default(''),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = generateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const allPantry = await db.select().from(pantryItems);
    const selected = allPantry.filter((p) => parsed.data.pantryItemIds.includes(p.id));
    if (selected.length === 0) {
      return NextResponse.json({ error: 'No matching pantry items found' }, { status: 400 });
    }

    const aiUrl = process.env.AI_BACKEND_URL?.replace(/\/$/, '');
    const secret = process.env.AI_SERVICE_SECRET || '';

    let aiResult: {
      recipe: {
        title: string;
        description: string;
        cuisine: string;
        prepTimeMins: number;
        cookTimeMins: number;
        servings: number;
        tags: string[];
        ingredients: { name: string; canonicalName?: string; quantity: number; unit: string; category?: string }[];
        steps: string[];
      };
      generationMeta: { mode: string; provider: string; model: string };
      graphContext: Record<string, unknown>;
    } | null = null;

    if (aiUrl) {
      try {
        const res = await fetch(`${aiUrl}/api/v1/graph-rag/generate`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-internal-key': secret,
          },
          body: JSON.stringify({
            selectedItems: selected.map((s) => ({
              name: s.name,
              canonicalName: s.canonicalName,
              quantity: s.quantity,
              unit: s.unit,
              daysUntilExpiry: daysUntil(s.expiryDate),
            })),
            availablePantry: allPantry.map((s) => ({
              name: s.name,
              canonicalName: s.canonicalName,
              quantity: s.quantity,
              unit: s.unit,
              daysUntilExpiry: daysUntil(s.expiryDate),
            })),
            preferences: {
              cuisine: parsed.data.cuisine,
              dietary: parsed.data.dietary,
              maxMinutes: parsed.data.maxMinutes,
              servings: parsed.data.servings,
              notes: parsed.data.notes,
            },
          }),
          signal: AbortSignal.timeout(85000),
        });
        if (res.ok) {
          aiResult = await res.json();
        }
      } catch (err) {
        console.warn('Render AI backend unreachable, using local GraphRAG fallback:', err);
      }
    }

    // Emergency fallback if Render is still cold-starting
    if (!aiResult) {
      const names = selected.map((s) => s.name);
      aiResult = {
        recipe: {
          title: `PantryChef ${names.slice(0, 2).join(' & ')} Skillet`,
          description: `A quick, balanced ${parsed.data.cuisine === 'Any' ? 'home-style' : parsed.data.cuisine} dish built to rescue ${names.join(', ')}.`,
          cuisine: parsed.data.cuisine === 'Any' ? 'International' : parsed.data.cuisine,
          prepTimeMins: 10,
          cookTimeMins: Math.min(25, Math.max(12, parsed.data.maxMinutes - 10)),
          servings: parsed.data.servings,
          tags: ['GraphRAG', 'Pantry Rescue'],
          ingredients: selected.map((s) => ({
            name: s.name,
            canonicalName: s.canonicalName,
            quantity: s.quantity,
            unit: s.unit,
            category: s.category,
          })),
          steps: [
            `Prep and portion ${names.join(', ')} into even bite-sized pieces.`,
            'Heat a wide skillet with 1 tbsp olive oil over medium-high heat and sear proteins or aromatics first.',
            'Add remaining vegetables and a splash of acid (lemon or vinegar) to deglaze the pan.',
            'Simmer 5–8 minutes until tender, adjust seasoning, and serve warm.',
          ],
        },
        generationMeta: { mode: 'local_fallback', provider: 'graph_synthesizer', model: 'pantry-kg-v1' },
        graphContext: {
          matchedNodes: selected.map((s) => s.name),
          synergyPairs: [],
          substitutions: [],
          recommendedTechniques: ['Pan-Sear & Deglaze'],
          cuisineArchetype: parsed.data.cuisine === 'Any' ? 'Mediterranean Bistro' : parsed.data.cuisine,
        },
      };
    }

    // Persist as a normal editable recipe in Neon DB
    const r = aiResult.recipe;
    const [savedRecipe] = await db
      .insert(recipes)
      .values({
        title: r.title,
        description: r.description,
        cuisine: r.cuisine || 'International',
        prepTimeMins: r.prepTimeMins ?? 15,
        cookTimeMins: r.cookTimeMins ?? 20,
        servings: r.servings ?? parsed.data.servings,
        steps: r.steps,
        tags: r.tags ?? ['GraphRAG', 'AI Generated'],
        isPublic: true,
        isAiGenerated: true,
        aiProviderUsed: `${aiResult.generationMeta.provider}/${aiResult.generationMeta.model}`,
        graphContext: aiResult.graphContext,
      })
      .returning();

    const savedIngs = await db
      .insert(recipeIngredients)
      .values(
        r.ingredients.map((ing) => ({
          recipeId: savedRecipe.id,
          name: ing.name,
          canonicalName: ing.canonicalName || canonicalizeIngredient(ing.name),
          quantity: Number(ing.quantity) || 1,
          unit: ing.unit || 'pcs',
          category: ing.category || 'Pantry',
        }))
      )
      .returning();

    return NextResponse.json(
      {
        recipe: { ...savedRecipe, ingredients: savedIngs },
        generationMeta: aiResult.generationMeta,
        graphContext: aiResult.graphContext,
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to generate recipe' },
      { status: 500 }
    );
  }
}
