import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/db';
import { setSessionCookie, signSessionToken, type UserRole } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const name = String(body.name || '').trim();
    const role = (['ENGINEER', 'DIRECTORATE', 'FACTORY'].includes(body.role) ? body.role : 'ENGINEER') as UserRole;

    if (!email || password.length < 4 || !name) {
      return NextResponse.json({ error: 'Name, valid email, and password (4+ chars) required' }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: 'Email already registered' }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        name,
        role,
        wilayaCode: body.wilayaCode ? String(body.wilayaCode) : '16',
        organization: body.organization ? String(body.organization) : 'Partner Institution',
      },
    });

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
    return NextResponse.json({ user: payload }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
