import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { setSessionCookie, signSessionToken, type UserRole } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const { role } = await req.json();
    const targetRole = (['ENGINEER', 'DIRECTORATE', 'FACTORY'].includes(role) ? role : 'ENGINEER') as UserRole;
    const user = await prisma.user.findFirst({
      where: { role: targetRole },
      orderBy: { createdAt: 'asc' },
    });

    if (!user) {
      return NextResponse.json({ error: 'Demo account not found' }, { status: 404 });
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
