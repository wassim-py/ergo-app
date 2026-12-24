import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { WILAYAS } from '@/lib/data/wilayas';

export const dynamic = 'force-dynamic';

export async function GET() {
  const cohorts = await prisma.cohort.findMany({
    include: {
      students: { select: { stature: true, poplitealHeight: true } },
      designs: { orderBy: { createdAt: 'desc' }, take: 1, select: { accommodationRate: true } },
      surveys: { select: { backPainScore: true, defectReported: true } },
    },
  });

  const wilayaStats = WILAYAS.map((w) => {
    const matchingCohorts = cohorts.filter((c) => c.wilayaCode === w.code);
    const liveStudents = matchingCohorts.reduce((acc, c) => acc + c.students.length, 0);
    const liveMeanStature =
      liveStudents > 0
        ? Math.round(
            (matchingCohorts.reduce(
              (acc, c) => acc + c.students.reduce((a, s) => a + s.stature, 0),
              0
            ) /
              liveStudents) *
              10
          ) / 10
        : w.baselineMeanStaturePrimaryCm;

    const designRates = matchingCohorts
      .map((c) => c.designs[0]?.accommodationRate)
      .filter((v): v is number => typeof v === 'number');

    const complianceRate =
      designRates.length > 0
        ? Math.round((designRates.reduce((a, b) => a + b, 0) / designRates.length) * 10) / 10
        : w.baselineCompliance;

    return {
      ...w,
      hasLiveSurvey: matchingCohorts.length > 0,
      liveCohortsCount: matchingCohorts.length,
      liveStudentsCount: liveStudents,
      meanStatureCm: liveMeanStature,
      complianceRate,
      alertsCount: matchingCohorts.filter((c) => (c.designs[0]?.accommodationRate ?? w.baselineCompliance) < 60).length + (w.baselineCompliance < 50 ? 1 : 0),
    };
  });

  return NextResponse.json({ wilayas: wilayaStats });
}
