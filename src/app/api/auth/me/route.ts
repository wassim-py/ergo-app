import { NextResponse } from 'next/server';
import { clearSessionCookie, getActiveSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getActiveSession();
  return NextResponse.json({ user });
}

export async function POST() {
  clearSessionCookie();
  return NextResponse.json({ ok: true });
}
