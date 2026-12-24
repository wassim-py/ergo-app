export interface RoiInput {
  classroomsCount: number;
  studentsPerClassroom: number;
  unitCostFixedDzd: number;
  unitCostAdjustableDzd: number;
  annualSpinalCareCostDzd: number;
  horizonYears?: number;
}

export interface RoiResult {
  totalStudents: number;
  fixedTotalProcurementDzd: number;
  adjustableTotalProcurementDzd: number;
  reworkWasteAvoidedDzd: number;
  posturalCasesAvoided: number;
  healthcareSavingsDzd: number;
  netSavings5YrDzd: number;
  wasteReductionPct: number;
  paybackMonths: number;
}

/**
 * Computes 5-year economic & spinal healthcare ROI comparing legacy fixed one-size
 * school furniture against ISO 5970 / S-M-L & Adjustable (±50 mm) procurement.
 */
export function calculateEconomicRoi(input: RoiInput): RoiResult {
  const years = input.horizonYears ?? 5;
  const totalStudents = Math.max(1, input.classroomsCount * input.studentsPerClassroom);

  // Legacy fixed procurement experiences ~35% premature replacement/rework over 5 years
  const fixedInitial = totalStudents * input.unitCostFixedDzd;
  const reworkWasteAvoidedDzd = Math.round(fixedInitial * 0.35);
  const fixedTotalProcurementDzd = fixedInitial + reworkWasteAvoidedDzd;

  const adjustableTotalProcurementDzd = totalStudents * input.unitCostAdjustableDzd;

  // Baseline mismatch spinal morbidity ~14% reduced to ~2.5% with ergonomic S/M/L + adjustable
  const posturalCasesAvoided = Math.round(totalStudents * (0.14 - 0.025));
  const healthcareSavingsDzd = Math.round(
    posturalCasesAvoided * input.annualSpinalCareCostDzd * 0.45 * years
  );

  const netSavings5YrDzd =
    fixedTotalProcurementDzd + healthcareSavingsDzd - adjustableTotalProcurementDzd;

  const extraUpfront = Math.max(1, adjustableTotalProcurementDzd - fixedInitial);
  const annualBenefit = Math.max(1, (reworkWasteAvoidedDzd + healthcareSavingsDzd) / years);
  const paybackMonths = Math.max(1, Math.round((extraUpfront / annualBenefit) * 12));

  return {
    totalStudents,
    fixedTotalProcurementDzd,
    adjustableTotalProcurementDzd,
    reworkWasteAvoidedDzd,
    posturalCasesAvoided,
    healthcareSavingsDzd,
    netSavings5YrDzd,
    wasteReductionPct: 35,
    paybackMonths,
  };
}
