import { describe, expect, it } from 'vitest';
import {
  validateAndNormalizeStudent,
  type NormalizedStudentRecord,
  type SpecialNeedsProfile,
} from '../anthropometry/validation';
import { computeFurnitureDimensions, type ComputedDimensionsMm } from '../ergonomics/equations';
import {
  buildClassroomSeatingMap,
  classifyEn1729Mark,
  computeEn1729Distribution,
  computeSmlTierAllocation,
  EN1729_SIZE_MARKS,
  evaluateCohortMismatch,
  evaluateStudentAgainstDimensions,
} from '../ergonomics/accommodation';

function makeStudent(
  code: string,
  stature: number,
  specialNeedsProfile: SpecialNeedsProfile = 'NONE'
): NormalizedStudentRecord {
  const poplitealHeight = Number((stature * 0.26).toFixed(1));
  return validateAndNormalizeStudent(
    {
      studentCode: code,
      age: stature < 142 ? 9.5 : stature < 162 ? 13 : 16.5,
      sex: 'F',
      specialNeedsProfile,
      stature,
      sittingHeight: Number((stature * 0.525).toFixed(1)),
      poplitealHeight,
      buttockPoplitealLen: Number((stature * 0.272).toFixed(1)),
      sittingElbowHeight: Number((stature * 0.145).toFixed(1)),
      hipBreadthSit: Number((stature * 0.204).toFixed(1)),
      thighThickness: Number((stature * 0.088).toFixed(1)),
      kneeHeightSit: Number((poplitealHeight + 8).toFixed(1)),
    },
    stature < 142 ? 'PRIMARY' : stature < 162 ? 'MIDDLE' : 'SECONDARY'
  );
}

