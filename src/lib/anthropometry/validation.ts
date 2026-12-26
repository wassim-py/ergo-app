export type Sex = 'M' | 'F';
export type Stage = 'KINDERGARTEN' | 'PRIMARY' | 'MIDDLE' | 'SECONDARY' | 'UNIVERSITY';
export type SpecialNeedsProfile =
  | 'NONE'
  | 'WHEELCHAIR'
  | 'MOTOR_SUPPORT'
  | 'LUMBAR'
  | 'LOW_VISION'
  | 'ADHD';
export type CaptureMethod = 'MANUAL' | 'EXCEL' | 'CAMERA';

export const ALL_STAGES: Stage[] = [
  'KINDERGARTEN',
  'PRIMARY',
  'MIDDLE',
  'SECONDARY',
  'UNIVERSITY',
];

export const ALL_SPECIAL_NEEDS: SpecialNeedsProfile[] = [
  'NONE',
  'WHEELCHAIR',
  'MOTOR_SUPPORT',
  'LUMBAR',
  'LOW_VISION',
  'ADHD',
];

export interface StudentRecordInput {
  id?: string;
  studentCode: string;
  age: number;
  sex: Sex;
  specialNeedsProfile?: SpecialNeedsProfile;
  captureMethod?: CaptureMethod;
  // Core 9 (8 cm + weightKg)
  stature: number;
  sittingHeight: number;
  poplitealHeight: number;
  buttockPoplitealLen: number;
  sittingElbowHeight: number;
  hipBreadthSit: number;
  thighThickness: number;
  kneeHeightSit: number;
  weightKg?: number | null;
  // Extended 9 (cm)
  trunkLength?: number | null;
  thighLength?: number | null;
  lowerLegLength?: number | null;
  upperArmLength?: number | null;
  forearmLength?: number | null;
  shoulderBreadth?: number | null;
  elbowToElbowBreadth?: number | null;
  sittingShoulderHeight?: number | null;
  buttockKneeLength?: number | null;
  // Inclusive / Wheelchair Adaptive Measurements (cm, optional)
  wheelchairSeatHeight?: number | null;
  wheelchairArmrestHeight?: number | null;
  wheelchairWidth?: number | null;
  forwardReach?: number | null;
}

export interface NormalizedStudentRecord extends StudentRecordInput {
  specialNeedsProfile: SpecialNeedsProfile;
  captureMethod: CaptureMethod;
  weightKg: number;
  trunkLength: number;
  thighLength: number;
  lowerLegLength: number;
  upperArmLength: number;
  forearmLength: number;
  shoulderBreadth: number;
  elbowToElbowBreadth: number;
  sittingShoulderHeight: number;
  buttockKneeLength: number;
  wheelchairSeatHeight: number | null;
  wheelchairArmrestHeight: number | null;
  wheelchairWidth: number | null;
  forwardReach: number | null;
  estimatedFields: string[];
  hasOutlierWarning: boolean;
  outlierNotes: string[];
}

export type AnthropometricKey =
  | 'stature'
  | 'sittingHeight'
  | 'poplitealHeight'
  | 'buttockPoplitealLen'
  | 'sittingElbowHeight'
  | 'hipBreadthSit'
  | 'thighThickness'
  | 'kneeHeightSit'
  | 'weightKg'
  | 'trunkLength'
  | 'thighLength'
  | 'lowerLegLength'
  | 'upperArmLength'
  | 'forearmLength'
  | 'shoulderBreadth'
  | 'elbowToElbowBreadth'
  | 'sittingShoulderHeight'
  | 'buttockKneeLength';

export const CORE_MEASUREMENT_KEYS: AnthropometricKey[] = [
  'stature',
  'weightKg',
  'sittingHeight',
  'poplitealHeight',
  'buttockPoplitealLen',
  'sittingElbowHeight',
  'hipBreadthSit',
  'thighThickness',
  'kneeHeightSit',
];

export const EXTENDED_MEASUREMENT_KEYS: AnthropometricKey[] = [
  'trunkLength',
  'thighLength',
  'lowerLegLength',
  'upperArmLength',
  'forearmLength',
  'shoulderBreadth',
  'elbowToElbowBreadth',
  'sittingShoulderHeight',
  'buttockKneeLength',
];

export const ALL_MEASUREMENT_KEYS: AnthropometricKey[] = [
  ...CORE_MEASUREMENT_KEYS,
  ...EXTENDED_MEASUREMENT_KEYS,
];

interface Bounds {
  min: number;
  max: number;
}

