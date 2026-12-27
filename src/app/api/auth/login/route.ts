import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/db';
import { setSessionCookie, signSessionToken, type UserRole } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();
    const user = await prisma.user.findUnique({ where: { email: String(email).trim().toLowerCase() } });
    if (!user || !user.passwordHash) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }
    const ok = await bcrypt.compare(String(password), user.passwordHash);
    if (!ok) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }
    const payload = {
      userId: user.id,
      email: user.email,
      name: user.name,
      nameAr: user.nameAr,
      role: user.role as UserRole,
      wilayaCode: user.wilayaCode,
      organization: user.organization,
    };
    const token = await signSessionToken(payload);
    setSessionCookie(token);
    return NextResponse.json({ user: payload });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
