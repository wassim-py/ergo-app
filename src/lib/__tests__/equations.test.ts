import { describe, expect, it } from 'vitest';
import { validateAndNormalizeStudent } from '../anthropometry/validation';
import {
  computeFurnitureDimensions,
  DEFAULT_ERGONOMIC_RULES,
  getHealthAndMaterialAdvice,
  type ErgonomicRuleConfig,
} from '../ergonomics/equations';
import { computeSmlTierAllocation, evaluateCohortMismatch } from '../ergonomics/accommodation';

const sampleCohort = Array.from({ length: 20 }, (_, i) => {
  const stature = 128 + i * 1.4;
  return validateAndNormalizeStudent(
    {
      studentCode: `JIL-${i + 1}`,
      age: 9.5 + (i % 3) * 0.5,
      sex: i % 2 === 0 ? 'F' : 'M',
      stature,
      sittingHeight: Number((stature * 0.525).toFixed(1)),
      poplitealHeight: Number((stature * 0.26).toFixed(1)),
      buttockPoplitealLen: Number((stature * 0.272).toFixed(1)),
      sittingElbowHeight: Number((stature * 0.145).toFixed(1)),
      hipBreadthSit: Number((stature * 0.204).toFixed(1)),
      thighThickness: Number((stature * 0.088).toFixed(1)),
      kneeHeightSit: Number((stature * 0.315).toFixed(1)),
    },
    'PRIMARY'
  );
});