const STAGE_BOUNDS: Record<Stage, Record<'stature' | 'poplitealHeight' | 'weightKg', Bounds>> = {
  KINDERGARTEN: {
    stature: { min: 80, max: 126 },
    poplitealHeight: { min: 18, max: 33 },
    weightKg: { min: 11, max: 30 },
  },
  PRIMARY: {
    stature: { min: 100, max: 162 },
    poplitealHeight: { min: 25, max: 44 },
    weightKg: { min: 15, max: 65 },
  },
  MIDDLE: {
    stature: { min: 125, max: 185 },
    poplitealHeight: { min: 31, max: 50 },
    weightKg: { min: 24, max: 95 },
  },
  SECONDARY: {
    stature: { min: 140, max: 205 },
    poplitealHeight: { min: 35, max: 55 },
    weightKg: { min: 36, max: 125 },
  },
  UNIVERSITY: {
    stature: { min: 148, max: 215 },
    poplitealHeight: { min: 36, max: 58 },
    weightKg: { min: 42, max: 145 },
  },
};

const STAGE_BMI_FACTOR: Record<Stage, number> = {
  KINDERGARTEN: 15.6,
  PRIMARY: 16.8,
  MIDDLE: 19.2,
  SECONDARY: 21.4,
  UNIVERSITY: 22.8,
};

export function inferStageFromAge(age: number): Stage {
  if (age < 6.0) return 'KINDERGARTEN';
  if (age < 11.2) return 'PRIMARY';
  if (age < 15.2) return 'MIDDLE';
  if (age < 18.5) return 'SECONDARY';
  return 'UNIVERSITY';
}

export function estimateExpectedWeightKg(statureCm: number, stage: Stage): number {
  const safeStature = Number.isFinite(statureCm) && statureCm > 50 ? statureCm : 135;
  const bmi = STAGE_BMI_FACTOR[stage] ?? 18.5;
  return Number((Math.pow(safeStature / 100, 2) * bmi).toFixed(1));
}

function cleanOptionalPositive(val: number | null | undefined): number | null {
  if (val !== null && val !== undefined && Number.isFinite(val) && val > 0) {
    return Number(val.toFixed(1));
  }
  return null;
}

/**
 * Validates physiological plausibility and fills missing extended fields using
 * Drillis & Contini (1966) proportional body-segment ratios when optional inputs
 * are omitted. Weight is a Core field in UI, while preserving BMI estimation
 * fallback for legacy Excel imports lacking a weight column.
 */
