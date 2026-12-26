import { describe, expect, it } from 'vitest';
import { generateFurnitureDxf } from '../exporters/dxf-generator';
import { computeFurnitureDimensions, type FurnitureType } from '../ergonomics/equations';
import { computeStructuralMaterialSpec } from '../ergonomics/materials';
import { BRAND_CONFIG } from '../../config/brand';

describe('DXF CAD Exporter', () => {
  it('emits valid DXF structure with millimeter units, 5 layers, 3 views, and title block', () => {
    const dim = computeFurnitureDimensions([], 'SET');
    const dxf = generateFurnitureDxf({
      title: 'Primary Set Spec',
      furnitureType: 'SET',
      dimensionsMm: dim,
      standardRef: 'ISO 5970 / EN 1729',
      cohortLabel: 'Jijel 4AP-A',
    });

    expect(dxf).toContain('$ACADVER\n1\nAC1009');
    expect(dxf).toContain('$INSUNITS\n70\n4');
    expect(dxf).toContain('FRAME_STEEL');
    expect(dxf).toContain('TIMBER_PANELS');
    expect(dxf).toContain('DIMENSIONS');
    expect(dxf).toContain('ANNOTATIONS');
    expect(dxf).toContain('TITLE_BLOCK');
    expect(dxf).toContain('VIEW 1: SIDE ELEVATION');
    expect(dxf).toContain('VIEW 2: FRONT ELEVATION');
    expect(dxf).toContain('VIEW 3: TOP PLAN');
    expect(dxf).toContain(BRAND_CONFIG.name.en);
    expect(dxf).toContain('Jijel 4AP-A');
    expect(dxf).toContain(`SH = ${dim.seatHeightMm} mm`);
    expect(dxf).toContain(`DH = ${dim.deskHeightMm} mm`);
    expect(dxf).toContain(`UTC = ${dim.underDeskThighClearMm} mm`);
    expect(dxf).not.toContain('NaN');
    expect(dxf).not.toContain('undefined');

    // Balanced SECTION / ENDSEC markers (HEADER, TABLES, ENTITIES = 3)
    const sectionCount = (dxf.match(/^SECTION$/gm) ?? []).length;
    const endsecCount = (dxf.match(/^ENDSEC$/gm) ?? []).length;
    expect(sectionCount).toBe(3);
    expect(endsecCount).toBe(3);
    expect(dxf.trim().endsWith('EOF')).toBe(true);
  });

  it('omits desk dimension callouts for CHAIR-only exports and chair callouts for TABLE-only exports', () => {
    const chairDim = computeFurnitureDimensions([], 'CHAIR');
    const chairDxf = generateFurnitureDxf({
      title: 'Chair Only',
      furnitureType: 'CHAIR',
      dimensionsMm: chairDim,
      standardRef: 'ISO 5970',
      cohortLabel: 'Oran 1AP',
    });
    expect(chairDxf).toContain(`SH = ${chairDim.seatHeightMm} mm`);
    expect(chairDxf).toContain(`SW = ${chairDim.seatWidthMm} mm`);
    expect(chairDxf).not.toContain(`DH = ${chairDim.deskHeightMm} mm`);
    expect(chairDxf).not.toContain(`DW = ${chairDim.deskWidthMm} mm`);

    const tableDim = computeFurnitureDimensions([], 'TABLE');
    const tableDxf = generateFurnitureDxf({
      title: 'Table Only',
      furnitureType: 'TABLE',
      dimensionsMm: tableDim,
      standardRef: 'EN 1729',
      cohortLabel: 'Algiers 2AS',
    });
    expect(tableDxf).toContain(`DH = ${tableDim.deskHeightMm} mm`);
    expect(tableDxf).toContain(`DW = ${tableDim.deskWidthMm} mm`);
    expect(tableDxf).not.toContain(`SH = ${tableDim.seatHeightMm} mm`);
    expect(tableDxf).not.toContain(`SW = ${tableDim.seatWidthMm} mm`);
  });

  it('generates valid NaN-free DXF across all 5 supported furniture types', () => {
    const types: FurnitureType[] = ['CHAIR', 'TABLE', 'SET', 'SINGLE_DESK', 'DOUBLE_DESK'];
    for (const type of types) {
      const dim = computeFurnitureDimensions([], type);
      const dxf = generateFurnitureDxf({
        title: `Spec ${type}`,
        furnitureType: type,
        dimensionsMm: dim,
        standardRef: 'ISO 5970 / EN 1729',
        cohortLabel: 'Test Cohort',
      });
      expect(dxf).not.toContain('NaN');
      expect(dxf.trim().endsWith('EOF')).toBe(true);
    }
  });

  it('emits ADA curved ergonomic cutout ARC, open clearance Cw, and EN 1729-2 material spec in DXF', () => {
    const dim = computeFurnitureDimensions([], 'TABLE', undefined, 'WHEELCHAIR', {
      hasErgonomicCutout: true,
      wheelchairWidthCm: 65,
      wheelchairArmrestHeightCm: 68,
    });
    const materialSpec = computeStructuralMaterialSpec([], 'SECONDARY', 'WHEELCHAIR', dim);
    const dxf = generateFurnitureDxf({
      title: 'Algiers Wheelchair Desk',
      furnitureType: 'TABLE',
      dimensionsMm: dim,
      standardRef: 'ISO 5970 / EN 1729-1/2 / UNESCO-UNICEF / ADA',
      cohortLabel: 'Algiers 2AS',
      materialSpec,
    });

    expect(dxf).toContain('INCLUSIVE_ADA');
    expect(dxf).toContain('\nARC\n');
    expect(dxf).toContain('WITH ERGONOMIC BELLY CUTOUT');
    expect(dxf).toContain('CW OPEN ACCESS');
    expect(dxf).toContain(`LOAD: ${materialSpec.designStaticLoadKg}kg`);
    expect(dxf).not.toContain('NaN');
    expect(dxf.trim().endsWith('EOF')).toBe(true);
  });
});
