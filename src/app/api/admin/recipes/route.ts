import { NextRequest, NextResponse } from 'next/server';
import { desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { recipes } from '@/db/schema';
import { isAdminAuthenticated } from '@/lib/admin-auth';

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const all = await db.select().from(recipes).orderBy(desc(recipes.isFlagged), desc(recipes.createdAt));
  return NextResponse.json({ recipes: all });
}

const patchSchema = z.object({
  id: z.coerce.number().int().positive(),
  isPublic: z.boolean().optional(),
  isFlagged: z.boolean().optional(),
  flagReason: z.string().nullable().optional(),
});

export async function PATCH(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const body = await req.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { id, ...fields } = parsed.data;
  const updateData: Record<string, unknown> = { ...fields, updatedAt: new Date() };
  if (fields.isFlagged === false) {
    updateData.flagReason = null;
    updateData.flagCount = 0;
  }

  const [updated] = await db.update(recipes).set(updateData).where(eq(recipes.id, id)).returning();
  if (!updated) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json({ recipe: updated });
}

export async function DELETE(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const id = Number(req.nextUrl.searchParams.get('id'));
  if (!Number.isInteger(id)) return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });

  await db.delete(recipes).where(eq(recipes.id, id));
  return NextResponse.json({ deletedId: id });
}
