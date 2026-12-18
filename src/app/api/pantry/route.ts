import { NextRequest, NextResponse } from 'next/server';
import { asc } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { pantryItems } from '@/db/schema';
import { canonicalizeIngredient } from '@/lib/shopping-math';

const createPantrySchema = z.object({
  name: z.string().trim().min(1).max(120),
  category: z.string().trim().min(1).max(50).default('Pantry'),
  quantity: z.coerce.number().positive().max(100000),
  unit: z.string().trim().min(1).max(20).default('pcs'),
  expiryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: z.string().max(300).optional(),
});

export async function GET() {
  const items = await db.select().from(pantryItems).orderBy(asc(pantryItems.expiryDate));
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = createPantrySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }
    const { name, category, quantity, unit, expiryDate, notes } = parsed.data;
    const [created] = await db
      .insert(pantryItems)
      .values({
        name,
        canonicalName: canonicalizeIngredient(name),
        category,
        quantity,
        unit,
        expiryDate,
        notes: notes ?? null,
      })
      .returning();

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create pantry item' },
      { status: 500 }
    );
  }
}
