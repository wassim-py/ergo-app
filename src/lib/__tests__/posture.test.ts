import { describe, expect, it, vi } from 'vitest';

vi.mock('@react-three/drei', () => ({
  Line: () => null,
  RoundedBox: () => null,
}));

import { computePostureMetrics } from '@/components/studio3d/SeatedStudentMannequin';
import { validateAndNormalizeStudent } from '../anthropometry/validation';
import { computeFurnitureDimensions } from '../ergonomics/equations';

describe('3D Seated Student Mannequin biomechanics telemetry', () => {
  const student = validateAndNormalizeStudent(
    {
      studentCode: 'BIO-1',
      age: 11,
      sex: 'F',
      stature: 145,
      sittingHeight: 76,
      poplitealHeight: 37.5,
      buttockPoplitealLen: 39.5,
      sittingElbowHeight: 21,
      hipBreadthSit: 29.5,
      thighThickness: 12.5,
      kneeHeightSit: 45.5,
    },
    'PRIMARY'
  );

  it('reports neutral ergonomic angles, flat foot contact, and safe thigh clearance for matched furniture', () => {
    const dim = computeFurnitureDimensions([student], 'SET');
    const metrics = computePostureMetrics(student, dim);

    expect(metrics.footContactOk).toBe(true);
    expect(metrics.thighClearanceOk).toBe(true);
    expect(metrics.thighClearanceMm).toBeGreaterThanOrEqual(15);
    expect(metrics.hipAngleDeg).toBe(dim.backrestAngleDeg);
    expect(metrics.kneeAngleDeg).toBeGreaterThanOrEqual(85);
    expect(metrics.kneeAngleDeg).toBeLessThanOrEqual(100);
    expect(metrics.elbowAngleDeg).toBeGreaterThanOrEqual(80);
    expect(metrics.elbowAngleDeg).toBeLessThanOrEqual(105);
  });

  it('flags dangling feet and tight thigh clearance on mismatched furniture and clamps joint angles', () => {
    const base = computeFurnitureDimensions([student], 'SET');
    const badDim = {
      ...base,
      seatHeightMm: 540, // far too tall -> feet dangle & knee angle clamps at 125
      deskHeightMm: 950, // far too tall -> elbow angle clamps at 65
      underDeskThighClearMm: 600, // less than 540 + 125 + 15 = 680 -> collision
    };
    const metrics = computePostureMetrics(student, badDim);

    expect(metrics.footContactOk).toBe(false);
    expect(metrics.thighClearanceOk).toBe(false);
    expect(metrics.thighClearanceMm).toBeLessThan(0);
    expect(metrics.kneeAngleDeg).toBe(125);
    expect(metrics.elbowAngleDeg).toBe(65);
  });
});
