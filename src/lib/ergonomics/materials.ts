import type {
  NormalizedStudentRecord,
  SpecialNeedsProfile,
  Stage,
} from '../anthropometry/validation';
import { computeVariableStats, extractCohortVariableValues } from '../statistics/descriptive';
import type { ComputedDimensionsMm } from './equations';

export interface ManufacturingCutItem {
  code: string;
  componentEn: string;
  componentAr: string;
  materialEn: string;
  materialAr: string;
  dimensionsSpec: string;
  tolerance: string;
  isInclusivePart?: boolean;
}

export interface StructuralMaterialSpec {
  stage: Stage;
  effectiveTier: Stage;
  sampleCount: number;
  meanWeightKg: number;
  p50WeightKg: number;
  p95WeightKg: number;
  maxWeightKg: number;
  designStaticLoadKg: number;
  designStaticLoadN: number;
  en1729LoadClass: string;
  en1729LoadClassAr: string;
  weightEscalated: boolean;
  escalationReasonEn: string | null;
  escalationReasonAr: string | null;
  // Core structural material selections
  seatShellEn: string;
  seatShellAr: string;
  seatThicknessMm: number;
  desktopMaterialEn: string;
  desktopMaterialAr: string;
  desktopThicknessMm: number;
  chairFrameSpecEn: string;
  chairFrameSpecAr: string;
  deskFrameSpecEn: string;
  deskFrameSpecAr: string;
  steelTubeDiaMm: number;
  steelWallMm: number;
  edgeRadiusMm: number;
  finishSpecEn: string;
  finishSpecAr: string;
  inclusiveAddonsEn: string[];
  inclusiveAddonsAr: string[];
  cutList: ManufacturingCutItem[];
}

interface StageMaterialTier {
  stage: Stage;
  defaultWeightKg: number;
  nominalP95MaxKg: number;
  nominalAbsMaxKg: number;
  baseStaticLoadKg: number;
  en1729LoadClass: string;
  en1729LoadClassAr: string;
  seatShellEn: string;
  seatShellAr: string;
  seatThicknessMm: number;
  desktopMaterialEn: string;
  desktopMaterialAr: string;
  desktopThicknessMm: number;
  chairFrameSpecEn: string;
  chairFrameSpecAr: string;
  deskFrameSpecEn: string;
  deskFrameSpecAr: string;
  steelTubeDiaMm: number;
  steelWallMm: number;
  edgeRadiusMm: number;
  finishSpecEn: string;
  finishSpecAr: string;
}

