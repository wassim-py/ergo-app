import { describe, expect, it } from 'vitest';
import { calculateEconomicRoi } from '../roi/calculator';

describe('5-Year DZD Economic & Spinal Health ROI Calculator', () => {
  it('computes exact procurement, rework, morbidity, healthcare savings, and payback metrics', () => {
    const roi = calculateEconomicRoi({
      classroomsCount: 100,
      studentsPerClassroom: 30,
      unitCostFixedDzd: 9000,
      unitCostAdjustableDzd: 12000,
      annualSpinalCareCostDzd: 80000,
    });

    expect(roi.totalStudents).toBe(3000);
    // Fixed initial = 27,000,000 DZD; 35% rework = 9,450,000 DZD; total fixed = 36,450,000 DZD
    expect(roi.reworkWasteAvoidedDzd).toBe(9_450_000);
    expect(roi.fixedTotalProcurementDzd).toBe(36_450_000);
    expect(roi.adjustableTotalProcurementDzd).toBe(36_000_000);
    // Postural cases avoided = round(3000 * 0.115) = 345
    expect(roi.posturalCasesAvoided).toBe(345);
    // Healthcare savings = round(345 * 80000 * 0.45 * 5) = 62,100,000 DZD
    expect(roi.healthcareSavingsDzd).toBe(62_100_000);
    expect(roi.netSavings5YrDzd).toBe(36_450_000 + 62_100_000 - 36_000_000);
    expect(roi.wasteReductionPct).toBe(35);
    expect(roi.paybackMonths).toBeGreaterThanOrEqual(1);
    expect(roi.paybackMonths).toBeLessThan(12);
  });

  it('scales healthcare savings linearly with custom horizonYears', () => {
    const base = {
      classroomsCount: 20,
      studentsPerClassroom: 25,
      unitCostFixedDzd: 10000,
      unitCostAdjustableDzd: 14000,
      annualSpinalCareCostDzd: 60000,
    };
    const yr3 = calculateEconomicRoi({ ...base, horizonYears: 3 });
    const yr6 = calculateEconomicRoi({ ...base, horizonYears: 6 });

    expect(yr6.healthcareSavingsDzd).toBe(yr3.healthcareSavingsDzd * 2);
    expect(yr6.netSavings5YrDzd).toBeGreaterThan(yr3.netSavings5YrDzd);
  });

  it('clamps zero/negative student counts to at least 1 and handles extreme upfront cost cleanly', () => {
    const clamped = calculateEconomicRoi({
      classroomsCount: 0,
      studentsPerClassroom: 30,
      unitCostFixedDzd: 5000,
      unitCostAdjustableDzd: 500000,
      annualSpinalCareCostDzd: 0,
    });

    expect(clamped.totalStudents).toBe(1);
    expect(clamped.netSavings5YrDzd).toBeLessThan(0);
    expect(clamped.paybackMonths).toBeGreaterThanOrEqual(1);
    expect(Number.isFinite(clamped.paybackMonths)).toBe(true);
  });
});
