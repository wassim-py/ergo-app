import type {
  NormalizedStudentRecord,
  SpecialNeedsProfile,
} from '../anthropometry/validation';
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
  specialNeedsProfile: SpecialNeedsProfile;
  colorHex: string;
  assetCode: string;
  statureCm: number;
  en1729Mark: number;
}

export interface En1729MarkInfo {
  mark: number;
  colorEn: string;
  colorAr: string;
  colorHex: string;
  ageRangeEn: string;
  ageRangeAr: string;
  statureRangeCm: string;
  seatHeightMm: number;
  deskHeightMm: number;
  seatDepthMinMm: number;
  seatDepthMaxMm: number;
}

/**
 * Official EN 1729-1:2015 Standard Size Marks (0 through 7) with standardized
 * European color codes, stature bands, seat heights, and desk heights.
 */
export const EN1729_SIZE_MARKS: En1729MarkInfo[] = [
  {
    mark: 0,
    colorEn: 'White',
    colorAr: 'أبيض',
    colorHex: '#64748B',
    ageRangeEn: '3–4 yrs',
    ageRangeAr: '3–4 سنوات',
    statureRangeCm: '80–95',
    seatHeightMm: 210,
    deskHeightMm: 400,
    seatDepthMinMm: 180,
    seatDepthMaxMm: 220,
  },
  {
    mark: 1,
    colorEn: 'Orange',
    colorAr: 'برتقالي',
    colorHex: '#EA580C',
    ageRangeEn: '4–6 yrs',
    ageRangeAr: '4–6 سنوات',
    statureRangeCm: '93–116',
    seatHeightMm: 260,
    deskHeightMm: 460,
    seatDepthMinMm: 210,
    seatDepthMaxMm: 260,
  },
  {
    mark: 2,
    colorEn: 'Violet',
    colorAr: 'بنفسجي',
    colorHex: '#7C3AED',
    ageRangeEn: '5–7 yrs',
    ageRangeAr: '5–7 سنوات',
    statureRangeCm: '108–121',
    seatHeightMm: 310,
    deskHeightMm: 530,
    seatDepthMinMm: 240,
    seatDepthMaxMm: 290,
  },
  {
    mark: 3,
    colorEn: 'Yellow',
    colorAr: 'أصفر',
    colorHex: '#CA8A04',
    ageRangeEn: '6–9 yrs',
    ageRangeAr: '6–9 سنوات',
    statureRangeCm: '119–142',
    seatHeightMm: 350,
    deskHeightMm: 590,
    seatDepthMinMm: 270,
    seatDepthMaxMm: 330,
  },
  {
    mark: 4,
    colorEn: 'Red',
    colorAr: 'أحمر',
    colorHex: '#DC2626',
    ageRangeEn: '8–12 yrs',
    ageRangeAr: '8–12 سنة',
    statureRangeCm: '133–159',
    seatHeightMm: 380,
    deskHeightMm: 640,
    seatDepthMinMm: 310,
    seatDepthMaxMm: 360,
  },
  {
    mark: 5,
    colorEn: 'Green',
    colorAr: 'أخضر',
    colorHex: '#16A34A',
    ageRangeEn: '11–15 yrs',
    ageRangeAr: '11–15 سنة',
    statureRangeCm: '146–176.5',
    seatHeightMm: 430,
    deskHeightMm: 710,
    seatDepthMinMm: 350,
    seatDepthMaxMm: 400,
  },
  {
    mark: 6,
    colorEn: 'Blue',
    colorAr: 'أزرق',
    colorHex: '#2563EB',
    ageRangeEn: '14–18 yrs',
    ageRangeAr: '14–18 سنة',
    statureRangeCm: '159–188',
    seatHeightMm: 460,
    deskHeightMm: 760,
    seatDepthMinMm: 380,
    seatDepthMaxMm: 440,
  },
  {
    mark: 7,
    colorEn: 'Brown',
    colorAr: 'بني',
    colorHex: '#854D0E',
    ageRangeEn: '17+ / Adults',
    ageRangeAr: '17+ / البالغون',
    statureRangeCm: '174–207',
    seatHeightMm: 510,
    deskHeightMm: 820,
    seatDepthMinMm: 410,
    seatDepthMaxMm: 470,
  },
];

