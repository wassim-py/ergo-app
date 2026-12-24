import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const cohortId = req.nextUrl.searchParams.get('cohortId');
  const surveys = await prisma.comfortSurveyResponse.findMany({
    where: cohortId ? { cohortId } : undefined,
    orderBy: { createdAt: 'desc' },
    include: {
      cohort: { select: { name: true, nameAr: true, wilayaName: true, classroomLabel: true } },
      chairAsset: { select: { assetCode: true, sizeLabel: true } },
    },
  });
  return NextResponse.json({ surveys });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    let cohortId = body.cohortId ? String(body.cohortId) : '';
    let chairAssetId: string | null = null;

    if (body.assetCode) {
      const asset = await prisma.chairAsset.findUnique({
        where: { assetCode: String(body.assetCode) },
        include: { design: true },
      });
      if (asset) {
        chairAssetId = asset.id;
        cohortId = asset.design.cohortId;
      }
    }

    if (!cohortId) {
      const fallbackCohort = await prisma.cohort.findFirst();
      if (!fallbackCohort) {
        return NextResponse.json({ error: 'Cohort required' }, { status: 400 });
      }
      cohortId = fallbackCohort.id;
    }

    const survey = await prisma.comfortSurveyResponse.create({
      data: {
        cohortId,
        chairAssetId,
        respondentType: body.respondentType === 'STUDENT' ? 'STUDENT' : 'TEACHER',
        backPainScore: Math.min(5, Math.max(1, Number(body.backPainScore) || 1)),
        footContactOk: Boolean(body.footContactOk ?? true),
        deskHeightFeel: ['TOO_LOW', 'COMFORTABLE', 'TOO_HIGH'].includes(body.deskHeightFeel)
          ? body.deskHeightFeel
          : 'COMFORTABLE',
        defectReported: Boolean(body.defectReported ?? false),
        notes: body.notes ? String(body.notes) : null,
      },
    });

    return NextResponse.json({ survey }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