export function validateAndNormalizeStudent(
  raw: StudentRecordInput,
  cohortStage?: Stage
): NormalizedStudentRecord {
  const stage = cohortStage ?? inferStageFromAge(raw.age);
  const warnings: string[] = [];
  const estimatedFields: string[] = [];

  const bounds = STAGE_BOUNDS[stage] ?? STAGE_BOUNDS.PRIMARY;

  if (!Number.isFinite(raw.age) || raw.age < 3 || raw.age > 28) {
    warnings.push(`Age ${raw.age} yrs outside educational range (3–28)`);
  }

  if (!Number.isFinite(raw.stature) || raw.stature < 75 || raw.stature > 225) {
    warnings.push(`Stature ${raw.stature} cm is physiologically implausible`);
  } else if (raw.stature < bounds.stature.min || raw.stature > bounds.stature.max) {
    warnings.push(
      `Stature ${raw.stature} cm sits outside ${stage} expected band (${bounds.stature.min}–${bounds.stature.max} cm)`
    );
  }

  if (raw.poplitealHeight < 16 || raw.poplitealHeight > 62) {
    warnings.push(`Popliteal height ${raw.poplitealHeight} cm outside plausible bounds`);
  } else if (
    raw.poplitealHeight < bounds.poplitealHeight.min ||
    raw.poplitealHeight > bounds.poplitealHeight.max
  ) {
    warnings.push(
      `Popliteal height ${raw.poplitealHeight} cm outside ${stage} expected band (${bounds.poplitealHeight.min}–${bounds.poplitealHeight.max} cm)`
    );
  }

  if (raw.poplitealHeight >= raw.stature * 0.45) {
    warnings.push('Popliteal height exceeds 45% of stature');
  }
  if (raw.kneeHeightSit <= raw.poplitealHeight) {
    warnings.push('Sitting knee height should exceed popliteal height');
  }
  if (raw.sittingHeight >= raw.stature * 0.72 || raw.sittingHeight <= raw.stature * 0.38) {
    warnings.push('Sitting height ratio relative to stature is unusual');
  }
  if (raw.buttockPoplitealLen < 18 || raw.buttockPoplitealLen > 64) {
    warnings.push(`Buttock–popliteal length ${raw.buttockPoplitealLen} cm out of range`);
  }
  if (raw.sittingElbowHeight < 9 || raw.sittingElbowHeight > 36) {
    warnings.push(`Sitting elbow height ${raw.sittingElbowHeight} cm out of range`);
  }
  if (raw.hipBreadthSit < 16 || raw.hipBreadthSit > 58) {
    warnings.push(`Sitting hip breadth ${raw.hipBreadthSit} cm out of range`);
  }
  if (raw.thighThickness < 6 || raw.thighThickness > 26) {
    warnings.push(`Thigh thickness ${raw.thighThickness} cm out of range`);
  }

  const pickOrEstimate = (
    val: number | null | undefined,
    field: string,
    fallback: number
  ): number => {
    if (val !== null && val !== undefined && Number.isFinite(val) && val > 0) {
      return Number(val.toFixed(1));
    }
    estimatedFields.push(field);
    return Number(fallback.toFixed(1));
  };

  // Weight (Core field with BMI fallback for legacy spreadsheets)
  const weightKg = pickOrEstimate(
    raw.weightKg,
    'weightKg',
    estimateExpectedWeightKg(raw.stature, stage)
  );
  if (weightKg < bounds.weightKg.min || weightKg > bounds.weightKg.max) {
    warnings.push(
      `Weight ${weightKg} kg outside ${stage} expected band (${bounds.weightKg.min}–${bounds.weightKg.max} kg)`
    );
  }

  // Drillis & Contini proportional estimations for extended dimensions
  const sittingShoulderHeight = pickOrEstimate(
    raw.sittingShoulderHeight,
    'sittingShoulderHeight',
    raw.sittingHeight * 0.655
  );
  const trunkLength = pickOrEstimate(raw.trunkLength, 'trunkLength', sittingShoulderHeight * 0.88);
  const thighLength = pickOrEstimate(raw.thighLength, 'thighLength', raw.stature * 0.245);
  const lowerLegLength = pickOrEstimate(raw.lowerLegLength, 'lowerLegLength', raw.poplitealHeight);
  const upperArmLength = pickOrEstimate(raw.upperArmLength, 'upperArmLength', raw.stature * 0.186);
  const forearmLength = pickOrEstimate(raw.forearmLength, 'forearmLength', raw.stature * 0.254);
  const shoulderBreadth = pickOrEstimate(raw.shoulderBreadth, 'shoulderBreadth', raw.stature * 0.238);
  const elbowToElbowBreadth = pickOrEstimate(
    raw.elbowToElbowBreadth,
    'elbowToElbowBreadth',
    shoulderBreadth * 1.12
  );
  const buttockKneeLength = pickOrEstimate(
    raw.buttockKneeLength,
    'buttockKneeLength',
    raw.buttockPoplitealLen * 1.22
  );

  // Optional wheelchair / adaptive measurements validation
  const wheelchairSeatHeight = cleanOptionalPositive(raw.wheelchairSeatHeight);
  const wheelchairArmrestHeight = cleanOptionalPositive(raw.wheelchairArmrestHeight);
  const wheelchairWidth = cleanOptionalPositive(raw.wheelchairWidth);
  const forwardReach = cleanOptionalPositive(raw.forwardReach);

  if (wheelchairSeatHeight !== null && (wheelchairSeatHeight < 32 || wheelchairSeatHeight > 65)) {
    warnings.push(`Wheelchair seat height ${wheelchairSeatHeight} cm outside plausible range (32–65 cm)`);
  }
  if (wheelchairArmrestHeight !== null && (wheelchairArmrestHeight < 48 || wheelchairArmrestHeight > 85)) {
    warnings.push(`Wheelchair armrest height ${wheelchairArmrestHeight} cm outside plausible range (48–85 cm)`);
  }
  if (wheelchairWidth !== null && (wheelchairWidth < 42 || wheelchairWidth > 85)) {
    warnings.push(`Wheelchair width ${wheelchairWidth} cm outside plausible range (42–85 cm)`);
  }
  if (forwardReach !== null && (forwardReach < 22 || forwardReach > 75)) {
    warnings.push(`Forward reach ${forwardReach} cm outside plausible range (22–75 cm)`);
  }

  return {
    ...raw,
    specialNeedsProfile: raw.specialNeedsProfile ?? 'NONE',
    captureMethod: raw.captureMethod ?? 'MANUAL',
    weightKg,
    trunkLength,
    thighLength,
    lowerLegLength,
    upperArmLength,
    forearmLength,
    shoulderBreadth,
    elbowToElbowBreadth,
    sittingShoulderHeight,
    buttockKneeLength,
    wheelchairSeatHeight,
    wheelchairArmrestHeight,
    wheelchairWidth,
    forwardReach,
    estimatedFields,
    hasOutlierWarning: warnings.length > 0,
    outlierNotes: warnings,
  };
}
