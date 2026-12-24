import type { NormalizedStudentRecord, SpecialNeedsProfile } from '../anthropometry/validation';
import { computeVariableStats, extractCohortVariableValues } from '../statistics/descriptive';

export type FurnitureType = 'CHAIR' | 'TABLE' | 'SET' | 'SINGLE_DESK' | 'DOUBLE_DESK';
export type SizingMode = 'CUSTOM' | 'SML_3TIER' | 'ADJUSTABLE' | 'EN1729';
export type PercentileChoice = 'p5' | 'p10' | 'p25' | 'p50' | 'p75' | 'p90' | 'p95';

export interface ErgonomicRuleConfig {
  id: string;
  code: string;
  labelEn: string;
  labelAr: string;
  formulaSymbolic: string;
  standardRef: string;
  sourceVariable: string;
  targetPercentile: PercentileChoice;
  multiplier: number;
  offsetMm: number;
  unit: 'mm' | 'deg';
}

export interface ComputedDimensionsMm {
  seatHeightMm: number;          // Rule 1 (SH)
  seatDepthMm: number;           // Rule 2 (SD)
  seatWidthMm: number;           // Rule 3 (SW)
  backrestHeightMm: number;      // Rule 4 (BH above seat)
  backrestWidthMm: number;       // Rule 5 (BW)
  backrestAngleDeg: number;      // Rule 6 (alpha_back)
  seatAngleDeg: number;          // Rule 7 (alpha_seat)
  deskHeightMm: number;          // Rule 8 (DH)
  seatDeskDiffMm: number;        // Rule 9 (DIFF)
  underDeskThighClearMm: number; // Rule 10 (UTC)
  underDeskKneeDepthMm: number;  // Rule 11 (UKD)
  deskWidthMm: number;           // Rule 12a (DW)
  deskDepthMm: number;           // Rule 12b (DD)
  apronMaxThicknessMm: number;   // DH - UTC
  // Metadata flags for Inclusive variants
  lumbarBolsterHeightMm: number | null;
  hasSwingingFootrest: boolean;
  isMatteHighContrast: boolean;
  deskTiltDeg: number;
  isWheelchairAccessible: boolean;
}

