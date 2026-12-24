import type { NormalizedStudentRecord } from '../anthropometry/validation';
import {
  computeFurnitureDimensions,
  DEFAULT_ERGONOMIC_RULES,
  type ComputedDimensionsMm,
  type ErgonomicRuleConfig,
  type FurnitureType,
} from './equations';

export interface MismatchBreakdown {
  totalStudents: number;
  accommodatedCount: number;
  accommodationRate: number;
  mismatchRate: number;
  seatTooHighCount: number;
  seatTooLowCount: number;
  seatTooDeepCount: number;
  deskTooHighCount: number;
  deskTooLowCount: number;
  thighTightCount: number;
  adjustableAccommodationRate: number;
  perStudent: {
    studentCode: string;
    fits: boolean;
    reasons: string[];
    assignedTier: 'S' | 'M' | 'L';
    en1729Mark: number;
  }[];
}

export interface TierSpec {
  tier: 'S' | 'M' | 'L';
  colorNameEn: string;
  colorNameAr: string;
  colorHex: string;
  studentCount: number;
  en1729Mark: number;
  dimensions: ComputedDimensionsMm;
  accommodationRate: number;
}

export interface SeatingSlot {
  row: number;
  col: number;
  studentCode: string;
  tier: 'S' | 'M' | 'L' | 'INCLUSIVE';
  colorHex: string;
  assetCode: string;
  statureCm: number;
}

export interface En1729MarkInfo {
  mark: number;
  colorEn: string;
  colorAr: string;
  colorHex: string;
  statureRangeCm: string;
  seatHeightMm: number;
  deskHeightMm: number;
}

export const EN1729_SIZE_MARKS: En1729MarkInfo[] = [
  { mark: 1, colorEn: 'Orange', colorAr: 'برتقالي', colorHex: '#EA580C', statureRangeCm: '93–116', seatHeightMm: 260, deskHeightMm: 460 },
  { mark: 2, colorEn: 'Violet', colorAr: 'بنفسجي', colorHex: '#7C3AED', statureRangeCm: '108–121', seatHeightMm: 310, deskHeightMm: 530 },
  { mark: 3, colorEn: 'Yellow', colorAr: 'أصفر', colorHex: '#9A5B04', statureRangeCm: '119–142', seatHeightMm: 350, deskHeightMm: 590 },
  { mark: 4, colorEn: 'Red', colorAr: 'أحمر', colorHex: '#DC2626', statureRangeCm: '133–159', seatHeightMm: 380, deskHeightMm: 640 },
  { mark: 5, colorEn: 'Green', colorAr: 'أخضر', colorHex: '#16A34A', statureRangeCm: '146–176.5', seatHeightMm: 430, deskHeightMm: 710 },
  { mark: 6, colorEn: 'Blue', colorAr: 'أزرق', colorHex: '#2563EB', statureRangeCm: '159–188', seatHeightMm: 460, deskHeightMm: 760 },
  { mark: 7, colorEn: 'White', colorAr: 'أبيض', colorHex: '#64748B', statureRangeCm: '174–207', seatHeightMm: 510, deskHeightMm: 820 },
];

export function classifyEn1729Mark(poplitealHeightCm: number): En1729MarkInfo {
  const phMm = poplitealHeightCm * 10;
  let best = EN1729_SIZE_MARKS[3];
  let bestDist = Infinity;
  for (const m of EN1729_SIZE_MARKS) {
    const d = Math.abs(m.seatHeightMm - (phMm + 20));
    if (d < bestDist) {
      bestDist = d;
      best = m;
    }
  }
  return best;
}

export function evaluateStudentAgainstDimensions(
  s: NormalizedStudentRecord,
  dim: ComputedDimensionsMm,
  shoeAllowanceMm = 20,
  adjustToleranceMm = 0
): { fits: boolean; reasons: string[] } {
  const ph = s.poplitealHeight * 10 + shoeAllowanceMm;
  const bpl = s.buttockPoplitealLen * 10;
  const seh = s.sittingElbowHeight * 10;
  const tt = s.thighThickness * 10;
  const ual = s.upperArmLength * 10;

  const reasons: string[] = [];

  // Seat Height criterion (Gouvali & Boudolos): 0.88*PH <= SH <= 0.99*PH
  const minSH = ph * 0.86;
  const maxSH = ph * 1.01;
  if (dim.seatHeightMm - adjustToleranceMm > maxSH) {
    reasons.push('SEAT_TOO_HIGH');
  } else if (dim.seatHeightMm + adjustToleranceMm < minSH) {
    reasons.push('SEAT_TOO_LOW');
  }

  // Seat Depth criterion: 0.80*BPL <= SD <= 0.96*BPL
  if (dim.seatDepthMm > bpl * 0.97) {
    reasons.push('SEAT_TOO_DEEP');
  }

  // Desk Height criterion (Parcells / Gouvali)
  const effectiveSH = Math.min(Math.max(dim.seatHeightMm, minSH), maxSH);
  const minDH = effectiveSH + 0.82 * seh;
  const maxDH = effectiveSH + seh + 0.16 * ual;
  if (dim.deskHeightMm - adjustToleranceMm > maxDH) {
    reasons.push('DESK_TOO_HIGH');
  } else if (dim.deskHeightMm + adjustToleranceMm < minDH) {
    reasons.push('DESK_TOO_LOW');
  }

  // Under-desk thigh clearance
  if (dim.underDeskThighClearMm + adjustToleranceMm < effectiveSH + tt + 15) {
    reasons.push('THIGH_TIGHT');
  }

  return { fits: reasons.length === 0, reasons };
}

