import { NextResponse } from 'next/server';
import { count, eq } from 'drizzle-orm';
import { db } from '@/db';
import { pantryItems, recipes, aiProviderConfigs } from '@/db/schema';

export async function GET() {
  try {
    const [{ value: pantryCount }] = await db.select({ value: count() }).from(pantryItems);
    const [{ value: recipeCount }] = await db.select({ value: count() }).from(recipes);
    const [active] = await db
      .select({
        provider: aiProviderConfigs.provider,
        selectedModel: aiProviderConfigs.selectedModel,
      })
      .from(aiProviderConfigs)
      .where(eq(aiProviderConfigs.isActive, true))
      .limit(1);

    let aiHealthy = false;
    const aiUrl = process.env.AI_BACKEND_URL?.replace(/\/$/, '');
    if (aiUrl) {
      try {
        const res = await fetch(`${aiUrl}/health`, {
          signal: AbortSignal.timeout(8000),
          cache: 'no-store',
        });
        aiHealthy = res.ok;
      } catch {
        aiHealthy = false;
      }
    }

    return NextResponse.json({
      ok: true,
      db: true,
      ai: aiHealthy,
      pantryCount,
      recipeCount,
      activeProvider: active?.provider ?? 'google',
      activeModel: active?.selectedModel ?? 'gemini-2.5-flash',
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, db: false, ai: false, error: err instanceof Error ? err.message : 'Health check failed' },
      { status: 500 }
    );
  }
}
