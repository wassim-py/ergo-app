import { NextResponse } from 'next/server';
import { clearSessionCookie, getActiveSessionWithMeta } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const resolution = await getActiveSessionWithMeta();
  return NextResponse.json(resolution);
}

export async function POST() {
  clearSessionCookie();
  return NextResponse.json({ ok: true });
}