export const DEFAULT_ERGONOMIC_RULES: ErgonomicRuleConfig[] = [
  {
    id: 'R01_SH',
    code: 'SH',
    labelEn: 'Seat Height',
    labelAr: 'ارتفاع سطح الجلوس',
    formulaSymbolic: '(PH_P5 + c_shoe) × cos(α_seat)',
    standardRef: 'ISO 5970 / EN 1729 §4.1',
    sourceVariable: 'poplitealHeight',
    targetPercentile: 'p5',
    multiplier: 1.0,
    offsetMm: 20, // Shoe heel allowance (20 mm)
    unit: 'mm',
  },
  {
    id: 'R02_SD',
    code: 'SD',
    labelEn: 'Seat Depth',
    labelAr: 'عمق المقعد',
    formulaSymbolic: 'k_depth × BPL_P5',
    standardRef: 'ISO 5970 / Parcells 1999',
    sourceVariable: 'buttockPoplitealLen',
    targetPercentile: 'p5',
    multiplier: 0.85,
    offsetMm: 0,
    unit: 'mm',
  },
  {
    id: 'R03_SW',
    code: 'SW',
    labelEn: 'Seat Width',
    labelAr: 'عرض المقعد',
    formulaSymbolic: 'k_width × HB_P95 + margin',
    standardRef: 'EN 1729-1 §4.3',
    sourceVariable: 'hipBreadthSit',
    targetPercentile: 'p95',
    multiplier: 1.1,
    offsetMm: 40,
    unit: 'mm',
  },
  {
    id: 'R04_BH',
    code: 'BH',
    labelEn: 'Backrest Upper Height',
    labelAr: 'ارتفاع مسند الظهر',
    formulaSymbolic: 'k_back × SSH_P5',
    standardRef: 'Gouvali & Boudolos 2006',
    sourceVariable: 'sittingShoulderHeight',
    targetPercentile: 'p5',
    multiplier: 0.72,
    offsetMm: 0,
    unit: 'mm',
  },
  {
    id: 'R05_BW',
    code: 'BW',
    labelEn: 'Backrest Width',
    labelAr: 'عرض مسند الظهر',
    formulaSymbolic: 'max(0.82 × SB_P50, SW - 20)',
    standardRef: 'ISO 5970 §5.2',
    sourceVariable: 'shoulderBreadth',
    targetPercentile: 'p50',
    multiplier: 0.82,
    offsetMm: 0,
    unit: 'mm',
  },
  {
    id: 'R06_ABACK',
    code: 'α_back',
    labelEn: 'Backrest Inclination',
    labelAr: 'زاوية ميل مسند الظهر',
    formulaSymbolic: '95° – 105° (110° Lumbar)',
    standardRef: 'EN 1729-1 §4.4',
    sourceVariable: 'fixed',
    targetPercentile: 'p50',
    multiplier: 1.0,
    offsetMm: 100, // stored in deg
    unit: 'deg',
  },
  {
    id: 'R07_ASEAT',
    code: 'α_seat',
    labelEn: 'Seat Pan Tilt',
    labelAr: 'زاوية ميل المقعد',
    formulaSymbolic: '0° to -4° posterior slope',
    standardRef: 'ISO 5970 §4.2',
    sourceVariable: 'fixed',
    targetPercentile: 'p50',
    multiplier: 1.0,
    offsetMm: -2,
    unit: 'deg',
  },
  {
    id: 'R08_DH',
    code: 'DH',
    labelEn: 'Desk Surface Height',
    labelAr: 'ارتفاع سطح الطاولة',
    formulaSymbolic: 'SH + SEH_P50 + c_elbow',
    standardRef: 'Castellucci 2015 / EN 1729',
    sourceVariable: 'sittingElbowHeight',
    targetPercentile: 'p50',
    multiplier: 1.0,
    offsetMm: 25,
    unit: 'mm',
  },
  {
    id: 'R09_DIFF',
    code: 'DIFF',
    labelEn: 'Seat-to-Desk Differential',
    labelAr: 'الفرق العمودي (طاولة–مقعد)',
    formulaSymbolic: 'DH − SH',
    standardRef: 'ISO 5970 §3.2',
    sourceVariable: 'sittingElbowHeight',
    targetPercentile: 'p50',
    multiplier: 1.0,
    offsetMm: 25,
    unit: 'mm',
  },
  {
    id: 'R10_UTC',
    code: 'UTC',
    labelEn: 'Under-Desk Thigh Clearance',
    labelAr: 'خلوص الفخذ أسفل الطاولة',
    formulaSymbolic: 'SH + TT_P95 + 25 mm',
    standardRef: 'Parcells 1999 / ISO 5970',
    sourceVariable: 'thighThickness',
    targetPercentile: 'p95',
    multiplier: 1.0,
    offsetMm: 25,
    unit: 'mm',
  },
  {
    id: 'R11_UKD',
    code: 'UKD',
    labelEn: 'Under-Desk Knee Depth',
    labelAr: 'عمق الفراغ للركبة والساق',
    formulaSymbolic: 'BKL_P95 − SD + 50 mm',
    standardRef: 'EN 1729-1 §5.3',
    sourceVariable: 'buttockKneeLength',
    targetPercentile: 'p95',
    multiplier: 1.0,
    offsetMm: 50,
    unit: 'mm',
  },
  {
    id: 'R12_DWD',
    code: 'DW×DD',
    labelEn: 'Desk Worktop Width & Depth',
    labelAr: 'عرض وعمق سطح العمل',
    formulaSymbolic: 'm × max(600, 1.15 × EEB_P95)',
    standardRef: 'EN 1729-1 §5.1 / NA',
    sourceVariable: 'elbowToElbowBreadth',
    targetPercentile: 'p95',
    multiplier: 1.15,
    offsetMm: 0,
    unit: 'mm',
  },
];

function getRule(rules: ErgonomicRuleConfig[], id: string): ErgonomicRuleConfig {
  return rules.find((r) => r.id === id) ?? DEFAULT_ERGONOMIC_RULES.find((r) => r.id === id)!;
}

