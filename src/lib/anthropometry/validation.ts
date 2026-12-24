export type Sex = 'M' | 'F';
export type Stage = 'PRIMARY' | 'MIDDLE' | 'SECONDARY';
export type SpecialNeedsProfile = 'NONE' | 'WHEELCHAIR' | 'ADHD' | 'LUMBAR' | 'LOW_VISION';
export type CaptureMethod = 'MANUAL' | 'EXCEL' | 'CAMERA';

export interface StudentRecordInput {
  id?: string;
  studentCode: string;
  age: number;
  sex: Sex;
  specialNeedsProfile?: SpecialNeedsProfile;
  captureMethod?: CaptureMethod;
  // Core 8 (cm)
  stature: number;
  sittingHeight: number;
  poplitealHeight: number;
  buttockPoplitealLen: number;
  sittingElbowHeight: number;
  hipBreadthSit: number;
  thighThickness: number;
  kneeHeightSit: number;
  // Extended 10 (cm; kg for weightKg)
  weightKg?: number | null;
  trunkLength?: number | null;
  thighLength?: number | null;
  lowerLegLength?: number | null;
  upperArmLength?: number | null;
  forearmLength?: number | null;
  shoulderBreadth?: number | null;
  elbowToElbowBreadth?: number | null;
  sittingShoulderHeight?: number | null;
  buttockKneeLength?: number | null;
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
  'sittingHeight',
  'poplitealHeight',
  'buttockPoplitealLen',
  'sittingElbowHeight',
  'hipBreadthSit',
  'thighThickness',
  'kneeHeightSit',
];

export const EXTENDED_MEASUREMENT_KEYS: AnthropometricKey[] = [
  'weightKg',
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
};

export function inferStageFromAge(age: number): Stage {
  if (age < 11.2) return 'PRIMARY';
  if (age < 15.2) return 'MIDDLE';
  return 'SECONDARY';
}

/**
 * Validates physiological plausibility and fills missing extended fields using
 * Drillis & Contini (1966) proportional body-segment ratios when optional inputs
 * are omitted in Essential Mode.
 */
export function validateAndNormalizeStudent(
  raw: StudentRecordInput,
  cohortStage?: Stage
): NormalizedStudentRecord {
  const stage = cohortStage ?? inferStageFromAge(raw.age);
  const warnings: string[] = [];
  const estimatedFields: string[] = [];

  const bounds = STAGE_BOUNDS[stage];

  if (!Number.isFinite(raw.age) || raw.age < 5 || raw.age > 22) {
    warnings.push(`Age ${raw.age} yrs outside school range (5–22)`);
  }

  if (!Number.isFinite(raw.stature) || raw.stature < 85 || raw.stature > 220) {
    warnings.push(`Stature ${raw.stature} cm is physiologically implausible`);
  } else if (raw.stature < bounds.stature.min || raw.stature > bounds.stature.max) {
    warnings.push(
      `Stature ${raw.stature} cm sits outside ${stage} expected band (${bounds.stature.min}–${bounds.stature.max} cm)`
    );
  }

  if (raw.poplitealHeight < 20 || raw.poplitealHeight > 60) {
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
  if (raw.buttockPoplitealLen < 22 || raw.buttockPoplitealLen > 62) {
    warnings.push(`Buttock–popliteal length ${raw.buttockPoplitealLen} cm out of range`);
  }
  if (raw.sittingElbowHeight < 10 || raw.sittingElbowHeight > 36) {
    warnings.push(`Sitting elbow height ${raw.sittingElbowHeight} cm out of range`);
  }
  if (raw.hipBreadthSit < 18 || raw.hipBreadthSit > 55) {
    warnings.push(`Sitting hip breadth ${raw.hipBreadthSit} cm out of range`);
  }
  if (raw.thighThickness < 7 || raw.thighThickness > 26) {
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

  // Drillis & Contini proportional estimations
  const weightKg = pickOrEstimate(
    raw.weightKg,
    'weightKg',
    Math.pow(raw.stature / 100, 2) * (stage === 'PRIMARY' ? 16.8 : stage === 'MIDDLE' ? 19.2 : 21.4)
  );
  if (weightKg < bounds.weightKg.min || weightKg > bounds.weightKg.max) {
    warnings.push(
      `Weight ${weightKg} kg outside ${stage} expected band (${bounds.weightKg.min}–${bounds.weightKg.max} kg)`
    );
  }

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
    estimatedFields,
    hasOutlierWarning: warnings.length > 0,
    outlierNotes: warnings,
  };
}
