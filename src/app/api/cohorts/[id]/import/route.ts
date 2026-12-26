import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { buildExcelTemplateBuffer, parseSpreadsheetBuffer } from '@/lib/exporters/excel-io';
import { validateAndNormalizeStudent, type Stage } from '@/lib/anthropometry/validation';

export const dynamic = 'force-dynamic';

export async function GET() {
  const buf = buildExcelTemplateBuffer();
  return new NextResponse(new Uint8Array(buf), {
    status: 200,
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="qawam-anthropometry-template.xlsx"',
    },
  });
}

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const cohort = await prisma.cohort.findUnique({ where: { id: params.id } });
    if (!cohort) {
      return NextResponse.json({ error: 'Cohort not found' }, { status: 404 });
    }

    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    if (!file) {
      return NextResponse.json({ error: 'Spreadsheet file required' }, { status: 400 });
    }

    const buffer = await file.arrayBuffer();
    const parsed = parseSpreadsheetBuffer(buffer);
    if (parsed.length === 0) {
      return NextResponse.json({ error: 'No valid student rows found in file' }, { status: 400 });
    }

    const normalizedRows = parsed.map((row) =>
      validateAndNormalizeStudent(row, cohort.stage as Stage)
    );

    await prisma.studentMeasurement.createMany({
      data: normalizedRows.map((norm) => ({
        cohortId: cohort.id,
        studentCode: norm.studentCode,
        age: norm.age,
        sex: norm.sex,
        specialNeedsProfile: norm.specialNeedsProfile,
        captureMethod: 'EXCEL',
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
      })),
    });

    return NextResponse.json({
      importedCount: normalizedRows.length,
      outlierCount: normalizedRows.filter((r) => r.hasOutlierWarning).length,
    });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