/**
 * Computes the 12 ergonomic furniture dimensions (mm / deg) from a student cohort
 * and optional customized rule profile + special-needs override.
 */
export function computeFurnitureDimensions(
  students: NormalizedStudentRecord[],
  furnitureType: FurnitureType,
  rules: ErgonomicRuleConfig[] = DEFAULT_ERGONOMIC_RULES,
  inclusiveVariant: SpecialNeedsProfile = 'NONE'
): ComputedDimensionsMm {
  const safeStudents = students.length > 0 ? students : [];

  const valMm = (
    varKey: Parameters<typeof extractCohortVariableValues>[1],
    pct: PercentileChoice,
    fallbackCm: number
  ): number => {
    if (safeStudents.length === 0) return fallbackCm * 10;
    const arr = extractCohortVariableValues(safeStudents, varKey);
    const stats = computeVariableStats(arr, varKey);
    return (stats.percentiles[pct] || fallbackCm) * 10;
  };

  const r1 = getRule(rules, 'R01_SH');
  const r2 = getRule(rules, 'R02_SD');
  const r3 = getRule(rules, 'R03_SW');
  const r4 = getRule(rules, 'R04_BH');
  const r5 = getRule(rules, 'R05_BW');
  const r6 = getRule(rules, 'R06_ABACK');
  const r7 = getRule(rules, 'R07_ASEAT');
  const r8 = getRule(rules, 'R08_DH');
  const r10 = getRule(rules, 'R10_UTC');
  const r11 = getRule(rules, 'R11_UKD');
  const r12 = getRule(rules, 'R12_DWD');

  const seatAngleDeg = r7.offsetMm;
  let backrestAngleDeg = r6.offsetMm;

  const phMm = valMm('poplitealHeight', r1.targetPercentile, 36);
  let seatHeightMm = Math.round((phMm * r1.multiplier + r1.offsetMm) * Math.cos((seatAngleDeg * Math.PI) / 180));

  const bplMm = valMm('buttockPoplitealLen', r2.targetPercentile, 38);
  const seatDepthMm = Math.round(bplMm * r2.multiplier + r2.offsetMm);

  const hbMm = valMm('hipBreadthSit', r3.targetPercentile, 31);
  const seatWidthMm = Math.round(hbMm * r3.multiplier + r3.offsetMm);

  const sshMm = valMm('sittingShoulderHeight', r4.targetPercentile, 45);
  const backrestHeightMm = Math.round(sshMm * r4.multiplier + r4.offsetMm);

  const sbMm = valMm('shoulderBreadth', r5.targetPercentile, 36);
  const backrestWidthMm = Math.round(Math.max(sbMm * r5.multiplier + r5.offsetMm, seatWidthMm - 20));

  const sehMm = valMm('sittingElbowHeight', r8.targetPercentile, 20);
  let deskHeightMm = Math.round(seatHeightMm + sehMm * r8.multiplier + r8.offsetMm);

  const ttMm = valMm('thighThickness', r10.targetPercentile, 13.5);
  let underDeskThighClearMm = Math.round(seatHeightMm + ttMm * r10.multiplier + r10.offsetMm);

  // Ensure apron leaves room for thigh clearance
  if (deskHeightMm - underDeskThighClearMm < 20) {
    deskHeightMm = underDeskThighClearMm + 20;
  }

  const bklMm = valMm('buttockKneeLength', r11.targetPercentile, 49);
  const underDeskKneeDepthMm = Math.round(Math.max(420, bklMm * r11.multiplier - seatDepthMm + r11.offsetMm));

  const eebMm = valMm('elbowToElbowBreadth', r12.targetPercentile, 42);
  const falMm = valMm('forearmLength', r12.targetPercentile, 38);
  const deskMult = furnitureType === 'DOUBLE_DESK' ? 2 : 1;
  let deskWidthMm = Math.round(deskMult * Math.max(600, eebMm * r12.multiplier + r12.offsetMm));
  const deskDepthMm = Math.round(Math.max(450, falMm * 1.25));

  // Apply Special-Needs Overrides (Module M4)
  let lumbarBolsterHeightMm: number | null = null;
  let hasSwingingFootrest = false;
  let isMatteHighContrast = false;
  let deskTiltDeg = 0;
  let isWheelchairAccessible = false;

  if (inclusiveVariant === 'WHEELCHAIR') {
    isWheelchairAccessible = true;
    deskHeightMm = Math.max(750, deskHeightMm);
    underDeskThighClearMm = Math.max(700, deskHeightMm - 30);
    deskWidthMm = Math.max(850, deskWidthMm);
    seatHeightMm = Math.min(seatHeightMm, 440);
  } else if (inclusiveVariant === 'ADHD') {
    hasSwingingFootrest = true;
  } else if (inclusiveVariant === 'LUMBAR') {
    backrestAngleDeg = 110;
    lumbarBolsterHeightMm = Math.round(backrestHeightMm * 0.48);
  } else if (inclusiveVariant === 'LOW_VISION') {
    isMatteHighContrast = true;
    deskTiltDeg = 12;
  }

  const seatDeskDiffMm = deskHeightMm - seatHeightMm;
  const apronMaxThicknessMm = Math.max(18, deskHeightMm - underDeskThighClearMm);

  return {
    seatHeightMm,
    seatDepthMm,
    seatWidthMm,
    backrestHeightMm,
    backrestWidthMm,
    backrestAngleDeg,
    seatAngleDeg,
    deskHeightMm,
    seatDeskDiffMm,
    underDeskThighClearMm,
    underDeskKneeDepthMm,
    deskWidthMm,
    deskDepthMm,
    apronMaxThicknessMm,
    lumbarBolsterHeightMm,
    hasSwingingFootrest,
    isMatteHighContrast,
    deskTiltDeg,
    isWheelchairAccessible,
  };
}

