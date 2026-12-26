import type { ComputedDimensionsMm, FurnitureType } from '../ergonomics/equations';
import type { StructuralMaterialSpec } from '../ergonomics/materials';
import { BRAND_CONFIG } from '../../config/brand';

export interface DxfExportInput {
  title: string;
  furnitureType: FurnitureType;
  dimensionsMm: ComputedDimensionsMm;
  standardRef: string;
  cohortLabel: string;
  materialSpec?: StructuralMaterialSpec;
}

class DxfBuilder {
  private lines: string[] = [];

  pair(code: number, value: string | number): void {
    this.lines.push(String(code), String(value));
  }

  addLine(layer: string, x1: number, y1: number, x2: number, y2: number): void {
    this.pair(0, 'LINE');
    this.pair(8, layer);
    this.pair(10, x1.toFixed(2));
    this.pair(20, y1.toFixed(2));
    this.pair(30, '0.0');
    this.pair(11, x2.toFixed(2));
    this.pair(21, y2.toFixed(2));
    this.pair(31, '0.0');
  }

  addArc(
    layer: string,
    cx: number,
    cy: number,
    radius: number,
    startAngleDeg: number,
    endAngleDeg: number
  ): void {
    this.pair(0, 'ARC');
    this.pair(8, layer);
    this.pair(10, cx.toFixed(2));
    this.pair(20, cy.toFixed(2));
    this.pair(30, '0.0');
    this.pair(40, radius.toFixed(2));
    this.pair(50, startAngleDeg.toFixed(2));
    this.pair(51, endAngleDeg.toFixed(2));
  }

  addRect(layer: string, x: number, y: number, w: number, h: number): void {
    this.addLine(layer, x, y, x + w, y);
    this.addLine(layer, x + w, y, x + w, y + h);
    this.addLine(layer, x + w, y + h, x, y + h);
    this.addLine(layer, x, y + h, x, y);
  }

  addText(layer: string, x: number, y: number, height: number, text: string): void {
    this.pair(0, 'TEXT');
    this.pair(8, layer);
    this.pair(10, x.toFixed(2));
    this.pair(20, y.toFixed(2));
    this.pair(30, '0.0');
    this.pair(40, height.toFixed(2));
    this.pair(1, text);
  }

  addDimLine(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    label: string,
    textOffsetX = 0,
    textOffsetY = 18
  ): void {
    this.addLine('DIMENSIONS', x1, y1, x2, y2);
    // Witness ticks
    const isVert = Math.abs(x1 - x2) < 0.01;
    if (isVert) {
      this.addLine('DIMENSIONS', x1 - 12, y1, x1 + 12, y1);
      this.addLine('DIMENSIONS', x2 - 12, y2, x2 + 12, y2);
    } else {
      this.addLine('DIMENSIONS', x1, y1 - 12, x1, y1 + 12);
      this.addLine('DIMENSIONS', x2, y2 - 12, x2, y2 + 12);
    }
    const mx = (x1 + x2) / 2 + textOffsetX;
    const my = (y1 + y2) / 2 + textOffsetY;
    this.addText('DIMENSIONS', mx, my, 22, label);
  }

  build(): string {
    return this.lines.join('\n') + '\n';
  }
}

/**
 * Generates a pure ASCII R12/AC1009-compatible AutoCAD DXF drawing in exact millimeters
 * containing orthographic Side Elevation, Front Elevation, Top Plan (with curved wheelchair
 * ergonomic cutout when active), EN 1729-2 Material/Load metadata, and Title Block.
 */