export const STAGE_MATERIAL_TIERS: Record<Stage, StageMaterialTier> = {
  KINDERGARTEN: {
    stage: 'KINDERGARTEN',
    defaultWeightKg: 17.5,
    nominalP95MaxKg: 26,
    nominalAbsMaxKg: 32,
    baseStaticLoadKg: 60,
    en1729LoadClass: 'EN 1729-2 Class 0–1 (Light Child-Safe)',
    en1729LoadClassAr: 'EN 1729-2 الفئة 0–1 (خفيف وآمن للطفولة المبكرة)',
    seatShellEn: 'Lightweight Copolymer Polypropylene (PP) / 16 mm Rounded Birch Ply',
    seatShellAr: 'بوليبروبيلين كوبوليمر خفيف الوزن أو خشب بتولا مقوّس 16 مم',
    seatThicknessMm: 16,
    desktopMaterialEn: '18 mm Birch Plywood + Soft-Touch Antimicrobial Matte Laminate',
    desktopMaterialAr: 'خشب بتولا 18 مم بطبقة لامينيت مطفأة مضادة للبكتيريا',
    desktopThicknessMm: 18,
    chairFrameSpecEn: 'Ø22 × 1.2 mm Lightweight Powder-Coated Tubular Steel / Aluminum',
    chairFrameSpecAr: 'فولاذ أنبوبي خفيف أو ألمنيوم قطر 22 مم (سمك 1.2 مم) مطلي إلكتروستاتيكياً',
    deskFrameSpecEn: '25×25 × 1.2 mm Rounded-Corner Powder-Coated Steel Legs',
    deskFrameSpecAr: 'أرجل فولاذية بحواف دائرية 25×25 مم (سمك 1.2 مم)',
    steelTubeDiaMm: 22,
    steelWallMm: 1.2,
    edgeRadiusMm: 12,
    finishSpecEn: 'R12 child-safe soft-bumper ABS edge, zero-VOC formaldehyde-free E0/E1 finish',
    finishSpecAr: 'حواف أمان دائرية R12 ماصة للصدمات، طلاء خالٍ من الفورمالديهايد E0/E1',
  },
  PRIMARY: {
    stage: 'PRIMARY',
    defaultWeightKg: 31.0,
    nominalP95MaxKg: 46,
    nominalAbsMaxKg: 55,
    baseStaticLoadKg: 85,
    en1729LoadClass: 'EN 1729-2 Class 2–3 (Primary Ergonomic)',
    en1729LoadClassAr: 'EN 1729-2 الفئة 2–3 (خفيف–متوسط للطور الابتدائي)',
    seatShellEn: 'High-Impact Ergonomic Polypropylene or 18 mm Molded Birch Plywood',
    seatShellAr: 'بوليبروبيلين مقاوم للصدمات أو خشب بتولا مقولب 18 مم (خفيف الحركة)',
    seatThicknessMm: 18,
    desktopMaterialEn: '20 mm Birch / Beech HPL E1 Laminate (Scratch-Resistant)',
    desktopMaterialAr: 'لوح خشب بتولا/زان مغلف بصفائح HPL سمك 20 مم مقاوم للخدش',
    desktopThicknessMm: 20,
    chairFrameSpecEn: 'Ø25 × 1.4 mm Powder-Coated Tubular Steel Frame',
    chairFrameSpecAr: 'هيكل فولاذي أنبوبي مطلي قطر 25 مم (سمك الجدار 1.4 مم)',
    deskFrameSpecEn: '28×28 × 1.4 mm Telescopic Powder-Coated Steel Legs',
    deskFrameSpecAr: 'أرجل فولاذية تلسكوبية 28×28 مم (سمك 1.4 مم)',
    steelTubeDiaMm: 25,
    steelWallMm: 1.4,
    edgeRadiusMm: 8,
    finishSpecEn: 'R8 anti-impact ABS edge banding, antimicrobial E1 matte lacquer',
    finishSpecAr: 'شريط حواف ABS مقاوم للصدمات R8، طلاء مطفأ مضاد للبكتيريا (E1)',
  },
  MIDDLE: {
    stage: 'MIDDLE',
    defaultWeightKg: 48.0,
    nominalP95MaxKg: 72,
    nominalAbsMaxKg: 85,
    baseStaticLoadKg: 110,
    en1729LoadClass: 'EN 1729-2 Class 4–5 (Standard Reinforced)',
    en1729LoadClassAr: 'EN 1729-2 الفئة 4–5 (متوسط مقوّى للطور المتوسط)',
    seatShellEn: '20 mm Contoured Molded Beech Plywood (EN 1729-2 Class B)',
    seatShellAr: 'خشب زان مقولب مقعّر سمك 20 مم (مقاوم للصدمات الفئة B)',
    seatThicknessMm: 20,
    desktopMaterialEn: '22 mm High-Pressure Laminate (HPL) over Multi-Ply Beech Core',
    desktopMaterialAr: 'صفائح ضغط عالي HPL سمك 22 مم على قلب خشب زان متعدد الطبقات',
    desktopThicknessMm: 22,
    chairFrameSpecEn: 'Ø28 × 1.5 mm Welded Tubular Steel Frame',
    chairFrameSpecAr: 'هيكل فولاذي أنبوبي ملحوم قطر 28 مم (سمك الجدار 1.5 مم)',
    deskFrameSpecEn: '32×32 × 1.5 mm Telescopic Structural Steel Legs',
    deskFrameSpecAr: 'أرجل فولاذية هيكلية تلسكوبية 32×32 مم (سمك 1.5 مم)',
    steelTubeDiaMm: 28,
    steelWallMm: 1.5,
    edgeRadiusMm: 5,
    finishSpecEn: 'R5 2 mm impact-grade ABS edge, formaldehyde-free E1 polyurethane seal',
    finishSpecAr: 'حواف ABS مقواة R5 سمك 2 مم، طلاء بولي يوريثان خالٍ من الفورمالديهايد',
  },
  SECONDARY: {
    stage: 'SECONDARY',
    defaultWeightKg: 64.0,
    nominalP95MaxKg: 98,
    nominalAbsMaxKg: 115,
    baseStaticLoadKg: 135,
    en1729LoadClass: 'EN 1729-2 Class 6 (Heavy Structural)',
    en1729LoadClassAr: 'EN 1729-2 الفئة 6 (تحمّل هيكلي عالٍ للطور الثانوي)',
    seatShellEn: '22 mm High-Density Laminated Beech / Compact HPL Ergonomic Shell',
    seatShellAr: 'خشب زان عالي الكثافة أو صفائح HPL مضغوطة سمك 22 مم',
    seatThicknessMm: 22,
    desktopMaterialEn: '24 mm High-Density Phenolic HPL / Solid Beech Composite (Class B+)',
    desktopMaterialAr: 'سطح فينولي HPL عالي الكثافة / زان صلب سمك 24 مم مقاوم للأحمال',
    desktopThicknessMm: 24,
    chairFrameSpecEn: 'Ø32 × 1.8 mm Reinforced Welded Tubular Steel + Under-Seat Gussets',
    chairFrameSpecAr: 'فولاذ أنبوبي مقوّى ملحوم قطر 32 مم (سمك 1.8 مم) بدعامات سفلية',
    deskFrameSpecEn: '35×35 × 2.0 mm Heavy-Gauge Welded Steel Legs with Corner Gussets',
    deskFrameSpecAr: 'أرجل فولاذية ثقيلة 35×35 مم (سمك 2.0 مم) مع دعامات زاوية مقواة',
    steelTubeDiaMm: 32,
    steelWallMm: 1.8,
    edgeRadiusMm: 3,
    finishSpecEn: 'R3 heavy-duty 3 mm edge profile, abrasion & stain-resistant industrial HPL',
    finishSpecAr: 'حواف صناعية R3 سمك 3 مم، مقاومة عالية للاحتكاك والخدش والمواد الكيميائية',
  },
  UNIVERSITY: {
    stage: 'UNIVERSITY',
    defaultWeightKg: 74.0,
    nominalP95MaxKg: 115,
    nominalAbsMaxKg: 135,
    baseStaticLoadKg: 155,
    en1729LoadClass: 'EN 1729-2 Class 7 (Heavy-Duty Institutional)',
    en1729LoadClassAr: 'EN 1729-2 الفئة 7 (استخدام جامعي ومؤسسي ثقيل)',
    seatShellEn: '24 mm Solid Beech / Compact Phenolic HPL Structural Shell',
    seatShellAr: 'خشب زان صلب أو صفائح فينولية مضغوطة سمك 24 مم للأحمال العالية',
    seatThicknessMm: 24,
    desktopMaterialEn: '25 mm Solid Compact Phenolic Laminate (Chemical & Heavy-Impact Rated)',
    desktopMaterialAr: 'سطح لامينيت فينولي صلب سمك 25 مم مقاوم للصدمات والمواد المخبرية',
    desktopThicknessMm: 25,
    chairFrameSpecEn: 'Ø35 × 2.0 mm Heavy Structural Welded Steel Frame',
    chairFrameSpecAr: 'هيكل فولاذي ثقيل ملحوم قطر 35 مم (سمك الجدار 2.0 مم)',
    deskFrameSpecEn: '40×40 × 2.0 mm Institutional Steel Frame with Cross-Bracing',
    deskFrameSpecAr: 'إطار فولاذي مؤسسي 40×40 مم (سمك 2.0 مم) مع تدعيم عرضي',
    steelTubeDiaMm: 35,
    steelWallMm: 2.0,
    edgeRadiusMm: 3,
    finishSpecEn: 'R3 chamfered phenolic core edge, industrial anti-scratch matte finish',
    finishSpecAr: 'حواف فينولية مشطوفة R3، تشطيب صناعي مطفأ مقاوم للخدش',
  },
};

