import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import {
  validateAndNormalizeStudent,
  type SpecialNeedsProfile,
  type Stage,
} from '@/lib/anthropometry/validation';
import {
  computeFurnitureDimensions,
  DEFAULT_ERGONOMIC_RULES,
  type ErgonomicRuleConfig,
  type FurnitureType,
  type SizingMode,
} from '@/lib/ergonomics/equations';
import {
  buildClassroomSeatingMap,
  computeSmlTierAllocation,
  evaluateCohortMismatch,
} from '@/lib/ergonomics/accommodation';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const cohortId = req.nextUrl.searchParams.get('cohortId');
  const designs = await prisma.furnitureDesign.findMany({
    where: cohortId ? { cohortId } : undefined,
    orderBy: { createdAt: 'desc' },
    include: {
      cohort: {
        select: { id: true, name: true, nameAr: true, wilayaName: true, classroomLabel: true, stage: true },
      },
      certificates: true,
      chairAssets: true,
    },
  });
  return NextResponse.json({ designs });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const cohort = await prisma.cohort.findUnique({
      where: { id: String(body.cohortId) },
      include: { students: true },
    });

    if (!cohort) {
      return NextResponse.json({ error: 'Cohort not found' }, { status: 404 });
    }

    const furnitureType = (body.furnitureType || 'SET') as FurnitureType;
    const sizingMode = (body.sizingMode || 'SML_3TIER') as SizingMode;
    const inclusiveVariant = (body.inclusiveVariant || 'NONE') as SpecialNeedsProfile;
    const customRules = Array.isArray(body.rules)
      ? (body.rules as ErgonomicRuleConfig[])
      : DEFAULT_ERGONOMIC_RULES;

    const normalizedStudents = cohort.students.map((s) =>
      validateAndNormalizeStudent(
        {
          id: s.id,
          studentCode: s.studentCode,
          age: s.age,
          sex: s.sex as 'M' | 'F',
          specialNeedsProfile: s.specialNeedsProfile as SpecialNeedsProfile,
          captureMethod: s.captureMethod as 'MANUAL' | 'EXCEL' | 'CAMERA',
          stature: s.stature,
          sittingHeight: s.sittingHeight,
          poplitealHeight: s.poplitealHeight,
          buttockPoplitealLen: s.buttockPoplitealLen,
          sittingElbowHeight: s.sittingElbowHeight,
          hipBreadthSit: s.hipBreadthSit,
          thighThickness: s.thighThickness,
          kneeHeightSit: s.kneeHeightSit,
          weightKg: s.weightKg,
          trunkLength: s.trunkLength,
          thighLength: s.thighLength,
          lowerLegLength: s.lowerLegLength,
          upperArmLength: s.upperArmLength,
          forearmLength: s.forearmLength,
          shoulderBreadth: s.shoulderBreadth,
          elbowToElbowBreadth: s.elbowToElbowBreadth,
          sittingShoulderHeight: s.sittingShoulderHeight,
          buttockKneeLength: s.buttockKneeLength,
        },
        cohort.stage as Stage
      )
    );

    const dims = computeFurnitureDimensions(
      normalizedStudents,
      furnitureType,
      customRules,
      inclusiveVariant
    );
    const mismatch = evaluateCohortMismatch(normalizedStudents, dims);
    const sml = computeSmlTierAllocation(normalizedStudents, furnitureType, customRules);
    const prefix = `${cohort.wilayaCode}${cohort.classroomLabel.replace(/[^A-Z0-9]/gi, '').slice(0, 4).toUpperCase()}`;
    const seatingMap = buildClassroomSeatingMap(normalizedStudents, prefix);

    const effectiveAcc =
      sizingMode === 'SML_3TIER'
        ? sml.combinedAccommodationRate
        : sizingMode === 'ADJUSTABLE'
        ? mismatch.adjustableAccommodationRate
        : mismatch.accommodationRate;

    const design = await prisma.furnitureDesign.create({
      data: {
        cohortId: cohort.id,
        title: String(body.title || `${cohort.wilayaName} ${cohort.classroomLabel} — ${furnitureType}`).trim(),
        furnitureType,
        sizingMode,
        inclusiveVariant,
        dimensionsJson: JSON.stringify({ primary: dims, tiers: sml.tiers }),
        accommodationRate: effectiveAcc,
        mismatchBreakdownJson: JSON.stringify(mismatch),
        seatingMapJson: JSON.stringify(seatingMap),
      },
      include: {
        cohort: true,
        certificates: true,
        chairAssets: true,
      },
    });

    // Generate QR chair assets for the newly saved design
    for (const slot of seatingMap.slice(0, 20)) {
      const uniqueAssetCode = `${design.id.slice(-4).toUpperCase()}-${slot.assetCode}`;
      await prisma.chairAsset.upsert({
        where: { assetCode: uniqueAssetCode },
        update: {},
        create: {
          assetCode: uniqueAssetCode,
          designId: design.id,
          sizeLabel: slot.tier,
          colorHex: slot.colorHex,
          rowIndex: slot.row,
          colIndex: slot.col,
        },
      });
    }

    return NextResponse.json({ design }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
