import { describe, expect, it } from 'vitest';
import {
  buildHistogramWithNormalCurve,
  computeRegression,
  computeVariableStats,
  extractCohortVariableValues,
  percentile,
  round2,
} from '../statistics/descriptive';
import { validateAndNormalizeStudent } from '../anthropometry/validation';

describe('Descriptive statistics engine', () => {
  it('computes exact N, mean, median, SD, CV, and P5-P95 percentiles', () => {
    const data = [32, 34, 35, 36, 36, 37, 38, 39, 41, 42];
    const stats = computeVariableStats(data, 'poplitealHeight');

    expect(stats.n).toBe(10);
    expect(stats.mean).toBe(37);
    expect(stats.median).toBe(36.5);
    expect(stats.min).toBe(32);
    expect(stats.max).toBe(42);
    expect(stats.sd).toBeGreaterThan(3.0);
    expect(stats.cv).toBeGreaterThan(8.0);
    expect(stats.isApproxNormal).toBe(true);
    expect(stats.percentiles.p5).toBeLessThan(stats.percentiles.p50);
    expect(stats.percentiles.p95).toBeGreaterThan(stats.percentiles.p50);
    expect(percentile([10, 20, 30, 40, 50], 50)).toBe(30);
    expect(round2(3.14159)).toBe(3.14);
  });

  it('handles empty, single-value, constant, non-finite, and strongly skewed arrays safely', () => {
    expect(percentile([], 50)).toBe(0);
    expect(percentile([42], 95)).toBe(42);

    const empty = computeVariableStats([NaN, Infinity, -Infinity], 'stature');
    expect(empty.n).toBe(0);
    expect(empty.mean).toBe(0);
    expect(empty.percentiles.p50).toBe(0);

    const single = computeVariableStats([140], 'stature');
    expect(single.n).toBe(1);
    expect(single.mean).toBe(140);
    expect(single.sd).toBe(0);
    expect(single.variance).toBe(0);
    expect(single.skewness).toBe(0);

    const constant = computeVariableStats([36, 36, 36, 36], 'poplitealHeight');
    expect(constant.sd).toBe(0);
    expect(constant.cv).toBe(0);
    expect(buildHistogramWithNormalCurve([36, 36, 36], 4).reduce((a, b) => a + b.count, 0)).toBe(3);
    expect(buildHistogramWithNormalCurve([], 4)).toEqual([]);

    // Strongly right-skewed distribution -> |skewness| >= 1 -> isApproxNormal = false
    const skewed = computeVariableStats([10, 10, 10, 10, 10, 11, 11, 12, 50], 'weightKg');
    expect(Math.abs(skewed.skewness)).toBeGreaterThanOrEqual(1);
    expect(skewed.isApproxNormal).toBe(false);
  });

  it('builds histogram bins summing to N and computes regression R^2 and edge cases', () => {
    const values = [125, 130, 132, 135, 137, 139, 141, 145];
    const bins = buildHistogramWithNormalCurve(values, 4);
    const totalCount = bins.reduce((acc, b) => acc + b.count, 0);
    expect(totalCount).toBe(values.length);
    expect(bins.every((b) => Number.isFinite(b.normalDensityCount) && b.normalDensityCount >= 0)).toBe(true);

    const students = values.map((stature, idx) =>
      validateAndNormalizeStudent({
        studentCode: `S-${idx}`,
        age: 10,
        sex: idx % 2 === 0 ? 'M' : 'F',
        stature,
        sittingHeight: stature * 0.52,
        poplitealHeight: stature * 0.26,
        buttockPoplitealLen: stature * 0.27,
        sittingElbowHeight: stature * 0.145,
        hipBreadthSit: stature * 0.2,
        thighThickness: stature * 0.088,
        kneeHeightSit: stature * 0.32,
      })
    );

    const extracted = extractCohortVariableValues(students, 'stature');
    expect(extracted).toEqual(values);

    const reg = computeRegression(students, 'stature', 'poplitealHeight');
    expect(reg.r2).toBeCloseTo(1, 3);
    expect(reg.r).toBeCloseTo(1, 3);
    expect(reg.slope).toBeCloseTo(0.26, 2);
    expect(reg.points).toHaveLength(values.length);

    // Fewer than 2 valid points returns zeroed regression
    const regOne = computeRegression(students.slice(0, 1), 'stature', 'poplitealHeight');
    expect(regOne.slope).toBe(0);
    expect(regOne.r2).toBe(0);
    expect(regOne.points).toHaveLength(1);
  });

  it('flags physiological outliers such as 500 cm stature', () => {
    const out = validateAndNormalizeStudent(
      {
        studentCode: 'BAD-1',
        age: 9,
        sex: 'M',
        stature: 500,
        sittingHeight: 70,
        poplitealHeight: 35,
        buttockPoplitealLen: 36,
        sittingElbowHeight: 19,
        hipBreadthSit: 26,
        thighThickness: 11,
        kneeHeightSit: 42,
      },
      'PRIMARY'
    );
    expect(out.hasOutlierWarning).toBe(true);
    expect(out.outlierNotes.length).toBeGreaterThan(0);
  });
});
