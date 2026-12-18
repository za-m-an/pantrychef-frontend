import { NextRequest, NextResponse } from 'next/server';
import { COOKIE_NAME, signAdminToken } from '@/lib/admin-auth';

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  if (body?.password !== 'admin') {
    return NextResponse.json({ error: 'Invalid admin password' }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NAME, signAdminToken(), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 12,
  });
  return res;
}