const STAGE_ORDER: Stage[] = ['KINDERGARTEN', 'PRIMARY', 'MIDDLE', 'SECONDARY', 'UNIVERSITY'];

/**
 * Computes EN 1729-2 manufacturing materials, structural steel gauge, load class,
 * and dynamic BOM cut-list from student cohort weights, educational stage, and
 * inclusive profile requirements.
 */
export function computeStructuralMaterialSpec(
  students: NormalizedStudentRecord[],
  stage: Stage = 'PRIMARY',
  inclusiveVariant: SpecialNeedsProfile = 'NONE',
  dimensions?: ComputedDimensionsMm
): StructuralMaterialSpec {
  const baseTier = STAGE_MATERIAL_TIERS[stage] ?? STAGE_MATERIAL_TIERS.PRIMARY;

  let meanWeightKg = baseTier.defaultWeightKg;
  let p50WeightKg = baseTier.defaultWeightKg;
  let p95WeightKg = Number((baseTier.defaultWeightKg * 1.22).toFixed(1));
  let maxWeightKg = Number((baseTier.defaultWeightKg * 1.3).toFixed(1));

  if (students.length > 0) {
    const weights = extractCohortVariableValues(students, 'weightKg');
    const stats = computeVariableStats(weights, 'weightKg');
    meanWeightKg = stats.mean;
    p50WeightKg = stats.percentiles.p50;
    p95WeightKg = stats.percentiles.p95;
    maxWeightKg = stats.max;
  }

  // Dynamic weight-driven load escalation per EN 1729-2
  const stageIdx = STAGE_ORDER.indexOf(stage);
  const exceedsNominal =
    p95WeightKg > baseTier.nominalP95MaxKg || maxWeightKg > baseTier.nominalAbsMaxKg;

  let effectiveTier = baseTier;
  let weightEscalated = false;
  let escalationReasonEn: string | null = null;
  let escalationReasonAr: string | null = null;
  let extraWallMm = 0;

  if (exceedsNominal) {
    weightEscalated = true;
    const nextIdx = Math.min(STAGE_ORDER.length - 1, stageIdx + 1);
    effectiveTier = STAGE_MATERIAL_TIERS[STAGE_ORDER[nextIdx]];
    if (stageIdx === STAGE_ORDER.length - 1) {
      extraWallMm = 0.5;
    }
    escalationReasonEn = `Cohort P95 (${p95WeightKg} kg) / Max (${maxWeightKg} kg) exceeds ${stage} nominal weight threshold (${baseTier.nominalP95MaxKg}/${baseTier.nominalAbsMaxKg} kg) — steel gauge & load class automatically upgraded to ${effectiveTier.en1729LoadClass}.`;
    escalationReasonAr = `المئين P95 (${p95WeightKg} كغ) أو الوزن الأقصى (${maxWeightKg} كغ) يتجاوز الحد الاسمي لطور ${stage} (${baseTier.nominalP95MaxKg}/${baseTier.nominalAbsMaxKg} كغ) — تم ترقية سماكة الفولاذ وفئة التحمل تلقائياً إلى ${effectiveTier.en1729LoadClassAr}.`;
  }

  // Compute design static load (with EN 1729-2 dynamic safety factor 1.4x)
  const rawLoad = Math.max(
    effectiveTier.baseStaticLoadKg,
    p95WeightKg * 1.45,
    maxWeightKg * 1.35
  );
  const designStaticLoadKg = Math.ceil(rawLoad / 5) * 5;
  const designStaticLoadN = Math.round(designStaticLoadKg * 9.81);
  const finalWallMm = Number((effectiveTier.steelWallMm + extraWallMm).toFixed(1));

  const inclusiveAddonsEn: string[] = [];
  const inclusiveAddonsAr: string[] = [];

  let desktopMaterialEn = effectiveTier.desktopMaterialEn;
  let desktopMaterialAr = effectiveTier.desktopMaterialAr;
  let deskFrameSpecEn = effectiveTier.deskFrameSpecEn;
  let deskFrameSpecAr = effectiveTier.deskFrameSpecAr;

  if (inclusiveVariant === 'WHEELCHAIR') {
    deskFrameSpecEn = `Open Cantilever C-Frame Steel (${effectiveTier.steelTubeDiaMm + 10}×${effectiveTier.steelTubeDiaMm + 10}×${Math.max(2.0, finalWallMm)} mm), zero lower crossbar, crank/hydraulic lift 650–850 mm`;
    deskFrameSpecAr = `هيكل فولاذي مفتوح بشكل C (${effectiveTier.steelTubeDiaMm + 10}×${effectiveTier.steelTubeDiaMm + 10}×${Math.max(2.0, finalWallMm)} مم) بدون عوارض سفلية، آلية رفع 650–850 مم`;
    inclusiveAddonsEn.push(
      'CNC-routed curved ergonomic front cutout with R15 soft-bumper edge for wheelchair approach',
      'Open knee-clearance chassis (width ≥ 780 mm, depth ≥ 500 mm, under-clearance ≥ 700 mm)',
      'Lockable medical-grade non-marking casters & hydraulic/mechanical tilt (0°–20°)'
    );
    inclusiveAddonsAr.push(
      'تجويف أمامي منحني مقصوص بـ CNC مع حافة ناعمة R15 لتقريب الكرسي المتحرك',
      'خلوص ركبة مفتوح بدون عوارض (عرض ≥ 780 مم، عمق ≥ 500 مم، ارتفاع سفلي ≥ 700 مم)',
      'عجلات طبية قابلة للقفل وآلية ميلان ميكانيكية/هيدروليكية (0°–20°)'
    );
  } else if (inclusiveVariant === 'MOTOR_SUPPORT') {
    inclusiveAddonsEn.push(
      'Height-adjustable PU-padded supportive armrests (180–240 mm) & bilateral lateral thoracic bolsters',
      'Integrated height & angle-adjustable anti-slip steel footrest plate',
      'Washable antimicrobial pelvic/chest safety strap & optional contoured headrest',
      'Hydraulic tiltable worktop (0°–25°) with front paper/book stopper rail'
    );
    inclusiveAddonsAr.push(
      'مساند ذراعين مبطنة قابلة للتعديل (180–240 مم) مع دعم جانبي للجذع (Lateral Thoracic)',
      'مسند قدمين مدمج مضاد للانزلاق وقابل لتعديل الارتفاع والزاوية',
      'حزام تثبيت مريح مضاد للبكتيريا ومسند رأس مبطن (اختياري)',
      'سطح طاولة هيدروليكي مائل (0°–25°) مع حاجز سفلي لمنع انزلاق الكتب'
    );
  } else if (inclusiveVariant === 'LOW_VISION') {
    desktopMaterialEn = `${effectiveTier.desktopThicknessMm} mm Ultra-Matte (<10 GU) Anti-Glare HPL + ≥30 LRV High-Contrast Edge`;
    desktopMaterialAr = `سطح HPL فائق التعتيم (<10 GU) مضاد للانعكاس سمك ${effectiveTier.desktopThicknessMm} مم مع حواف متباينة (≥30 LRV)`;
    inclusiveAddonsEn.push(
      'High-contrast perimeter edge band (≥ 30 LRV / WCAG 7:1) for spatial boundary visibility',
      'Raised 8 mm tactile anti-slip edge lip around worktop perimeter',
      'Integrated inclined book/tablet reading stand (15°–30° adjustable angle)'
    );
    inclusiveAddonsAr.push(
      'أطراف وحواف عالية التباين اللوني (≥ 30 LRV) لتمييز حدود الطاولة بصرياً',
      'حواف لمسية بارزة (8 مم) مانعة لانزلاق الأدوات والأقلام',
      'حامل كتب ولوحي مدمج ومقرب بزاوية قراءة مائلة (15°–30°)'
    );
  } else if (inclusiveVariant === 'ADHD') {
    inclusiveAddonsEn.push(
      'Active/dynamic wobble-flex elastomeric chair glides for quiet micro-movement',
      'Heavy-duty silent EPDM foot fidget resistance band / cushioned pendulum footrest'
    );
    inclusiveAddonsAr.push(
      'قواعد مقعد حركي ديناميكي (Active Seating) لامتصاص الحركة بهدوء دون ضوضاء',
      'أحزمة مقاومة للقدم (EPDM Fidget Bands) أو مسند قدم مبطن مرن'
    );
  } else if (inclusiveVariant === 'LUMBAR') {
    inclusiveAddonsEn.push(
      'Molded high-resilience PU lumbar bolster positioned at 48% backrest height (110° pitch)'
    );
    inclusiveAddonsAr.push(
      'وسادة دعم قطني مقولبة عالية المرونة عند 48% من ارتفاع مسند الظهر (ميل 110°)'
    );
  }

  // Build dynamic BOM Cut-List using real computed dimensions + stage/weight material spec
  const dw = dimensions?.deskWidthMm ?? 650;
  const dd = dimensions?.deskDepthMm ?? 480;
  const dh = dimensions?.deskHeightMm ?? 640;
  const sw = dimensions?.seatWidthMm ?? 360;
  const sd = dimensions?.seatDepthMm ?? 340;
  const sh = dimensions?.seatHeightMm ?? 380;
  const bw = dimensions?.backrestWidthMm ?? 340;
  const backDeg = dimensions?.backrestAngleDeg ?? 100;

  const cutList: ManufacturingCutItem[] = [
    {
      code: 'BOM-01',
      componentEn:
        inclusiveVariant === 'WHEELCHAIR'
          ? 'Adaptive Desktop Panel (with Ergonomic Cutout)'
          : 'Desktop Worktop Panel',
      componentAr:
        inclusiveVariant === 'WHEELCHAIR'
          ? 'لوح سطح الطاولة التكيفي (مع تجويف أمامي)'
          : 'لوح سطح الطاولة',
      materialEn: desktopMaterialEn,
      materialAr: desktopMaterialAr,
      dimensionsSpec:
        inclusiveVariant === 'WHEELCHAIR' && dimensions?.ergonomicCutoutWidthMm
          ? `${dw} × ${dd} × ${effectiveTier.desktopThicknessMm} mm (Cutout ${dimensions.ergonomicCutoutWidthMm}×${dimensions.ergonomicCutoutDepthMm} mm)`
          : `${dw} × ${dd} × ${effectiveTier.desktopThicknessMm} mm (R${effectiveTier.edgeRadiusMm})`,
      tolerance: '±2.0 mm',
    },
    {
      code: 'BOM-02',
      componentEn:
        inclusiveVariant === 'WHEELCHAIR'
          ? 'Open Cantilever C-Frame Desk Legs (×2)'
          : 'Desk Structural Legs (×4)',
      componentAr:
        inclusiveVariant === 'WHEELCHAIR'
          ? 'هيكل طاولة مفتوح C-Frame (×2)'
          : 'أرجل الطاولة الفولاذية (×4)',
      materialEn: deskFrameSpecEn,
      materialAr: deskFrameSpecAr,
      dimensionsSpec:
        inclusiveVariant === 'WHEELCHAIR'
          ? `Adj 650–850 mm · Cw ≥ ${dimensions?.wheelchairAccessWidthMm ?? 780} mm`
          : `H = ${dh - effectiveTier.desktopThicknessMm} mm · Load ${designStaticLoadKg} kg`,
      tolerance: '±1.5 mm',
    },
  ];

  if (inclusiveVariant !== 'WHEELCHAIR') {
    cutList.push(
      {
        code: 'BOM-03',
        componentEn: 'Contoured Waterfall Seat Shell',
        componentAr: 'لوح المقعد المقعّر',
        materialEn: effectiveTier.seatShellEn,
        materialAr: effectiveTier.seatShellAr,
        dimensionsSpec: `${sw} × ${sd} × ${effectiveTier.seatThicknessMm} mm`,
        tolerance: '±2.0 mm',
      },
      {
        code: 'BOM-04',
        componentEn: 'Ergonomic Backrest Shell',
        componentAr: 'مسند الظهر الإرغونومي',
        materialEn: effectiveTier.seatShellEn,
        materialAr: effectiveTier.seatShellAr,
        dimensionsSpec: `${bw} × 165 × ${effectiveTier.seatThicknessMm} mm · α=${backDeg}°`,
        tolerance: '±1.5°',
      },
      {
        code: 'BOM-05',
        componentEn: 'Chair Tubular Steel Frame',
        componentAr: 'هيكل الكرسي الفولاذي',
        materialEn: effectiveTier.chairFrameSpecEn,
        materialAr: effectiveTier.chairFrameSpecAr,
        dimensionsSpec: `H = ${sh - effectiveTier.seatThicknessMm} mm · Ø${effectiveTier.steelTubeDiaMm}×${finalWallMm} mm`,
        tolerance: '±1.5 mm',
      }
    );
  }

  // Append adaptive hardware BOM rows
  if (inclusiveVariant === 'WHEELCHAIR') {
    cutList.push({
      code: 'ADA-01',
      componentEn: 'Hydraulic/Crank Lift & Tilt Assembly + Lockable Casters',
      componentAr: 'آلية الرفع والميلان الهيدروليكية + عجلات قابلة للقفل',
      materialEn: 'Gas-spring / Dual-crank steel lift + 4× medical lockable casters',
      materialAr: 'مكبس هيدروليكي/ذراع تعديل + 4 عجلات طبية قابلة للقفل',
      dimensionsSpec: `650–850 mm · Tilt 0°–${dimensions?.deskTiltDeg ?? 15}°`,
      tolerance: '±1.0°',
      isInclusivePart: true,
    });
  } else if (inclusiveVariant === 'MOTOR_SUPPORT') {
    cutList.push(
      {
        code: 'INC-01',
        componentEn: 'Adjustable Armrests + Lateral Thoracic Pads',
        componentAr: 'مساند ذراعين قابلة للتعديل + دعامات جانبية للجذع',
        materialEn: 'High-density medical PU foam on anodized steel brackets',
        materialAr: 'إسفنج طبي عالي الكثافة على دعامات فولاذية قابلة للتعديل',
        dimensionsSpec: `Armrest H = ${dimensions?.armrestHeightMm ?? 210} mm (180–240 mm)`,
        tolerance: '±2.0 mm',
        isInclusivePart: true,
      },
      {
        code: 'INC-02',
        componentEn: 'Integrated Adjustable Footrest + Safety Harness Kit',
        componentAr: 'مسند قدمين مدمج قابل للتعديل + طقم حزام أمان/مسند رأس',
        materialEn: 'Anti-slip textured steel plate + antimicrobial quick-release belt',
        materialAr: 'صفيحة فولاذية مانعة للانزلاق + حزام تثبيت طبي مضاد للبكتيريا',
        dimensionsSpec: `Tilt 0°–${dimensions?.deskTiltDeg ?? 20}° · Footrest adj`,
        tolerance: '±2.0 mm',
        isInclusivePart: true,
      }
    );
  } else if (inclusiveVariant === 'LOW_VISION') {
    cutList.push({
      code: 'VIS-01',
      componentEn: 'Integrated Tilted Book Stand + Tactile Anti-Slip Lip',
      componentAr: 'حامل كتب مائل مدمج + حافة لمسية مانعة للانزلاق',
      materialEn: 'Matte anodized aluminum easel + ≥30 LRV contrast silicone edge lip',
      materialAr: 'حامل ألمنيوم مطفأ + حافة سيليكون عالية التباين (≥30 LRV)',
      dimensionsSpec: `Easel ${dimensions?.readingStandAngleDeg ?? 22}° (15°–30°) · 8 mm lip`,
      tolerance: '±1.0 mm',
      isInclusivePart: true,
    });
  } else if (inclusiveVariant === 'ADHD') {
    cutList.push({
      code: 'NEU-01',
      componentEn: 'Active Seating Flex Glides + Silent Foot Fidget Band',
      componentAr: 'قواعد جلوس ديناميكي مرنة + حزام مقاومة صامت للقدمين',
      materialEn: 'Elastomeric active-base glides + heavy-duty 15 mm EPDM foot band',
      materialAr: 'قواعد مطاطية مرنة + شريط مقاومة EPDM صامت سمك 15 مم',
      dimensionsSpec: `Span ${Math.round(dw * 0.72)} mm · Silent damped`,
      tolerance: '±3.0 mm',
      isInclusivePart: true,
    });
  } else if (inclusiveVariant === 'LUMBAR') {
    cutList.push({
      code: 'LUM-01',
      componentEn: 'Contoured Lumbar Support Bolster',
      componentAr: 'وسادة دعم الفقرات القطنية',
      materialEn: 'High-resilience molded PU foam + breathable antimicrobial mesh',
      materialAr: 'إسفنج طبي عالي المرونة بغطاء مضاد للبكتيريا',
      dimensionsSpec: `Mount H = ${dimensions?.lumbarBolsterHeightMm ?? 150} mm above seat`,
      tolerance: '±2.0 mm',
      isInclusivePart: true,
    });
  }

  return {
    stage,
    effectiveTier: effectiveTier.stage,
    sampleCount: students.length,
    meanWeightKg,
    p50WeightKg,
    p95WeightKg,
    maxWeightKg,
    designStaticLoadKg,
    designStaticLoadN,
    en1729LoadClass: effectiveTier.en1729LoadClass,
    en1729LoadClassAr: effectiveTier.en1729LoadClassAr,
    weightEscalated,
    escalationReasonEn,
    escalationReasonAr,
    seatShellEn: effectiveTier.seatShellEn,
    seatShellAr: effectiveTier.seatShellAr,
    seatThicknessMm: effectiveTier.seatThicknessMm,
    desktopMaterialEn,
    desktopMaterialAr,
    desktopThicknessMm: effectiveTier.desktopThicknessMm,
    chairFrameSpecEn: effectiveTier.chairFrameSpecEn,
    chairFrameSpecAr: effectiveTier.chairFrameSpecAr,
    deskFrameSpecEn,
    deskFrameSpecAr,
    steelTubeDiaMm: effectiveTier.steelTubeDiaMm,
    steelWallMm: finalWallMm,
    edgeRadiusMm: effectiveTier.edgeRadiusMm,
    finishSpecEn: effectiveTier.finishSpecEn,
    finishSpecAr: effectiveTier.finishSpecAr,
    inclusiveAddonsEn,
    inclusiveAddonsAr,
    cutList,
  };
}
