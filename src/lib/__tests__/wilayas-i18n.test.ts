import { describe, expect, it } from 'vitest';
import { getWilayaByCode, WILAYAS } from '../data/wilayas';
import { en } from '@/i18n/dictionaries/en';
import { ar } from '@/i18n/dictionaries/ar';

function collectLeafPaths(obj: Record<string, unknown>, prefix = ''): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      Object.assign(out, collectLeafPaths(v as Record<string, unknown>, path));
    } else {
      out[path] = String(v ?? '');
    }
  }
  return out;
}

describe('58-Wilaya Algeria Registry & Bilingual EN/AR i18n Integrity', () => {
  it('contains all 58 Algerian Wilayas numbered 01 through 58 with valid map coordinates', () => {
    expect(WILAYAS).toHaveLength(58);
    const codes = WILAYAS.map((w) => w.code);
    const expectedCodes = Array.from({ length: 58 }, (_, i) => String(i + 1).padStart(2, '0'));
    expect(codes).toEqual(expectedCodes);

    for (const w of WILAYAS) {
      expect(w.nameEn.trim().length).toBeGreaterThan(0);
      expect(w.nameAr.trim().length).toBeGreaterThan(0);
      expect(w.cx).toBeGreaterThan(0);
      expect(w.cx).toBeLessThan(600);
      expect(w.cy).toBeGreaterThan(0);
      expect(w.cy).toBeLessThan(520);
      expect(w.baselineCompliance).toBeGreaterThanOrEqual(0);
      expect(w.baselineCompliance).toBeLessThanOrEqual(100);
      expect(w.baselineSchoolsCount).toBeGreaterThan(0);
    }
  });

  it('resolves Wilaya lookups with and without leading zero padding', () => {
    expect(getWilayaByCode('6')?.nameEn).toBe('Béjaïa');
    expect(getWilayaByCode('06')?.code).toBe('06');
    expect(getWilayaByCode('18')?.nameEn).toBe('Jijel');
    expect(getWilayaByCode('58')?.nameEn).toBe('El Meniaa');
    expect(getWilayaByCode('99')).toBeUndefined();
  });

  it('keeps 100% key parity and non-empty strings between EN and AR dictionaries', () => {
    const enLeaves = collectLeafPaths(en as unknown as Record<string, unknown>);
    const arLeaves = collectLeafPaths(ar as unknown as Record<string, unknown>);

    const enKeys = Object.keys(enLeaves);
    const arKeys = Object.keys(arLeaves);

    const missingInAr = enKeys.filter((k) => !(k in arLeaves));
    const missingInEn = arKeys.filter((k) => !(k in enLeaves));

    expect(missingInAr).toEqual([]);
    expect(missingInEn).toEqual([]);

    for (const [key, val] of Object.entries(enLeaves)) {
      expect(val.trim().length, `EN key "${key}" should be non-empty`).toBeGreaterThan(0);
    }
    for (const [key, val] of Object.entries(arLeaves)) {
      expect(val.trim().length, `AR key "${key}" should be non-empty`).toBeGreaterThan(0);
    }
  });
});
