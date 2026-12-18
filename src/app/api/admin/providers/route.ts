import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { aiProviderConfigs } from '@/db/schema';
import { isAdminAuthenticated } from '@/lib/admin-auth';

function maskKey(key: string): string {
  if (!key) return '';
  if (key.length <= 6) return '••••••';
  return `••••${key.slice(-4)}`;
}

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const rows = await db.select().from(aiProviderConfigs);
  return NextResponse.json({
    providers: rows.map((r) => ({
      provider: r.provider,
      displayName: r.displayName,
      hasKey: Boolean(r.apiKey),
      maskedKey: maskKey(r.apiKey),
      selectedModel: r.selectedModel,
      availableModels: r.availableModels,
      isActive: r.isActive,
      lastTestStatus: r.lastTestStatus,
      lastTestMessage: r.lastTestMessage,
    })),
  });
}

const updateProviderSchema = z.object({
  provider: z.enum(['google', 'anthropic', 'deepseek', 'openrouter', 'openai']),
  apiKey: z.string().optional(),
  selectedModel: z.string().min(1).optional(),
  setActive: z.boolean().optional(),
});

export async function PUT(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const body = await req.json();
  const parsed = updateProviderSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { provider, apiKey, selectedModel, setActive } = parsed.data;

  if (setActive) {
    await db.update(aiProviderConfigs).set({ isActive: false });
  }

  const updateData: Record<string, unknown> = { updatedAt: new Date() };
  if (apiKey !== undefined && apiKey.trim() !== '') {
    updateData.apiKey = apiKey.trim();
  }
  if (selectedModel) {
    updateData.selectedModel = selectedModel.trim();
  }
  if (setActive !== undefined) {
    updateData.isActive = setActive;
  }

  const [updated] = await db
    .update(aiProviderConfigs)
    .set(updateData)
    .where(eq(aiProviderConfigs.provider, provider))
    .returning();

  if (!updated) return NextResponse.json({ error: 'Provider not found' }, { status: 404 });

  return NextResponse.json({
    provider: {
      provider: updated.provider,
      displayName: updated.displayName,
      hasKey: Boolean(updated.apiKey),
      maskedKey: maskKey(updated.apiKey),
      selectedModel: updated.selectedModel,
      availableModels: updated.availableModels,
      isActive: updated.isActive,
      lastTestStatus: updated.lastTestStatus,
      lastTestMessage: updated.lastTestMessage,
    },
  });
}

const verifySchema = z.object({
  provider: z.enum(['google', 'anthropic', 'deepseek', 'openrouter', 'openai']),
});

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const body = await req.json();
  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const aiUrl = process.env.AI_BACKEND_URL?.replace(/\/$/, '');
  const secret = process.env.AI_SERVICE_SECRET || '';
  if (!aiUrl) {
    return NextResponse.json({ error: 'AI_BACKEND_URL not configured' }, { status: 500 });
  }

  const res = await fetch(`${aiUrl}/api/v1/providers/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-internal-key': secret },
    body: JSON.stringify({ provider: parsed.data.provider }),
    signal: AbortSignal.timeout(30000),
  });
  const data = await res.json();
  return NextResponse.json(data, { status: res.ok ? 200 : 400 });
}
