import type { AnthropometricKey, NormalizedStudentRecord } from '../anthropometry/validation';

export interface PercentileSet {
  p5: number;
  p10: number;
  p25: number;
  p50: number;
  p75: number;
  p90: number;
  p95: number;
}

export interface VariableStats {
  key: AnthropometricKey;
  n: number;
  mean: number;
  median: number;
  min: number;
  max: number;
  sd: number;
  variance: number;
  cv: number;
  skewness: number;
  isApproxNormal: boolean;
  percentiles: PercentileSet;
}

export interface HistogramBin {
  x0: number;
  x1: number;
  mid: number;
  count: number;
  normalDensityCount: number;
}

export interface RegressionResult {
  slope: number;
  intercept: number;
  r: number;
  r2: number;
  points: { x: number; y: number; sex: 'M' | 'F'; code: string }[];
}

export function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

/**
 * Linear-interpolated empirical percentile (NIST R-7 method).
 */
export function percentile(sortedAsc: number[], p: number): number {
  if (sortedAsc.length === 0) return 0;
  if (sortedAsc.length === 1) return sortedAsc[0];
  const rank = (p / 100) * (sortedAsc.length - 1);
  const lo = Math.floor(rank);
  const hi = Math.ceil(rank);
  const frac = rank - lo;
  return sortedAsc[lo] + frac * (sortedAsc[hi] - sortedAsc[lo]);
}

export function computeVariableStats(
  values: number[],
  key: AnthropometricKey
): VariableStats {
  const valid = values.filter((v) => Number.isFinite(v));
  const n = valid.length;
  if (n === 0) {
    return {
      key,
      n: 0,
      mean: 0,
      median: 0,
      min: 0,
      max: 0,
      sd: 0,
      variance: 0,
      cv: 0,
      skewness: 0,
      isApproxNormal: true,
      percentiles: { p5: 0, p10: 0, p25: 0, p50: 0, p75: 0, p90: 0, p95: 0 },
    };
  }

  const sorted = [...valid].sort((a, b) => a - b);
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  const mean = sum / n;
  const min = sorted[0];
  const max = sorted[n - 1];

  const sqDiffs = sorted.reduce((acc, v) => acc + (v - mean) ** 2, 0);
  const variance = n > 1 ? sqDiffs / (n - 1) : 0;
  const sd = Math.sqrt(variance);
  const cv = mean !== 0 ? (sd / mean) * 100 : 0;

  let skewness = 0;
  if (n > 2 && sd > 0) {
    const m3 = sorted.reduce((acc, v) => acc + ((v - mean) / sd) ** 3, 0);
    skewness = (n / ((n - 1) * (n - 2))) * m3;
  }

  const p5 = percentile(sorted, 5);
  const p10 = percentile(sorted, 10);
  const p25 = percentile(sorted, 25);
  const p50 = percentile(sorted, 50);
  const p75 = percentile(sorted, 75);
  const p90 = percentile(sorted, 90);
  const p95 = percentile(sorted, 95);

  return {
    key,
    n,
    mean: round2(mean),
    median: round2(p50),
    min: round2(min),
    max: round2(max),
    sd: round2(sd),
    variance: round2(variance),
    cv: round2(cv),
    skewness: round2(skewness),
    isApproxNormal: Math.abs(skewness) < 1.0,
    percentiles: {
      p5: round2(p5),
      p10: round2(p10),
      p25: round2(p25),
      p50: round2(p50),
      p75: round2(p75),
      p90: round2(p90),
      p95: round2(p95),
    },
  };
}

export function buildHistogramWithNormalCurve(
  values: number[],
  binCount = 8
): HistogramBin[] {
  const valid = values.filter((v) => Number.isFinite(v));
  if (valid.length === 0) return [];
  const min = Math.min(...valid);
  const max = Math.max(...valid);
  const span = max - min || 1;
  const step = span / binCount;
  const mean = valid.reduce((a, b) => a + b, 0) / valid.length;
  const variance =
    valid.length > 1
      ? valid.reduce((a, b) => a + (b - mean) ** 2, 0) / (valid.length - 1)
      : 1;
  const sd = Math.sqrt(variance) || 1;

  const bins: HistogramBin[] = [];
  for (let i = 0; i < binCount; i++) {
    const x0 = min + i * step;
    const x1 = i === binCount - 1 ? max + 0.0001 : min + (i + 1) * step;
    const mid = (x0 + min + (i + 1) * step) / 2;
    const count = valid.filter((v) => v >= x0 && v < x1).length;
    const gaussianPdf =
      (1 / (sd * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * ((mid - mean) / sd) ** 2);
    const normalDensityCount = round2(gaussianPdf * valid.length * step);

    bins.push({
      x0: round2(x0),
      x1: round2(min + (i + 1) * step),
      mid: round2(mid),
      count,
      normalDensityCount,
    });
  }
  return bins;
}

export function computeRegression(
  students: NormalizedStudentRecord[],
  xKey: AnthropometricKey,
  yKey: AnthropometricKey
): RegressionResult {
  const points = students
    .map((s) => ({
      x: Number(s[xKey] ?? 0),
      y: Number(s[yKey] ?? 0),
      sex: s.sex,
      code: s.studentCode,
    }))
    .filter((pt) => Number.isFinite(pt.x) && Number.isFinite(pt.y) && pt.x > 0 && pt.y > 0);

  const n = points.length;
  if (n < 2) {
    return { slope: 0, intercept: 0, r: 0, r2: 0, points };
  }

  const meanX = points.reduce((a, p) => a + p.x, 0) / n;
  const meanY = points.reduce((a, p) => a + p.y, 0) / n;

  let num = 0;
  let denX = 0;
  let denY = 0;
  for (const pt of points) {
    const dx = pt.x - meanX;
    const dy = pt.y - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }

  const slope = denX > 0 ? num / denX : 0;
  const intercept = meanY - slope * meanX;
  const r = denX > 0 && denY > 0 ? num / Math.sqrt(denX * denY) : 0;
  return {
    slope: round2(slope),
    intercept: round2(intercept),
    r: round2(r),
    r2: round2(r * r),
    points,
  };
}

export function extractCohortVariableValues(
  students: NormalizedStudentRecord[],
  key: AnthropometricKey
): number[] {
  return students
    .map((s) => Number(s[key] ?? NaN))
    .filter((v) => Number.isFinite(v));
}