export interface HealthMaterialAdvice {
  sittingRiskLevel: 'LOW' | 'MODERATE' | 'HIGH';
  breakRecommendationEn: string;
  breakRecommendationAr: string;
  materialsEn: string[];
  materialsAr: string[];
}

export function getHealthAndMaterialAdvice(
  sittingMinutes: number,
  inclusiveVariant: SpecialNeedsProfile
): HealthMaterialAdvice {
  const risk: 'LOW' | 'MODERATE' | 'HIGH' =
    sittingMinutes > 45 ? 'HIGH' : sittingMinutes >= 35 ? 'MODERATE' : 'LOW';

  return {
    sittingRiskLevel: risk,
    breakRecommendationEn:
      risk === 'HIGH'
        ? `Session (${sittingMinutes} min) exceeds 45-min postural threshold: enforce a 5-min micro-mobility break every 30 min.`
        : `Session (${sittingMinutes} min) fits standard cadence: schedule a 3–5 min standing stretch between lessons.`,
    breakRecommendationAr:
      risk === 'HIGH'
        ? `مدة الجلوس (${sittingMinutes} د) تتجاوز عتبة الخطر 45 دقيقة: يُوصى بفاصل حركي 5 دقائق كل 30 دقيقة.`
        : `مدة الجلوس (${sittingMinutes} د) مقبولة: يُوصى باستراحة تمدد 3–5 دقائق بين الحصص.`,
    materialsEn: [
      'Beech / High-pressure laminated solid timber (EN 1729-2 Class B impact)',
      'Powder-coated Ø28 mm tubular steel frame (1.5 mm wall thickness)',
      inclusiveVariant === 'LOW_VISION'
        ? 'Ultra-matte (<10 GU) anti-glare top with 7:1 high-contrast edge band'
        : 'Antimicrobial matte lacquer surface, formaldehyde-free E1 resin',
    ],
    materialsAr: [
      'خشب زان أو صفائح عالية الضغط مقاومة للصدمات (EN 1729-2)',
      'هيكل أنبوبي فولاذي مطلي إلكتروستاتيكياً قطر 28 مم (سمك 1.5 مم)',
      inclusiveVariant === 'LOW_VISION'
        ? 'سطح مطفأ مضاد للانعكاس (<10 GU) مع حافة عالية التباين (WCAG)'
        : 'طلاء مضاد للبكتيريا سهل التنظيف وخالٍ من الفورمالديهايد (E1)',
    ],
  };
}