export function evaluateCohortMismatch(
  students: NormalizedStudentRecord[],
  dim: ComputedDimensionsMm,
  shoeAllowanceMm = 20
): MismatchBreakdown {
  if (students.length === 0) {
    return {
      totalStudents: 0,
      accommodatedCount: 0,
      accommodationRate: 100,
      mismatchRate: 0,
      seatTooHighCount: 0,
      seatTooLowCount: 0,
      seatTooDeepCount: 0,
      deskTooHighCount: 0,
      deskTooLowCount: 0,
      thighTightCount: 0,
      adjustableAccommodationRate: 100,
      perStudent: [],
    };
  }

  const sortedPh = [...students].sort((a, b) => a.poplitealHeight - b.poplitealHeight);
  const q25 = sortedPh[Math.floor(sortedPh.length * 0.25)].poplitealHeight;
  const q75 = sortedPh[Math.floor(sortedPh.length * 0.75)].poplitealHeight;

  let accommodatedCount = 0;
  let adjCount = 0;
  let seatTooHighCount = 0;
  let seatTooLowCount = 0;
  let seatTooDeepCount = 0;
  let deskTooHighCount = 0;
  let deskTooLowCount = 0;
  let thighTightCount = 0;

  const perStudent = students.map((s) => {
    const res = evaluateStudentAgainstDimensions(s, dim, shoeAllowanceMm, 0);
    const adj = evaluateStudentAgainstDimensions(s, dim, shoeAllowanceMm, 50);

    if (res.fits) accommodatedCount++;
    if (adj.fits) adjCount++;

    if (res.reasons.includes('SEAT_TOO_HIGH')) seatTooHighCount++;
    if (res.reasons.includes('SEAT_TOO_LOW')) seatTooLowCount++;
    if (res.reasons.includes('SEAT_TOO_DEEP')) seatTooDeepCount++;
    if (res.reasons.includes('DESK_TOO_HIGH')) deskTooHighCount++;
    if (res.reasons.includes('DESK_TOO_LOW')) deskTooLowCount++;
    if (res.reasons.includes('THIGH_TIGHT')) thighTightCount++;

    const assignedTier: 'S' | 'M' | 'L' =
      s.poplitealHeight <= q25 ? 'S' : s.poplitealHeight >= q75 ? 'L' : 'M';

    return {
      studentCode: s.studentCode,
      fits: res.fits,
      reasons: res.reasons,
      assignedTier,
      en1729Mark: classifyEn1729Mark(s.poplitealHeight).mark,
    };
  });

  const n = students.length;
  const accommodationRate = Math.round((accommodatedCount / n) * 1000) / 10;
  const adjustableAccommodationRate = Math.round((adjCount / n) * 1000) / 10;

  return {
    totalStudents: n,
    accommodatedCount,
    accommodationRate,
    mismatchRate: Math.round((100 - accommodationRate) * 10) / 10,
    seatTooHighCount,
    seatTooLowCount,
    seatTooDeepCount,
    deskTooHighCount,
    deskTooLowCount,
    thighTightCount,
    adjustableAccommodationRate,
    perStudent,
  };
}

/**
 * Generates S / M / L classroom 3-tier specifications and computes overall combined coverage.
 */
