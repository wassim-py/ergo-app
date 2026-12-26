import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const certificates = await prisma.complianceCertificate.findMany({
    orderBy: { issuedAt: 'desc' },
    include: {
      design: {
        include: {
          cohort: { select: { name: true, nameAr: true, wilayaCode: true, wilayaName: true } },
        },
      },
    },
  });
  return NextResponse.json({ certificates });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const design = await prisma.furnitureDesign.findUnique({
      where: { id: String(body.designId) },
      include: { cohort: { include: { students: { select: { specialNeedsProfile: true } } } } },
    });
    if (!design) {
      return NextResponse.json({ error: 'Design not found' }, { status: 404 });
    }

    const randomCode = Math.random().toString(36).substring(2, 6).toUpperCase();
    const certCode = `QWM-DZ-${design.cohort.wilayaCode}-2026-${randomCode}`;

    const cohortStudents = (design.cohort as { students?: { specialNeedsProfile?: string }[] })?.students ?? [];
    const hasInclusive =
      (design.inclusiveVariant && design.inclusiveVariant !== 'NONE') ||
      cohortStudents.some((s) => s.specialNeedsProfile && s.specialNeedsProfile !== 'NONE');

    const standards = [
      'ISO 5970:1979',
      'EN 1729-1:2015',
      'EN 1729-2:2015 (Structural Load)',
      'NA-DZ-EDU',
      ...(hasInclusive
        ? ['UNESCO/UNICEF Inclusive Classroom', 'ADA Accessibility Standards']
        : []),
    ];

    const certificate = await prisma.complianceCertificate.create({
      data: {
        certCode,
        designId: design.id,
        issuedToFactory: String(body.issuedToFactory || 'Atlas School Wood & Steel Co.'),
        standardsJson: JSON.stringify(standards),
        status: 'VALID',
      },
      include: {
        design: { include: { cohort: true } },
      },
    });

    return NextResponse.json({ certificate }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