describe('12-equation ISO 5970 / EN 1729 ergonomic engine', () => {
  it('exposes 12 default ergonomic rules with valid metadata', () => {
    expect(DEFAULT_ERGONOMIC_RULES).toHaveLength(12);
    expect(new Set(DEFAULT_ERGONOMIC_RULES.map((r) => r.id)).size).toBe(12);
  });

  it('derives valid mm dimensions across all 12 rules without NaN', () => {
    const dim = computeFurnitureDimensions(sampleCohort, 'SET', DEFAULT_ERGONOMIC_RULES);
    expect(dim.seatHeightMm).toBeGreaterThan(320);
    expect(dim.seatHeightMm).toBeLessThan(430);
    expect(dim.deskHeightMm).toBe(dim.seatHeightMm + dim.seatDeskDiffMm);
    expect(dim.underDeskThighClearMm).toBeLessThan(dim.deskHeightMm);
    expect(dim.deskWidthMm).toBeGreaterThanOrEqual(600);
    expect(dim.deskDepthMm).toBeGreaterThanOrEqual(450);
    expect(dim.underDeskKneeDepthMm).toBeGreaterThanOrEqual(420);
    expect(dim.apronMaxThicknessMm).toBeGreaterThanOrEqual(18);
    expect(dim.backrestAngleDeg).toBe(100);
    expect(dim.seatAngleDeg).toBe(-2);

    const doubleDim = computeFurnitureDimensions(sampleCohort, 'DOUBLE_DESK', DEFAULT_ERGONOMIC_RULES);
    expect(doubleDim.deskWidthMm).toBe(dim.deskWidthMm * 2);
  });

  it('returns valid fallback dimensions for an empty student cohort', () => {
    const dim = computeFurnitureDimensions([], 'SINGLE_DESK');
    expect(dim.seatHeightMm).toBeGreaterThan(300);
    expect(dim.deskHeightMm).toBeGreaterThan(dim.seatHeightMm);
    expect(dim.deskWidthMm).toBeGreaterThanOrEqual(600);
    for (const [k, v] of Object.entries(dim)) {
      if (typeof v === 'number') {
        expect(Number.isFinite(v), `${k} should be finite`).toBe(true);
      }
    }
  });

  it('respects custom rule overrides and enforces >= 20 mm desk-to-thigh apron clearance', () => {
    const customRules: ErgonomicRuleConfig[] = DEFAULT_ERGONOMIC_RULES.map((r) => {
      if (r.id === 'R01_SH') return { ...r, targetPercentile: 'p50', offsetMm: 35 };
      if (r.id === 'R08_DH') return { ...r, multiplier: 0.2, offsetMm: 0 }; // artificially low desk
      if (r.id === 'R10_UTC') return { ...r, offsetMm: 60 }; // high thigh clearance
      return r;
    });

    const baseDim = computeFurnitureDimensions(sampleCohort, 'SET', DEFAULT_ERGONOMIC_RULES);
    const customDim = computeFurnitureDimensions(sampleCohort, 'SET', customRules);

    expect(customDim.seatHeightMm).toBeGreaterThan(baseDim.seatHeightMm);
    // Engine automatically raises deskHeightMm to preserve at least 20 mm above UTC
    expect(customDim.deskHeightMm - customDim.underDeskThighClearMm).toBeGreaterThanOrEqual(20);
  });

  it('allocates all N students cleanly across S/M/L tiers and outperforms fixed sizing', () => {
    const fixedDim = computeFurnitureDimensions(sampleCohort, 'SET');
    const fixedEval = evaluateCohortMismatch(sampleCohort, fixedDim);
    const sml = computeSmlTierAllocation(sampleCohort, 'SET');

    const totalAssigned = sml.tiers.reduce((acc, t) => acc + t.studentCount, 0);
    expect(totalAssigned).toBe(sampleCohort.length);
    expect(sml.combinedAccommodationRate).toBeGreaterThanOrEqual(fixedEval.accommodationRate);
    expect(fixedEval.adjustableAccommodationRate).toBeGreaterThanOrEqual(fixedEval.accommodationRate);
  });

  it('applies all 5 inclusive special-needs overrides (WHEELCHAIR, MOTOR_SUPPORT, ADHD, LUMBAR, LOW_VISION)', () => {
    const adaDim = computeFurnitureDimensions(sampleCohort, 'TABLE', DEFAULT_ERGONOMIC_RULES, 'WHEELCHAIR', {
      wheelchairSeatHeightCm: 48,
      wheelchairArmrestHeightCm: 68,
      wheelchairWidthCm: 65,
      forwardReachCm: 42,
      hasErgonomicCutout: true,
      hasTiltableTop: true,
      deskTiltDeg: 15,
    });
    expect(adaDim.deskHeightMm).toBeGreaterThanOrEqual(750);
    expect(adaDim.underDeskThighClearMm).toBeGreaterThanOrEqual(700);
    expect(adaDim.deskWidthMm).toBeGreaterThanOrEqual(850);
    expect(adaDim.wheelchairAccessWidthMm).toBeGreaterThanOrEqual(780);
    expect(adaDim.wheelchairKneeDepthMm).toBeGreaterThanOrEqual(500);
    expect(adaDim.ergonomicCutoutWidthMm).toBeGreaterThan(300);
    expect(adaDim.ergonomicCutoutDepthMm).toBe(120);
    expect(adaDim.adjustableHeightRangeMm).toEqual([650, 850]);
    expect(adaDim.seatHeightMm).toBeLessThanOrEqual(440);
    expect(adaDim.isWheelchairAccessible).toBe(true);

    const motorDim = computeFurnitureDimensions(sampleCohort, 'SET', DEFAULT_ERGONOMIC_RULES, 'MOTOR_SUPPORT');
    expect(motorDim.hasLateralThoracicSupport).toBe(true);
    expect(motorDim.armrestHeightMm).toBeGreaterThanOrEqual(180);
    expect(motorDim.armrestHeightMm).toBeLessThanOrEqual(240);
    expect(motorDim.hasAdjustableFootrest).toBe(true);
    expect(motorDim.hasHeadrest).toBe(true);
    expect(motorDim.hasSafetyHarness).toBe(true);
    expect(motorDim.deskTiltDeg).toBe(15);

    const adhdDim = computeFurnitureDimensions(sampleCohort, 'SET', DEFAULT_ERGONOMIC_RULES, 'ADHD');
    expect(adhdDim.hasSwingingFootrest).toBe(true);
    expect(adhdDim.hasFootFidgetBand).toBe(true);
    expect(adhdDim.hasActiveWobbleSeat).toBe(true);

    const lumbarDim = computeFurnitureDimensions(sampleCohort, 'CHAIR', DEFAULT_ERGONOMIC_RULES, 'LUMBAR');
    expect(lumbarDim.backrestAngleDeg).toBe(110);
    expect(lumbarDim.lumbarBolsterHeightMm).toBe(Math.round(lumbarDim.backrestHeightMm * 0.48));

    const lowVisionDim = computeFurnitureDimensions(sampleCohort, 'SINGLE_DESK', DEFAULT_ERGONOMIC_RULES, 'LOW_VISION');
    expect(lowVisionDim.isMatteHighContrast).toBe(true);
    expect(lowVisionDim.hasTactileAntiSlipLip).toBe(true);
    expect(lowVisionDim.hasReadingBookStand).toBe(true);
    expect(lowVisionDim.readingStandAngleDeg).toBeGreaterThanOrEqual(15);
    expect(lowVisionDim.edgeContrastLrvMin).toBe(30);
    expect(lowVisionDim.deskTiltDeg).toBe(12);
  });

  it('produces bilingual sitting-risk and material recommendations across thresholds', () => {
    const low = getHealthAndMaterialAdvice(30, 'NONE');
    expect(low.sittingRiskLevel).toBe('LOW');
    expect(low.materialsEn).toHaveLength(3);
    expect(low.materialsAr).toHaveLength(3);

    const mod = getHealthAndMaterialAdvice(45, 'NONE');
    expect(mod.sittingRiskLevel).toBe('MODERATE');

    const high = getHealthAndMaterialAdvice(60, 'LOW_VISION');
    expect(high.sittingRiskLevel).toBe('HIGH');
    expect(high.breakRecommendationEn).toContain('60 min');
    expect(high.breakRecommendationAr).toContain('60 د');
    expect(high.materialsEn.some((m) => m.includes('anti-glare'))).toBe(true);
    expect(high.materialsAr.some((m) => m.includes('WCAG'))).toBe(true);
  });
});
