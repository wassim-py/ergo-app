import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getWilayaByCode } from '@/lib/data/wilayas';
import { ALL_STAGES, type Stage } from '@/lib/anthropometry/validation';

export const dynamic = 'force-dynamic';

export async function GET() {
  const cohorts = await prisma.cohort.findMany({
    orderBy: { createdAt: 'asc' },
    include: {
      _count: { select: { students: true, designs: true, surveys: true } },
      designs: {
        orderBy: { createdAt: 'desc' },
        take: 1,
        select: { id: true, accommodationRate: true, title: true },
      },
      students: {
        select: {
          stature: true,
          poplitealHeight: true,
          weightKg: true,
          specialNeedsProfile: true,
          hasOutlierWarning: true,
        },
      },
    },
  });

  const payload = cohorts.map((c) => {
    const n = c.students.length;
    const meanStature = n
      ? Math.round((c.students.reduce((a, s) => a + s.stature, 0) / n) * 10) / 10
      : 0;
    const weights = c.students
      .map((s) => s.weightKg)
      .filter((w): w is number => typeof w === 'number' && Number.isFinite(w) && w > 0);
    const meanWeightKg = weights.length
      ? Math.round((weights.reduce((a, w) => a + w, 0) / weights.length) * 10) / 10
      : 0;
    const inclusiveCount = c.students.filter(
      (s) => s.specialNeedsProfile && s.specialNeedsProfile !== 'NONE'
    ).length;
    const outliersCount = c.students.filter((s) => s.hasOutlierWarning).length;
    return {
      id: c.id,
      name: c.name,
      nameAr: c.nameAr,
      wilayaCode: c.wilayaCode,
      wilayaName: c.wilayaName,
      schoolName: c.schoolName,
      stage: c.stage,
      classroomLabel: c.classroomLabel,
      academicYear: c.academicYear,
      sittingMinutes: c.sittingMinutes,
      studentCount: c._count.students,
      designCount: c._count.designs,
      surveyCount: c._count.surveys,
      meanStature,
      meanWeightKg,
      inclusiveCount,
      outliersCount,
      latestAccommodationRate: c.designs[0]?.accommodationRate ?? null,
      latestDesignId: c.designs[0]?.id ?? null,
    };
  });

  return NextResponse.json({ cohorts: payload });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const wilayaCode = String(body.wilayaCode || '16').padStart(2, '0');
    const wilaya = getWilayaByCode(wilayaCode);

    const stage: Stage = ALL_STAGES.includes(body.stage as Stage)
      ? (body.stage as Stage)
      : 'PRIMARY';

    const cohort = await prisma.cohort.create({
      data: {
        name: String(body.name || 'New Anthropometric Cohort').trim(),
        nameAr: body.nameAr ? String(body.nameAr).trim() : null,
        wilayaCode,
        wilayaName: wilaya?.nameEn ?? String(body.wilayaName || 'Algiers'),
        schoolName: String(body.schoolName || 'Pilot School').trim(),
        stage,
        classroomLabel: String(body.classroomLabel || 'Class-A').trim(),
        sittingMinutes: Number(body.sittingMinutes) || 45,
      },
    });
    return NextResponse.json({ cohort }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
