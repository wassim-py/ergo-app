import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import {
  validateAndNormalizeStudent,
  type Stage,
  type StudentRecordInput,
} from '@/lib/anthropometry/validation';

export const dynamic = 'force-dynamic';

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const cohort = await prisma.cohort.findUnique({ where: { id: params.id } });
    if (!cohort) {
      return NextResponse.json({ error: 'Cohort not found' }, { status: 404 });
    }

    const body = (await req.json()) as StudentRecordInput;
    const norm = validateAndNormalizeStudent(body, cohort.stage as Stage);

    const created = await prisma.studentMeasurement.create({
      data: {
        cohortId: cohort.id,
        studentCode: norm.studentCode,
        age: norm.age,
        sex: norm.sex,
        specialNeedsProfile: norm.specialNeedsProfile,
        captureMethod: norm.captureMethod,
        stature: norm.stature,
        sittingHeight: norm.sittingHeight,
        poplitealHeight: norm.poplitealHeight,
        buttockPoplitealLen: norm.buttockPoplitealLen,
        sittingElbowHeight: norm.sittingElbowHeight,
        hipBreadthSit: norm.hipBreadthSit,
        thighThickness: norm.thighThickness,
        kneeHeightSit: norm.kneeHeightSit,
        weightKg: norm.weightKg,
        trunkLength: norm.trunkLength,
        thighLength: norm.thighLength,
        lowerLegLength: norm.lowerLegLength,
        upperArmLength: norm.upperArmLength,
        forearmLength: norm.forearmLength,
        shoulderBreadth: norm.shoulderBreadth,
        elbowToElbowBreadth: norm.elbowToElbowBreadth,
        sittingShoulderHeight: norm.sittingShoulderHeight,
        buttockKneeLength: norm.buttockKneeLength,
        wheelchairSeatHeight: norm.wheelchairSeatHeight,
        wheelchairArmrestHeight: norm.wheelchairArmrestHeight,
        wheelchairWidth: norm.wheelchairWidth,
        forwardReach: norm.forwardReach,
        hasOutlierWarning: norm.hasOutlierWarning,
        outlierNotes: norm.outlierNotes.join('; '),
      },
    });

    return NextResponse.json({ student: created, validation: norm }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const studentId = req.nextUrl.searchParams.get('studentId');
  if (!studentId) {
    return NextResponse.json({ error: 'studentId required' }, { status: 400 });
  }
  await prisma.studentMeasurement.deleteMany({
    where: { id: studentId, cohortId: params.id },
  });
  return NextResponse.json({ ok: true });
}