export function classifyEn1729Mark(poplitealHeightCm: number): En1729MarkInfo {
  const phWithShoeMm = poplitealHeightCm * 10 + 20;
  // Ergonomic safety rule: prefer the highest EN 1729 mark that does not exceed
  // popliteal height + shoe + 5 mm tolerance (prevents dangling feet & popliteal pressure)
  const safeMarks = EN1729_SIZE_MARKS.filter((m) => m.seatHeightMm <= phWithShoeMm + 5);
  if (safeMarks.length > 0) {
    return safeMarks[safeMarks.length - 1];
  }
  return EN1729_SIZE_MARKS[0];
}

export interface En1729BucketSpec {
  markInfo: En1729MarkInfo;
  studentCount: number;
  percentage: number;
  dimensions: ComputedDimensionsMm;
  accommodationRate: number;
}

export interface En1729DistributionReport {
  totalStudents: number;
  standardStudentsCount: number;
  inclusiveStudentsCount: number;
  buckets: En1729BucketSpec[];
  inclusiveBreakdown: { profile: SpecialNeedsProfile; count: number }[];
  combinedAccommodationRate: number;
  procurementSummaryEn: string;
  procurementSummaryAr: string;
}

/**
 * Classifies an entire classroom cohort into official EN 1729-1:2015 size marks
 * (0–7) + dedicated inclusive workstations, returning exact bulk procurement counts.
 */
