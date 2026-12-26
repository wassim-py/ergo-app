import React from 'react';
import Link from 'next/link';
import QRCode from 'qrcode';
import { prisma } from '@/lib/db';
import type { ComputedDimensionsMm } from '@/lib/ergonomics/equations';
import {
  computeEn1729Distribution,
  type En1729DistributionReport,
  type MismatchBreakdown,
  type TierSpec,
} from '@/lib/ergonomics/accommodation';
import {
  computeStructuralMaterialSpec,
  type StructuralMaterialSpec,
} from '@/lib/ergonomics/materials';
import {
  validateAndNormalizeStudent,
  type SpecialNeedsProfile,
  type Stage,
} from '@/lib/anthropometry/validation';
import { ReportDossierView } from '@/components/reports/ReportDossierView';

export const dynamic = 'force-dynamic';

export default async function ReportPage({
  params,
}: {
  params: { designId: string };
}) {
  const design = await prisma.furnitureDesign.findUnique({
    where: { id: params.designId },
    include: {
      cohort: { include: { students: true } },
      certificates: { orderBy: { issuedAt: 'desc' }, take: 1 },
      ruleProfile: true,
    },
  });

  if (!design) {
    return (
      <div className="min-h-screen flex items-center justify-center p-8">
        <div className="text-center space-y-3">
          <h1 className="text-xl font-bold">Design Dossier Not Found</h1>
          <Link href="/studio" className="text-sm text-cad underline">
            Return to 3D Studio
          </Link>
        </div>
      </div>
    );
  }

  const parsedDim = JSON.parse(design.dimensionsJson) as {
    primary: ComputedDimensionsMm;
    tiers?: TierSpec[];
    materialSpec?: StructuralMaterialSpec;
    en1729Distribution?: En1729DistributionReport;
  };
  const d = parsedDim.primary;
  const mismatch = JSON.parse(design.mismatchBreakdownJson) as MismatchBreakdown;

  const cohortStage = (design.cohort.stage as Stage) || 'PRIMARY';
  const normalizedStudents = design.cohort.students.map((s) =>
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
        wheelchairSeatHeight: s.wheelchairSeatHeight,
        wheelchairArmrestHeight: s.wheelchairArmrestHeight,
        wheelchairWidth: s.wheelchairWidth,
        forwardReach: s.forwardReach,
      },
      cohortStage
    )
  );

  const inclusiveVariant = (design.inclusiveVariant as SpecialNeedsProfile) || 'NONE';

  const materialSpec =
    parsedDim.materialSpec ??
    computeStructuralMaterialSpec(normalizedStudents, cohortStage, inclusiveVariant, d);

  const en1729Dist =
    parsedDim.en1729Distribution ?? computeEn1729Distribution(normalizedStudents, 'SET');

  const certCode = design.certificates[0]?.certCode ?? `DRAFT-${design.id.slice(-6).toUpperCase()}`;
  const verifyPath = `/verify/${encodeURIComponent(certCode)}`;
  const qrDataUrl = await QRCode.toDataURL(`http://localhost:3000${verifyPath}`, {
    width: 140,
    margin: 1,
  });

  return (
    <ReportDossierView
      designId={design.id}
      title={design.title}
      createdAtIso={design.createdAt.toISOString()}
      accommodationRate={design.accommodationRate}
      inclusiveVariant={inclusiveVariant}
      cohortName={design.cohort.name}
      cohortNameAr={design.cohort.nameAr}
      schoolName={design.cohort.schoolName}
      wilayaCode={design.cohort.wilayaCode}
      wilayaName={design.cohort.wilayaName}
      cohortStage={cohortStage}
      studentCount={design.cohort.students.length}
      certCode={certCode}
      verifyPath={verifyPath}
      qrDataUrl={qrDataUrl}
      dimensions={d}
      tiers={parsedDim.tiers}
      mismatch={mismatch}
      materialSpec={materialSpec}
      en1729Dist={en1729Dist}
    />
  );
}
