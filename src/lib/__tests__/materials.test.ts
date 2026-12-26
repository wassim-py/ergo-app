import { describe, expect, it } from 'vitest';
import { validateAndNormalizeStudent, type Stage } from '../anthropometry/validation';
import { computeFurnitureDimensions } from '../ergonomics/equations';
import { computeStructuralMaterialSpec, STAGE_MATERIAL_TIERS } from '../ergonomics/materials';

function makeStudentWithWeight(weightKg: number, stature: number, stage: Stage) {
  const ph = Number((stature * 0.258).toFixed(1));
  return validateAndNormalizeStudent(
    {
      studentCode: `W-${weightKg}`,
      age: stage === 'KINDERGARTEN' ? 4.5 : stage === 'PRIMARY' ? 9 : stage === 'MIDDLE' ? 13 : stage === 'SECONDARY' ? 16.5 : 20,
      sex: 'M',
      stature,
      weightKg,
      sittingHeight: Number((stature * 0.524).toFixed(1)),
      poplitealHeight: ph,
      buttockPoplitealLen: Number((stature * 0.272).toFixed(1)),
      sittingElbowHeight: Number((stature * 0.146).toFixed(1)),
      hipBreadthSit: Number((stature * 0.205).toFixed(1)),
      thighThickness: Number((stature * 0.088).toFixed(1)),
      kneeHeightSit: Number((ph + 7.5).toFixed(1)),
    },
    stage
  );
}

describe('EN 1729-2 Stage × Weight Manufacturing Material Engine', () => {
  it('differentiates manufacturing materials, tube gauge, and safety radius monotonically across all 5 stages', () => {
    const kg = computeStructuralMaterialSpec([makeStudentWithWeight(18, 105, 'KINDERGARTEN')], 'KINDERGARTEN');
    const pri = computeStructuralMaterialSpec([makeStudentWithWeight(31, 134, 'PRIMARY')], 'PRIMARY');
    const mid = computeStructuralMaterialSpec([makeStudentWithWeight(49, 155, 'MIDDLE')], 'MIDDLE');
    const sec = computeStructuralMaterialSpec([makeStudentWithWeight(68, 172, 'SECONDARY')], 'SECONDARY');
    const uni = computeStructuralMaterialSpec([makeStudentWithWeight(78, 178, 'UNIVERSITY')], 'UNIVERSITY');

    expect(kg.weightEscalated).toBe(false);
    expect(pri.weightEscalated).toBe(false);
    expect(sec.weightEscalated).toBe(false);

    // Steel tube diameter & static load increase from Kindergarten -> Primary -> Middle -> Secondary -> University
    expect(kg.steelTubeDiaMm).toBeLessThan(pri.steelTubeDiaMm);
    expect(pri.steelTubeDiaMm).toBeLessThan(mid.steelTubeDiaMm);
    expect(mid.steelTubeDiaMm).toBeLessThan(sec.steelTubeDiaMm);
    expect(sec.steelTubeDiaMm).toBeLessThan(uni.steelTubeDiaMm);

    expect(kg.designStaticLoadKg).toBeLessThan(pri.designStaticLoadKg);
    expect(pri.designStaticLoadKg).toBeLessThan(sec.designStaticLoadKg);
    expect(sec.designStaticLoadKg).toBeLessThan(uni.designStaticLoadKg);

    // Child safety edge radius is widest in Kindergarten/Primary and sharper in Secondary
    expect(kg.edgeRadiusMm).toBeGreaterThan(pri.edgeRadiusMm);
    expect(pri.edgeRadiusMm).toBeGreaterThan(sec.edgeRadiusMm);

    // Primary uses lightweight PP/birch while Secondary uses heavy-duty HPL/solid beech
    expect(pri.seatShellEn).toMatch(/Polypropylene|Birch/i);
    expect(sec.desktopMaterialEn).toMatch(/Phenolic|High-Density/i);
  });

  it('automatically escalates steel gauge and load class when cohort P95/max weight exceeds nominal stage bounds', () => {
    // Primary cohort containing heavy students exceeding PRIMARY nominal max (55 kg)
    const heavyPrimaryCohort = [
      makeStudentWithWeight(32, 134, 'PRIMARY'),
      makeStudentWithWeight(38, 140, 'PRIMARY'),
      makeStudentWithWeight(61, 152, 'PRIMARY'),
    ];

    const spec = computeStructuralMaterialSpec(heavyPrimaryCohort, 'PRIMARY');
    expect(spec.weightEscalated).toBe(true);
    expect(spec.effectiveTier).toBe('MIDDLE');
    expect(spec.steelTubeDiaMm).toBe(STAGE_MATERIAL_TIERS.MIDDLE.steelTubeDiaMm);
    expect(spec.designStaticLoadKg).toBeGreaterThanOrEqual(110);
    expect(spec.escalationReasonEn).toContain('automatically upgraded');
    expect(spec.escalationReasonAr).toContain('ترقية');
  });

  it('generates inclusive BOM cut-list hardware rows for WHEELCHAIR, MOTOR_SUPPORT, LOW_VISION, and ADHD', () => {
    const cohort = [makeStudentWithWeight(42, 144, 'PRIMARY')];

    const wcDims = computeFurnitureDimensions(cohort, 'TABLE', undefined, 'WHEELCHAIR');
    const wcSpec = computeStructuralMaterialSpec(cohort, 'PRIMARY', 'WHEELCHAIR', wcDims);
    expect(wcSpec.deskFrameSpecEn).toContain('C-Frame');
    expect(wcSpec.cutList.some((r) => r.code === 'ADA-01' && r.isInclusivePart)).toBe(true);
    expect(wcSpec.cutList[0].dimensionsSpec).toContain('Cutout');

    const motorDims = computeFurnitureDimensions(cohort, 'SET', undefined, 'MOTOR_SUPPORT');
    const motorSpec = computeStructuralMaterialSpec(cohort, 'PRIMARY', 'MOTOR_SUPPORT', motorDims);
    expect(motorSpec.cutList.some((r) => r.code === 'INC-01')).toBe(true);
    expect(motorSpec.cutList.some((r) => r.code === 'INC-02')).toBe(true);

    const visDims = computeFurnitureDimensions(cohort, 'SET', undefined, 'LOW_VISION');
    const visSpec = computeStructuralMaterialSpec(cohort, 'PRIMARY', 'LOW_VISION', visDims);
    expect(visSpec.desktopMaterialEn).toContain('LRV');
    expect(visSpec.cutList.some((r) => r.code === 'VIS-01')).toBe(true);

    const adhdDims = computeFurnitureDimensions(cohort, 'SET', undefined, 'ADHD');
    const adhdSpec = computeStructuralMaterialSpec(cohort, 'PRIMARY', 'ADHD', adhdDims);
    expect(adhdSpec.cutList.some((r) => r.code === 'NEU-01')).toBe(true);
  });
});
