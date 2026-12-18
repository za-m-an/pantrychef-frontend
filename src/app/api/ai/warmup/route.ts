import { NextResponse } from 'next/server';

export async function GET() {
  const aiUrl = process.env.AI_BACKEND_URL?.replace(/\/$/, '');
  if (!aiUrl) return NextResponse.json({ ok: false, status: 'AI_BACKEND_URL not configured' });

  try {
    const res = await fetch(`${aiUrl}/health`, {
      signal: AbortSignal.timeout(15000),
      cache: 'no-store',
    });
    if (!res.ok) return NextResponse.json({ ok: false, status: res.status });
    const data = await res.json();
    return NextResponse.json({ ok: true, ...data });
  } catch {
    return NextResponse.json({ ok: false, status: 'warming_up' });
  }
}
