import { describe, expect, it } from 'vitest';
import {
  ALL_MEASUREMENT_KEYS,
  CORE_MEASUREMENT_KEYS,
  EXTENDED_MEASUREMENT_KEYS,
  inferStageFromAge,
  validateAndNormalizeStudent,
  type StudentRecordInput,
} from '../anthropometry/validation';

function makeValidPrimaryStudent(overrides: Partial<StudentRecordInput> = {}): StudentRecordInput {
  return {
    studentCode: 'PRI-001',
    age: 9.5,
    sex: 'F',
    stature: 135,
    sittingHeight: 71,
    poplitealHeight: 35,
    buttockPoplitealLen: 37,
    sittingElbowHeight: 19.5,
    hipBreadthSit: 27,
    thighThickness: 11.5,
    kneeHeightSit: 42.5,
    ...overrides,
  };
}

describe('Anthropometric validation & normalization', () => {
  it('exports 8 core, 10 extended, and 18 total measurement keys', () => {
    expect(CORE_MEASUREMENT_KEYS).toHaveLength(8);
    expect(EXTENDED_MEASUREMENT_KEYS).toHaveLength(10);
    expect(ALL_MEASUREMENT_KEYS).toHaveLength(18);
    expect(new Set(ALL_MEASUREMENT_KEYS).size).toBe(18);
  });

  it('infers school stage accurately from student age boundaries', () => {
    expect(inferStageFromAge(6)).toBe('PRIMARY');
    expect(inferStageFromAge(11.1)).toBe('PRIMARY');
    expect(inferStageFromAge(11.2)).toBe('MIDDLE');
    expect(inferStageFromAge(15.1)).toBe('MIDDLE');
    expect(inferStageFromAge(15.2)).toBe('SECONDARY');
    expect(inferStageFromAge(18)).toBe('SECONDARY');
  });

  it('normalizes a valid Essential-Mode student and estimates all 10 extended fields', () => {
    const out = validateAndNormalizeStudent(makeValidPrimaryStudent(), 'PRIMARY');

    expect(out.hasOutlierWarning).toBe(false);
    expect(out.outlierNotes).toEqual([]);
    expect(out.specialNeedsProfile).toBe('NONE');
    expect(out.captureMethod).toBe('MANUAL');
    expect(out.estimatedFields).toHaveLength(10);
    expect(out.estimatedFields).toEqual(
      expect.arrayContaining([
        'weightKg',
        'sittingShoulderHeight',
        'trunkLength',
        'thighLength',
        'lowerLegLength',
        'upperArmLength',
        'forearmLength',
        'shoulderBreadth',
        'elbowToElbowBreadth',
        'buttockKneeLength',
      ])
    );

    // Check Drillis & Contini proportional formulas
    expect(out.weightKg).toBe(Number((Math.pow(1.35, 2) * 16.8).toFixed(1)));
    expect(out.sittingShoulderHeight).toBe(Number((71 * 0.655).toFixed(1)));
    expect(out.lowerLegLength).toBe(35);
    expect(out.buttockKneeLength).toBe(Number((37 * 1.22).toFixed(1)));
  });

  it('preserves explicitly provided extended measurements and marks zero estimated fields', () => {
    const out = validateAndNormalizeStudent(
      makeValidPrimaryStudent({
        age: 16.5,
        stature: 172,
        sittingHeight: 89,
        poplitealHeight: 44,
        buttockPoplitealLen: 46,
        sittingElbowHeight: 24,
        hipBreadthSit: 34,
        thighThickness: 14.5,
        kneeHeightSit: 53,
        weightKg: 62.34,
        trunkLength: 52.12,
        thighLength: 42.0,
        lowerLegLength: 44.0,
        upperArmLength: 32.0,
        forearmLength: 43.5,
        shoulderBreadth: 41.0,
        elbowToElbowBreadth: 46.0,
        sittingShoulderHeight: 58.2,
        buttockKneeLength: 56.4,
        specialNeedsProfile: 'LUMBAR',
        captureMethod: 'CAMERA',
      }),
      'SECONDARY'
    );

    expect(out.hasOutlierWarning).toBe(false);
    expect(out.estimatedFields).toEqual([]);
    expect(out.weightKg).toBe(62.3);
    expect(out.trunkLength).toBe(52.1);
    expect(out.specialNeedsProfile).toBe('LUMBAR');
    expect(out.captureMethod).toBe('CAMERA');
  });

  it('uses different BMI factors per stage when estimating weight', () => {
    const primary = validateAndNormalizeStudent(makeValidPrimaryStudent({ stature: 145 }), 'PRIMARY');
    const middle = validateAndNormalizeStudent(
      makeValidPrimaryStudent({ age: 13, stature: 145, sittingHeight: 76, poplitealHeight: 37, kneeHeightSit: 45 }),
      'MIDDLE'
    );
    const secondary = validateAndNormalizeStudent(
      makeValidPrimaryStudent({ age: 16, stature: 145, sittingHeight: 76, poplitealHeight: 37, kneeHeightSit: 45 }),
      'SECONDARY'
    );

    expect(primary.weightKg).toBeLessThan(middle.weightKg);
    expect(middle.weightKg).toBeLessThan(secondary.weightKg);
  });

  it('flags age, stage-band, anatomical proportion, and core field range violations', () => {
    const bad = validateAndNormalizeStudent(
      {
        studentCode: 'ERR-1',
        age: 3, // < 5
        sex: 'M',
        stature: 170, // outside PRIMARY max (162)
        sittingHeight: 130, // >= 0.72 * stature
        poplitealHeight: 80, // > 60 and >= 0.45 * stature
        buttockPoplitealLen: 15, // < 22
        sittingElbowHeight: 40, // > 36
        hipBreadthSit: 12, // < 18
        thighThickness: 30, // > 26
        kneeHeightSit: 70, // <= poplitealHeight
        weightKg: 90, // outside PRIMARY max (65)
      },
      'PRIMARY'
    );

    expect(bad.hasOutlierWarning).toBe(true);
    expect(bad.outlierNotes.some((n) => n.includes('Age'))).toBe(true);
    expect(bad.outlierNotes.some((n) => n.includes('PRIMARY expected band'))).toBe(true);
    expect(bad.outlierNotes.some((n) => n.includes('Popliteal height'))).toBe(true);
    expect(bad.outlierNotes.some((n) => n.includes('45% of stature'))).toBe(true);
    expect(bad.outlierNotes.some((n) => n.includes('knee height'))).toBe(true);
    expect(bad.outlierNotes.some((n) => n.includes('Sitting height ratio'))).toBe(true);
    expect(bad.outlierNotes.some((n) => n.includes('Buttock–popliteal'))).toBe(true);
    expect(bad.outlierNotes.some((n) => n.includes('Sitting elbow height'))).toBe(true);
    expect(bad.outlierNotes.some((n) => n.includes('Sitting hip breadth'))).toBe(true);
    expect(bad.outlierNotes.some((n) => n.includes('Thigh thickness'))).toBe(true);
    expect(bad.outlierNotes.some((n) => n.includes('Weight'))).toBe(true);
  });

  it('flags popliteal height outside stage band even when globally plausible', () => {
    const out = validateAndNormalizeStudent(
      makeValidPrimaryStudent({ poplitealHeight: 47, kneeHeightSit: 54 }),
      'PRIMARY'
    );
    expect(out.hasOutlierWarning).toBe(true);
    expect(out.outlierNotes.some((n) => n.includes('Popliteal height 47 cm outside PRIMARY'))).toBe(true);
  });
});