export function computeEn1729Distribution(
  students: NormalizedStudentRecord[],
  furnitureType: FurnitureType,
  rules: ErgonomicRuleConfig[] = DEFAULT_ERGONOMIC_RULES
): En1729DistributionReport {
  if (students.length === 0) {
    const fallbackMark = EN1729_SIZE_MARKS[4];
    const base = computeFurnitureDimensions([], furnitureType, rules);
    const snapped: ComputedDimensionsMm = {
      ...base,
      seatHeightMm: fallbackMark.seatHeightMm,
      deskHeightMm: fallbackMark.deskHeightMm,
      seatDeskDiffMm: fallbackMark.deskHeightMm - fallbackMark.seatHeightMm,
    };
    return {
      totalStudents: 0,
      standardStudentsCount: 0,
      inclusiveStudentsCount: 0,
      buckets: [
        {
          markInfo: fallbackMark,
          studentCount: 0,
          percentage: 100,
          dimensions: snapped,
          accommodationRate: 100,
        },
      ],
      inclusiveBreakdown: [],
      combinedAccommodationRate: 100,
      procurementSummaryEn: 'Add students to generate an EN 1729-1:2015 classroom procurement schedule.',
      procurementSummaryAr: 'أضف تلاميذ لتوليد جدول توزيع مقاسات EN 1729-1:2015 للفصل الدراسي.',
    };
  }

  const standardStudents = students.filter((s) => s.specialNeedsProfile === 'NONE');
  const inclusiveStudents = students.filter((s) => s.specialNeedsProfile !== 'NONE');

  const markGroups = new Map<number, NormalizedStudentRecord[]>();
  for (const s of standardStudents) {
    const m = classifyEn1729Mark(s.poplitealHeight).mark;
    const arr = markGroups.get(m) ?? [];
    arr.push(s);
    markGroups.set(m, arr);
  }

  const buckets: En1729BucketSpec[] = [];
  let weightedFitSum = 0;

  for (const markInfo of EN1729_SIZE_MARKS) {
    const grp = markGroups.get(markInfo.mark);
    if (!grp || grp.length === 0) continue;
    const base = computeFurnitureDimensions(grp, furnitureType, rules);
    // Snap seat height & desk height to the standardized EN 1729 mark while honoring thigh clearance
    const snappedSH = markInfo.seatHeightMm;
    const snappedUTC = Math.min(
      markInfo.deskHeightMm - 20,
      Math.max(base.underDeskThighClearMm, snappedSH + 135)
    );
    const snappedDH = Math.max(markInfo.deskHeightMm, snappedUTC + 20);
    const snappedSD = Math.max(
      markInfo.seatDepthMinMm,
      Math.min(markInfo.seatDepthMaxMm, base.seatDepthMm)
    );
    const snappedDim: ComputedDimensionsMm = {
      ...base,
      seatHeightMm: snappedSH,
      seatDepthMm: snappedSD,
      deskHeightMm: snappedDH,
      seatDeskDiffMm: snappedDH - snappedSH,
      underDeskThighClearMm: snappedUTC,
      apronMaxThicknessMm: Math.max(18, snappedDH - snappedUTC),
    };
    // Evaluate each student against their assigned EN 1729-1:2015 standard mark
    // using the official ±20 mm EN 1729 Table 1 dimensional band tolerance
    const fitCount = grp.filter(
      (s) => evaluateStudentAgainstDimensions(s, snappedDim, 20, 20).fits
    ).length;
    const bucketAcc = Math.round((fitCount / grp.length) * 1000) / 10;
    weightedFitSum += bucketAcc * grp.length;
    buckets.push({
      markInfo,
      studentCount: grp.length,
      percentage: Math.round((grp.length / students.length) * 1000) / 10,
      dimensions: snappedDim,
      accommodationRate: bucketAcc,
    });
  }

  // Inclusive students receive dedicated adaptive workstations (100% tailored fit)
  const incMap = new Map<SpecialNeedsProfile, number>();
  for (const s of inclusiveStudents) {
    incMap.set(s.specialNeedsProfile, (incMap.get(s.specialNeedsProfile) ?? 0) + 1);
  }
  const inclusiveBreakdown = Array.from(incMap.entries()).map(([profile, count]) => ({
    profile,
    count,
  }));
  weightedFitSum += inclusiveStudents.length * 100;

  const combinedAccommodationRate = Math.round((weightedFitSum / students.length) * 10) / 10;

  const enParts = buckets.map(
    (b) => `${b.studentCount}× Size #${b.markInfo.mark} (${b.markInfo.colorEn})`
  );
  if (inclusiveStudents.length > 0) {
    enParts.push(`${inclusiveStudents.length}× Inclusive Adaptive Station(s)`);
  }
  const arParts = buckets.map(
    (b) => `${b.studentCount} مقعداً مقاس ${b.markInfo.mark} (${b.markInfo.colorAr})`
  );
  if (inclusiveStudents.length > 0) {
    arParts.push(`${inclusiveStudents.length} محطة دامجة لذوي الاحتياجات`);
  }

  return {
    totalStudents: students.length,
    standardStudentsCount: standardStudents.length,
    inclusiveStudentsCount: inclusiveStudents.length,
    buckets,
    inclusiveBreakdown,
    combinedAccommodationRate,
    procurementSummaryEn: `Classroom order: ${enParts.join(' · ')}.`,
    procurementSummaryAr: `تحتاج في هذا الفصل إلى: ${arParts.join('، و')}.`,
  };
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

  // Seat Height criterion (Gouvali & Boudolos): 0.86*PH <= SH <= 1.01*PH
  const minSH = ph * 0.86;
  const maxSH = ph * 1.01;
  if (dim.seatHeightMm - adjustToleranceMm > maxSH) {
    reasons.push('SEAT_TOO_HIGH');
  } else if (dim.seatHeightMm + adjustToleranceMm < minSH) {
    reasons.push('SEAT_TOO_LOW');
  }

  // Seat Depth criterion: SD <= 0.97*BPL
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
 * Generates an ergonomic & UNESCO/UNICEF inclusive row-by-row classroom seating
 * grid placing low-vision, wheelchair, and motor-support students into accessible
 * front/aisle positions alongside their classmates without segregation.
 */
export function buildClassroomSeatingMap(
  students: NormalizedStudentRecord[],
  cohortCodePrefix: string,
  cols = 5
): SeatingSlot[] {
  const sorted = [...students].sort((a, b) => {
    const priorityOf = (p: SpecialNeedsProfile) =>
      p === 'LOW_VISION' || p === 'WHEELCHAIR' || p === 'MOTOR_SUPPORT' ? -100 : 0;
    return priorityOf(a.specialNeedsProfile) + a.stature - (priorityOf(b.specialNeedsProfile) + b.stature);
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
      specialNeedsProfile: s.specialNeedsProfile,
      colorHex,
      assetCode: `${cohortCodePrefix}-${tier}-${String(idx + 1).padStart(2, '0')}`,
      statureCm: s.stature,
      en1729Mark: classifyEn1729Mark(s.poplitealHeight).mark,
    };
  });
}