describe('EN 1729 classification, mismatch diagnostics, S/M/L allocation & seating map', () => {
  it('classifies popliteal heights across all 8 official EN 1729-1:2015 size marks (Sizes 0–7)', () => {
    expect(EN1729_SIZE_MARKS).toHaveLength(8);
    expect(EN1729_SIZE_MARKS[0]).toMatchObject({ mark: 0, colorEn: 'White', seatHeightMm: 210, deskHeightMm: 400 });
    expect(EN1729_SIZE_MARKS[3]).toMatchObject({ mark: 3, colorEn: 'Yellow', seatHeightMm: 350, deskHeightMm: 590 });
    expect(EN1729_SIZE_MARKS[6]).toMatchObject({ mark: 6, colorEn: 'Blue', seatHeightMm: 460, deskHeightMm: 760 });
    expect(EN1729_SIZE_MARKS[7]).toMatchObject({ mark: 7, colorEn: 'Brown', seatHeightMm: 510, deskHeightMm: 820 });

    expect(classifyEn1729Mark(19).mark).toBe(0); // 210 mm
    expect(classifyEn1729Mark(24).mark).toBe(1); // 260 mm
    expect(classifyEn1729Mark(29).mark).toBe(2); // 310 mm
    expect(classifyEn1729Mark(33).mark).toBe(3); // 350 mm
    expect(classifyEn1729Mark(36).mark).toBe(4); // 380 mm
    expect(classifyEn1729Mark(41).mark).toBe(5); // 430 mm
    expect(classifyEn1729Mark(44).mark).toBe(6); // 460 mm
    expect(classifyEn1729Mark(49).mark).toBe(7); // 510 mm
  });

  it('computes real EN 1729 bulk classroom distribution counts + inclusive stations', () => {
    const cohort = [
      makeStudent('P1', 126, 'NONE'),
      makeStudent('P2', 130, 'NONE'),
      makeStudent('P3', 142, 'NONE'),
      makeStudent('P4', 146, 'NONE'),
      makeStudent('WC1', 140, 'WHEELCHAIR'),
      makeStudent('M1', 135, 'MOTOR_SUPPORT'),
    ];
    const dist = computeEn1729Distribution(cohort, 'SET');
    expect(dist.totalStudents).toBe(6);
    expect(dist.standardStudentsCount).toBe(4);
    expect(dist.inclusiveStudentsCount).toBe(2);
    expect(dist.buckets.reduce((a, b) => a + b.studentCount, 0)).toBe(4);
    expect(dist.procurementSummaryEn).toContain('Inclusive');
    expect(dist.procurementSummaryAr).toContain('محطة دامجة');
    expect(dist.combinedAccommodationRate).toBeGreaterThan(70);
  });

  it('detects every individual ergonomic mismatch cause and confirms ±50 mm adjustability recovery', () => {
    const student = makeStudent('STD-MID', 140);
    const idealDim = computeFurnitureDimensions([student], 'SET');

    expect(evaluateStudentAgainstDimensions(student, idealDim).fits).toBe(true);

    const seatHigh: ComputedDimensionsMm = { ...idealDim, seatHeightMm: idealDim.seatHeightMm + 45 };
    expect(evaluateStudentAgainstDimensions(student, seatHigh).reasons).toContain('SEAT_TOO_HIGH');
    // ±50 mm adjustability brings seat height back inside comfort bounds
    expect(
      evaluateStudentAgainstDimensions(student, seatHigh, 20, 50).reasons
    ).not.toContain('SEAT_TOO_HIGH');

    const seatLow: ComputedDimensionsMm = { ...idealDim, seatHeightMm: idealDim.seatHeightMm - 90 };
    expect(evaluateStudentAgainstDimensions(student, seatLow).reasons).toContain('SEAT_TOO_LOW');

    const seatDeep: ComputedDimensionsMm = { ...idealDim, seatDepthMm: idealDim.seatDepthMm + 120 };
    expect(evaluateStudentAgainstDimensions(student, seatDeep).reasons).toContain('SEAT_TOO_DEEP');

    const deskHigh: ComputedDimensionsMm = { ...idealDim, deskHeightMm: idealDim.deskHeightMm + 140 };
    expect(evaluateStudentAgainstDimensions(student, deskHigh).reasons).toContain('DESK_TOO_HIGH');

    const deskLow: ComputedDimensionsMm = { ...idealDim, deskHeightMm: idealDim.deskHeightMm - 140 };
    expect(evaluateStudentAgainstDimensions(student, deskLow).reasons).toContain('DESK_TOO_LOW');

    const thighTight: ComputedDimensionsMm = {
      ...idealDim,
      underDeskThighClearMm: idealDim.seatHeightMm + 50,
    };
    expect(evaluateStudentAgainstDimensions(student, thighTight).reasons).toContain('THIGH_TIGHT');
  });

  it('handles empty cohort gracefully in mismatch evaluation and S/M/L allocation', () => {
    const defaultDim = computeFurnitureDimensions([], 'SET');
    const emptyMismatch = evaluateCohortMismatch([], defaultDim);
    expect(emptyMismatch.totalStudents).toBe(0);
    expect(emptyMismatch.accommodationRate).toBe(100);
    expect(emptyMismatch.mismatchRate).toBe(0);
    expect(emptyMismatch.perStudent).toEqual([]);

    const emptySml = computeSmlTierAllocation([], 'SET');
    expect(emptySml.tiers.map((t) => t.tier)).toEqual(['S', 'M', 'L']);
    expect(emptySml.tiers.every((t) => t.studentCount === 0)).toBe(true);
    expect(emptySml.combinedAccommodationRate).toBe(100);
  });

  it('produces monotonically increasing S < M < L seat heights on diverse cohorts', () => {
    const diverseCohort = Array.from({ length: 24 }, (_, i) => makeStudent(`DIV-${i + 1}`, 115 + i * 2.5));
    const fixedDim = computeFurnitureDimensions(diverseCohort, 'SET');
    const fixedEval = evaluateCohortMismatch(diverseCohort, fixedDim);
    const sml = computeSmlTierAllocation(diverseCohort, 'SET');

    expect(fixedEval.accommodationRate + fixedEval.mismatchRate).toBeCloseTo(100, 1);
    expect(fixedEval.perStudent).toHaveLength(24);
    expect(sml.tiers[0].dimensions.seatHeightMm).toBeLessThan(sml.tiers[1].dimensions.seatHeightMm);
    expect(sml.tiers[1].dimensions.seatHeightMm).toBeLessThan(sml.tiers[2].dimensions.seatHeightMm);
    expect(sml.tiers.reduce((a, t) => a + t.studentCount, 0)).toBe(24);
    expect(sml.combinedAccommodationRate).toBeGreaterThan(fixedEval.accommodationRate);
  });

  it('handles tiny 1-student cohort in S/M/L allocation without crashing', () => {
    const single = [makeStudent('ONE-1', 138)];
    const sml = computeSmlTierAllocation(single, 'CHAIR');
    expect(sml.tiers.reduce((a, t) => a + t.studentCount, 0)).toBe(1);
    expect(sml.combinedAccommodationRate).toBeGreaterThanOrEqual(0);
    expect(Number.isNaN(sml.combinedAccommodationRate)).toBe(false);
  });

  it('prioritizes LOW_VISION and WHEELCHAIR students into front classroom rows and orders rest by stature', () => {
    const students = [
      makeStudent('TALL-1', 170, 'NONE'),
      makeStudent('MID-1', 150, 'NONE'),
      makeStudent('SHORT-1', 128, 'NONE'),
      makeStudent('VISION-1', 165, 'LOW_VISION'),
      makeStudent('CHAIR-1', 168, 'WHEELCHAIR'),
      makeStudent('ADHD-1', 142, 'ADHD'),
    ];

    const map = buildClassroomSeatingMap(students, '18C4A', 3);

    expect(map).toHaveLength(6);
    // Row 1 must contain LOW_VISION and WHEELCHAIR ahead of taller NONE students
    const row1Codes = map.filter((s) => s.row === 1).map((s) => s.studentCode);
    expect(row1Codes).toContain('VISION-1');
    expect(row1Codes).toContain('CHAIR-1');

    // Special-needs students receive the INCLUSIVE tier and purple badge
    const inclusiveSlots = map.filter((s) =>
      ['VISION-1', 'CHAIR-1', 'ADHD-1'].includes(s.studentCode)
    );
    for (const slot of inclusiveSlots) {
      expect(slot.tier).toBe('INCLUSIVE');
      expect(slot.colorHex).toBe('#7C3AED');
    }

    // Tallest non-priority student is placed in the last slot (Row 2, Col 3)
    const lastSlot = map[map.length - 1];
    expect(lastSlot.studentCode).toBe('TALL-1');
    expect(lastSlot.row).toBe(2);
    expect(lastSlot.col).toBe(3);
    expect(lastSlot.assetCode).toMatch(/^18C4A-(S|M|L|INCLUSIVE)-06$/);
  });
});