export function computeSmlTierAllocation(
  students: NormalizedStudentRecord[],
  furnitureType: FurnitureType,
  rules: ErgonomicRuleConfig[] = DEFAULT_ERGONOMIC_RULES
): { tiers: TierSpec[]; combinedAccommodationRate: number } {
  if (students.length === 0) {
    const dim = computeFurnitureDimensions([], furnitureType, rules);
    return {
      tiers: [
        { tier: 'S', colorNameEn: 'Teal', colorNameAr: 'فيروزي', colorHex: '#0E7C5F', studentCount: 0, en1729Mark: 3, dimensions: dim, accommodationRate: 100 },
        { tier: 'M', colorNameEn: 'Cobalt', colorNameAr: 'كوبالت', colorHex: '#1B3BF5', studentCount: 0, en1729Mark: 4, dimensions: dim, accommodationRate: 100 },
        { tier: 'L', colorNameEn: 'Vermilion', colorNameAr: 'قرمزي', colorHex: '#C93B14', studentCount: 0, en1729Mark: 5, dimensions: dim, accommodationRate: 100 },
      ],
      combinedAccommodationRate: 100,
    };
  }

  const sorted = [...students].sort((a, b) => a.poplitealHeight - b.poplitealHeight);
  const sEnd = Math.max(1, Math.round(sorted.length * 0.25));
  const lStart = Math.max(sEnd + 1, Math.round(sorted.length * 0.75));

  const groupS = sorted.slice(0, sEnd);
  const groupM = sorted.slice(sEnd, lStart);
  const groupL = sorted.slice(lStart);

  const makeTier = (
    tier: 'S' | 'M' | 'L',
    group: NormalizedStudentRecord[],
    colorNameEn: string,
    colorNameAr: string,
    colorHex: string
  ): TierSpec => {
    const fallbackGroup = group.length > 0 ? group : sorted;
    const dim = computeFurnitureDimensions(fallbackGroup, furnitureType, rules);
    const evalRes = evaluateCohortMismatch(fallbackGroup, dim);
    const medianPh =
      fallbackGroup[Math.floor(fallbackGroup.length / 2)]?.poplitealHeight ?? 36;
    return {
      tier,
      colorNameEn,
      colorNameAr,
      colorHex,
      studentCount: group.length,
      en1729Mark: classifyEn1729Mark(medianPh).mark,
      dimensions: dim,
      accommodationRate: evalRes.accommodationRate,
    };
  };

  const tS = makeTier('S', groupS, 'Teal', 'فيروزي', '#0E7C5F');
  const tM = makeTier('M', groupM, 'Cobalt', 'كوبالت', '#1B3BF5');
  const tL = makeTier('L', groupL, 'Vermilion', 'قرمزي', '#C93B14');

  const totalAcc =
    (tS.accommodationRate * groupS.length +
      tM.accommodationRate * groupM.length +
      tL.accommodationRate * groupL.length) /
    students.length;

  return {
    tiers: [tS, tM, tL],
    combinedAccommodationRate: Math.round(totalAcc * 10) / 10,
  };
}

/**
 * Generates an ergonomic row-by-row classroom seating grid placing shortest &
 * low-vision students near the front board and tallest students in rear rows.
 */
export function buildClassroomSeatingMap(
  students: NormalizedStudentRecord[],
  cohortCodePrefix: string,
  cols = 5
): SeatingSlot[] {
  const sorted = [...students].sort((a, b) => {
    // Low vision & wheelchair priority front rows
    const aPri = a.specialNeedsProfile === 'LOW_VISION' || a.specialNeedsProfile === 'WHEELCHAIR' ? -100 : 0;
    const bPri = b.specialNeedsProfile === 'LOW_VISION' || b.specialNeedsProfile === 'WHEELCHAIR' ? -100 : 0;
    return aPri + a.stature - (bPri + b.stature);
  });

  const sortedPh = [...students].sort((a, b) => a.poplitealHeight - b.poplitealHeight);
  const q25 = sortedPh[Math.floor(sortedPh.length * 0.25)]?.poplitealHeight ?? 34;
  const q75 = sortedPh[Math.floor(sortedPh.length * 0.75)]?.poplitealHeight ?? 40;

  return sorted.map((s, idx) => {
    const isInc = s.specialNeedsProfile !== 'NONE';
    const tier: SeatingSlot['tier'] = isInc
      ? 'INCLUSIVE'
      : s.poplitealHeight <= q25
      ? 'S'
      : s.poplitealHeight >= q75
      ? 'L'
      : 'M';

    const colorHex =
      tier === 'INCLUSIVE'
        ? '#7C3AED'
        : tier === 'S'
        ? '#0E7C5F'
        : tier === 'M'
        ? '#1B3BF5'
        : '#C93B14';

    return {
      row: Math.floor(idx / cols) + 1,
      col: (idx % cols) + 1,
      studentCode: s.studentCode,
      tier,
      colorHex,
      assetCode: `${cohortCodePrefix}-${tier}-${String(idx + 1).padStart(2, '0')}`,
      statureCm: s.stature,
    };
  });
}