export function generateFurnitureDxf(input: DxfExportInput): string {
  const { dimensionsMm: d, furnitureType, materialSpec } = input;
  const b = new DxfBuilder();

  // HEADER
  b.pair(0, 'SECTION');
  b.pair(2, 'HEADER');
  b.pair(9, '$ACADVER');
  b.pair(1, 'AC1009');
  b.pair(9, '$INSUNITS');
  b.pair(70, 4); // Millimeters
  b.pair(0, 'ENDSEC');

  // TABLES (LAYERS)
  b.pair(0, 'SECTION');
  b.pair(2, 'TABLES');
  b.pair(0, 'TABLE');
  b.pair(2, 'LAYER');
  b.pair(70, 6);
  const layers = [
    { name: 'FRAME_STEEL', color: 5 },     // Blue
    { name: 'TIMBER_PANELS', color: 32 },  // Oak / Timber
    { name: 'DIMENSIONS', color: 3 },      // Green
    { name: 'ANNOTATIONS', color: 7 },     // White/Black
    { name: 'TITLE_BLOCK', color: 2 },     // Yellow
    { name: 'INCLUSIVE_ADA', color: 6 },   // Magenta (ADA / UNESCO inclusive hardware)
  ];
  for (const l of layers) {
    b.pair(0, 'LAYER');
    b.pair(2, l.name);
    b.pair(70, 0);
    b.pair(62, l.color);
    b.pair(6, 'CONTINUOUS');
  }
  b.pair(0, 'ENDTAB');
  b.pair(0, 'ENDSEC');

  // ENTITIES
  b.pair(0, 'SECTION');
  b.pair(2, 'ENTITIES');

  const isWheelchair = d.isWheelchairAccessible;
  const showChair = furnitureType !== 'TABLE' && !isWheelchair;
  const showDesk = furnitureType !== 'CHAIR' || isWheelchair;
  const topThick = materialSpec?.desktopThicknessMm ?? 22;
  const seatThick = materialSpec?.seatThicknessMm ?? 20;

  // --- 1. SIDE ELEVATION (Origin X=0, Y=0) ---
  b.addText(
    'ANNOTATIONS',
    0,
    -90,
    28,
    `VIEW 1: SIDE ELEVATION (SCALE 1:1 MM)${isWheelchair ? ' [ADA WHEELCHAIR ACCESSIBLE]' : ''}`
  );

  if (showChair) {
    const legW = materialSpec?.steelTubeDiaMm ?? 28;
    const backRad = ((d.backrestAngleDeg - 90) * Math.PI) / 180;
    const backTopX = -Math.sin(backRad) * d.backrestHeightMm;
    const backTopY = d.seatHeightMm + Math.cos(backRad) * d.backrestHeightMm;

    // Chair legs (side view)
    b.addRect('FRAME_STEEL', 0, 0, legW, d.seatHeightMm - seatThick);
    b.addRect('FRAME_STEEL', d.seatDepthMm - legW, 0, legW, d.seatHeightMm - seatThick);
    // Seat pan
    b.addRect('TIMBER_PANELS', 0, d.seatHeightMm - seatThick, d.seatDepthMm, seatThick);
    // Backrest support & panel
    b.addLine('FRAME_STEEL', 14, d.seatHeightMm, backTopX + 14, backTopY);
    b.addRect('TIMBER_PANELS', backTopX, backTopY - 160, 22, 160);

    // Inclusive Motor Support / Lumbar hardware in side elevation
    if (d.armrestHeightMm) {
      const ay = d.seatHeightMm + d.armrestHeightMm;
      b.addRect('INCLUSIVE_ADA', 30, ay - 22, Math.round(d.seatDepthMm * 0.72), 22);
      b.addDimLine(-145, d.seatHeightMm, -145, ay, `ARMREST = ${d.armrestHeightMm} mm`, -210, 0);
    }
    if (d.hasAdjustableFootrest) {
      b.addRect('INCLUSIVE_ADA', d.seatDepthMm - 10, Math.round(d.seatHeightMm * 0.28), 130, 18);
    }
    if (d.hasHeadrest) {
      b.addRect('INCLUSIVE_ADA', backTopX - 10, backTopY + 35, 34, 110);
    }

    // Side dimensions
    b.addDimLine(-65, 0, -65, d.seatHeightMm, `SH = ${d.seatHeightMm} mm`, -160, 0);
    b.addDimLine(0, -45, d.seatDepthMm, -45, `SD = ${d.seatDepthMm} mm`, -45, -28);
  }

  if (showDesk) {
    const deskX = showChair ? d.seatDepthMm + 120 : 0;
    const apronH = Math.min(d.apronMaxThicknessMm, 70);

    if (isWheelchair) {
      // Open C-Frame wheelchair desk (rear hydraulic column + base skid, zero knee obstruction)
      b.addRect('FRAME_STEEL', deskX + d.deskDepthMm - 72, 28, 48, d.deskHeightMm - topThick - 28);
      b.addRect('FRAME_STEEL', deskX + 20, 0, d.deskDepthMm - 40, 28);
      b.addRect('FRAME_STEEL', deskX + 24, d.deskHeightMm - topThick - 30, d.deskDepthMm - 48, 30);
    } else {
      // Standard 4-leg desk frame
      b.addRect('FRAME_STEEL', deskX + 20, 0, 32, d.deskHeightMm - topThick);
      b.addRect('FRAME_STEEL', deskX + d.deskDepthMm - 52, 0, 32, d.deskHeightMm - topThick);
      b.addRect('FRAME_STEEL', deskX + 52, d.deskHeightMm - topThick - apronH, d.deskDepthMm - 104, apronH);
    }

    // Desktop
    b.addRect('TIMBER_PANELS', deskX, d.deskHeightMm - topThick, d.deskDepthMm, topThick);

    if (d.hasReadingBookStand) {
      b.addLine(
        'INCLUSIVE_ADA',
        deskX + d.deskDepthMm * 0.45,
        d.deskHeightMm,
        deskX + d.deskDepthMm * 0.85,
        d.deskHeightMm + 125
      );
      b.addText(
        'INCLUSIVE_ADA',
        deskX + d.deskDepthMm * 0.4,
        d.deskHeightMm + 140,
        20,
        `READING EASEL ${d.readingStandAngleDeg}deg + 8mm TACTILE LIP`
      );
    }

    b.addDimLine(
      deskX + d.deskDepthMm + 65,
      0,
      deskX + d.deskDepthMm + 65,
      d.deskHeightMm,
      `DH = ${d.deskHeightMm} mm`,
      25,
      0
    );
    b.addDimLine(
      deskX + d.deskDepthMm + 145,
      0,
      deskX + d.deskDepthMm + 145,
      d.underDeskThighClearMm,
      `UTC = ${d.underDeskThighClearMm} mm`,
      25,
      0
    );
    b.addDimLine(deskX, -45, deskX + d.deskDepthMm, -45, `DD = ${d.deskDepthMm} mm`, -45, -28);
  }

  // --- 2. FRONT ELEVATION (Offset X = 1550 mm) ---
  const frontX = 1550;
  b.addText('ANNOTATIONS', frontX, -90, 28, 'VIEW 2: FRONT ELEVATION (MM)');

  if (showDesk) {
    b.addRect('FRAME_STEEL', frontX + 35, 0, 32, d.deskHeightMm - topThick);
    b.addRect('FRAME_STEEL', frontX + d.deskWidthMm - 67, 0, 32, d.deskHeightMm - topThick);
    b.addRect('TIMBER_PANELS', frontX, d.deskHeightMm - topThick, d.deskWidthMm, topThick);
    b.addDimLine(
      frontX,
      d.deskHeightMm + 50,
      frontX + d.deskWidthMm,
      d.deskHeightMm + 50,
      `DW = ${d.deskWidthMm} mm`,
      -55,
      22
    );
    if (d.wheelchairAccessWidthMm) {
      b.addDimLine(
        frontX + 67,
        140,
        frontX + d.deskWidthMm - 67,
        140,
        `CW OPEN ACCESS = ${d.wheelchairAccessWidthMm} mm (>=780 ADA)`,
        -220,
        22
      );
    }
  }
  if (showChair) {
    const chairFrontX = showDesk ? frontX + (d.deskWidthMm - d.seatWidthMm) / 2 : frontX;
    b.addRect('FRAME_STEEL', chairFrontX + 18, 0, 26, d.seatHeightMm - seatThick);
    b.addRect('FRAME_STEEL', chairFrontX + d.seatWidthMm - 44, 0, 26, d.seatHeightMm - seatThick);
    b.addRect('TIMBER_PANELS', chairFrontX, d.seatHeightMm - seatThick, d.seatWidthMm, seatThick);
    b.addRect(
      'TIMBER_PANELS',
      chairFrontX + (d.seatWidthMm - d.backrestWidthMm) / 2,
      d.seatHeightMm + d.backrestHeightMm - 160,
      d.backrestWidthMm,
      160
    );
    b.addDimLine(chairFrontX, -45, chairFrontX + d.seatWidthMm, -45, `SW = ${d.seatWidthMm} mm`, -45, -28);
  }

  // --- 3. TOP PLAN VIEW (Offset X = 1550, Y = 1150) ---
  const topY = 1150;
  b.addText(
    'ANNOTATIONS',
    frontX,
    topY - 75,
    28,
    `VIEW 3: TOP PLAN (MM)${d.ergonomicCutoutWidthMm ? ' — WITH ERGONOMIC BELLY CUTOUT' : ''}`
  );
  if (showDesk) {
    if (isWheelchair && d.ergonomicCutoutWidthMm && d.ergonomicCutoutDepthMm) {
      const cw = Math.min(d.deskWidthMm - 160, d.ergonomicCutoutWidthMm);
      const cd = Math.min(d.deskDepthMm * 0.45, d.ergonomicCutoutDepthMm);
      const cx = frontX + d.deskWidthMm / 2;
      const cutStartX = cx - cw / 2;
      const cutEndX = cx + cw / 2;

      // Perimeter edges with student-facing front cutout at Y = topY
      b.addLine('TIMBER_PANELS', frontX, topY, cutStartX, topY);
      b.addLine('TIMBER_PANELS', cutEndX, topY, frontX + d.deskWidthMm, topY);
      b.addLine('TIMBER_PANELS', frontX + d.deskWidthMm, topY, frontX + d.deskWidthMm, topY + d.deskDepthMm);
      b.addLine('TIMBER_PANELS', frontX + d.deskWidthMm, topY + d.deskDepthMm, frontX, topY + d.deskDepthMm);
      b.addLine('TIMBER_PANELS', frontX, topY + d.deskDepthMm, frontX, topY);

      // Curved ergonomic cutout (approximated with smooth DXF polyline segments + true ARC centerline)
      const segs = 16;
      for (let i = 0; i < segs; i++) {
        const t1 = i / segs;
        const t2 = (i + 1) / segs;
        const x1 = cutStartX + cw * t1;
        const x2 = cutStartX + cw * t2;
        const y1 = topY + Math.sin(t1 * Math.PI) * cd;
        const y2 = topY + Math.sin(t2 * Math.PI) * cd;
        b.addLine('INCLUSIVE_ADA', x1, y1, x2, y2);
      }
      // Circular arc reference centered beneath cutout
      const arcRadius = (cw * cw) / (8 * cd) + cd / 2;
      b.addArc('TIMBER_PANELS', cx, topY + cd - arcRadius, arcRadius, 60, 120);

      b.addDimLine(
        cutStartX,
        topY - 35,
        cutEndX,
        topY - 35,
        `CUTOUT = ${d.ergonomicCutoutWidthMm} x ${d.ergonomicCutoutDepthMm} mm`,
        -120,
        -26
      );
    } else {
      b.addRect('TIMBER_PANELS', frontX, topY, d.deskWidthMm, d.deskDepthMm);
    }
  }
  if (showChair) {
    const cx = showDesk ? frontX + (d.deskWidthMm - d.seatWidthMm) / 2 : frontX;
    const cy = showDesk ? topY - d.seatDepthMm - 90 : topY;
    b.addRect('TIMBER_PANELS', cx, cy, d.seatWidthMm, d.seatDepthMm);
  }

  // --- 4. TITLE BLOCK ---
  const tbX = 0;
  const tbY = -560;
  b.addRect('TITLE_BLOCK', tbX, tbY, 2750, 360);
  b.addLine('TITLE_BLOCK', tbX + 1720, tbY, tbX + 1720, tbY + 360);
  b.addText(
    'TITLE_BLOCK',
    tbX + 35,
    tbY + 295,
    30,
    `${BRAND_CONFIG.name.en} (${BRAND_CONFIG.code}) — ERGONOMIC & INCLUSIVE CAD SPECIFICATION`
  );
  b.addText('TITLE_BLOCK', tbX + 35, tbY + 230, 22, `DESIGN: ${input.title} | COHORT: ${input.cohortLabel}`);
  b.addText('TITLE_BLOCK', tbX + 35, tbY + 170, 20, `STANDARDS: ${input.standardRef} | UNITS: MILLIMETERS (MM)`);
  if (materialSpec) {
    b.addText(
      'TITLE_BLOCK',
      tbX + 35,
      tbY + 110,
      20,
      `STAGE: ${materialSpec.stage} | LOAD: ${materialSpec.designStaticLoadKg}kg (P95 ${materialSpec.p95WeightKg}kg) | ${materialSpec.en1729LoadClass}`
    );
    b.addText(
      'TITLE_BLOCK',
      tbX + 35,
      tbY + 50,
      18,
      `MATERIALS: TOP ${materialSpec.desktopThicknessMm}mm | TUBE D${materialSpec.steelTubeDiaMm}x${materialSpec.steelWallMm}mm | EDGE R${materialSpec.edgeRadiusMm}`
    );
  } else {
    b.addText(
      'TITLE_BLOCK',
      tbX + 35,
      tbY + 95,
      20,
      `INCLUSIVE: ${isWheelchair ? 'UNESCO/UNICEF ADA WHEELCHAIR' : d.hasLateralThoracicSupport ? 'MOTOR SUPPORT' : d.isMatteHighContrast ? 'LOW VISION WCAG' : 'STANDARD'}`
    );
  }

  b.addText('TITLE_BLOCK', tbX + 1755, tbY + 290, 22, `SH:${d.seatHeightMm}  SD:${d.seatDepthMm}  SW:${d.seatWidthMm}  BH:${d.backrestHeightMm}`);
  b.addText('TITLE_BLOCK', tbX + 1755, tbY + 225, 22, `DH:${d.deskHeightMm}  DW:${d.deskWidthMm}  DD:${d.deskDepthMm}  UTC:${d.underDeskThighClearMm}`);
  b.addText('TITLE_BLOCK', tbX + 1755, tbY + 160, 20, `A_BACK:${d.backrestAngleDeg}deg  A_SEAT:${d.seatAngleDeg}deg  TILT:${d.deskTiltDeg}deg`);
  b.addText(
    'TITLE_BLOCK',
    tbX + 1755,
    tbY + 95,
    20,
    d.wheelchairAccessWidthMm
      ? `CW:${d.wheelchairAccessWidthMm}mm  CUTOUT:${d.ergonomicCutoutWidthMm ?? 0}x${d.ergonomicCutoutDepthMm ?? 0}mm`
      : `UKD:${d.underDeskKneeDepthMm}mm  APRON:${d.apronMaxThicknessMm}mm`
  );

  b.pair(0, 'ENDSEC');
  b.pair(0, 'EOF');
  return b.build();
}
