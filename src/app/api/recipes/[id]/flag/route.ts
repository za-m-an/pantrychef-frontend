import { NextRequest, NextResponse } from 'next/server';
import { eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { recipes } from '@/db/schema';

const flagSchema = z.object({
  reason: z.string().trim().min(3).max(300),
});

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isInteger(numId)) return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });

  const body = await req.json();
  const parsed = flagSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const [updated] = await db
    .update(recipes)
    .set({
      isFlagged: true,
      flagReason: parsed.data.reason,
      flagCount: sql`${recipes.flagCount} + 1`,
      updatedAt: new Date(),
    })
    .where(eq(recipes.id, numId))
    .returning();

  if (!updated) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json({ recipe: updated });
}
