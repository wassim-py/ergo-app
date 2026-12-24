import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const cohort = await prisma.cohort.findUnique({
    where: { id: params.id },
    include: {
      students: { orderBy: { createdAt: 'desc' } },
      designs: {
        orderBy: { createdAt: 'desc' },
        include: {
          certificates: true,
          chairAssets: true,
        },
      },
      surveys: { orderBy: { createdAt: 'desc' } },
    },
  });

  if (!cohort) {
    return NextResponse.json({ error: 'Cohort not found' }, { status: 404 });
  }
  return NextResponse.json({ cohort });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  await prisma.cohort.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
