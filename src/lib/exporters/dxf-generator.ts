import type { ComputedDimensionsMm, FurnitureType } from '../ergonomics/equations';
import { BRAND_CONFIG } from '../../config/brand';

export interface DxfExportInput {
  title: string;
  furnitureType: FurnitureType;
  dimensionsMm: ComputedDimensionsMm;
  standardRef: string;
  cohortLabel: string;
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
 * containing orthographic Side Elevation, Front Elevation, Top Plan, and Title Block.
 */
export function generateFurnitureDxf(input: DxfExportInput): string {
  const { dimensionsMm: d, furnitureType } = input;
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
  b.pair(70, 5);
  const layers = [
    { name: 'FRAME_STEEL', color: 5 },    // Blue
    { name: 'TIMBER_PANELS', color: 32 }, // Oak / Timber
    { name: 'DIMENSIONS', color: 3 },     // Green
    { name: 'ANNOTATIONS', color: 7 },    // White/Black
    { name: 'TITLE_BLOCK', color: 2 },    // Yellow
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

  const showChair = furnitureType !== 'TABLE';
  const showDesk = furnitureType !== 'CHAIR';

  // --- 1. SIDE ELEVATION (Origin X=0, Y=0) ---
  b.addText('ANNOTATIONS', 0, -90, 28, 'VIEW 1: SIDE ELEVATION (SCALE 1:1 MM)');

  if (showChair) {
    const legW = 28;
    const seatThick = 20;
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

    // Side dimensions
    b.addDimLine(-65, 0, -65, d.seatHeightMm, `SH = ${d.seatHeightMm} mm`, -160, 0);
    b.addDimLine(0, -45, d.seatDepthMm, -45, `SD = ${d.seatDepthMm} mm`, -45, -28);
  }

  if (showDesk) {
    const deskX = showChair ? d.seatDepthMm + 120 : 0;
    const topThick = 22;
    const apronH = Math.min(d.apronMaxThicknessMm, 70);
    // Desk frame legs
    b.addRect('FRAME_STEEL', deskX + 20, 0, 32, d.deskHeightMm - topThick);
    b.addRect('FRAME_STEEL', deskX + d.deskDepthMm - 52, 0, 32, d.deskHeightMm - topThick);
    // Under-desk apron / shelf
    b.addRect('FRAME_STEEL', deskX + 52, d.deskHeightMm - topThick - apronH, d.deskDepthMm - 104, apronH);
    // Desktop
    b.addRect('TIMBER_PANELS', deskX, d.deskHeightMm - topThick, d.deskDepthMm, topThick);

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
    const topThick = 22;
    b.addRect('FRAME_STEEL', frontX + 35, 0, 32, d.deskHeightMm - topThick);
    b.addRect('FRAME_STEEL', frontX + d.deskWidthMm - 67, 0, 32, d.deskHeightMm - topThick);
    b.addRect('TIMBER_PANELS', frontX, d.deskHeightMm - topThick, d.deskWidthMm, topThick);
    b.addDimLine(frontX, d.deskHeightMm + 50, frontX + d.deskWidthMm, d.deskHeightMm + 50, `DW = ${d.deskWidthMm} mm`, -55, 22);
  }
  if (showChair) {
    const chairFrontX = showDesk ? frontX + (d.deskWidthMm - d.seatWidthMm) / 2 : frontX;
    b.addRect('FRAME_STEEL', chairFrontX + 18, 0, 26, d.seatHeightMm - 20);
    b.addRect('FRAME_STEEL', chairFrontX + d.seatWidthMm - 44, 0, 26, d.seatHeightMm - 20);
    b.addRect('TIMBER_PANELS', chairFrontX, d.seatHeightMm - 20, d.seatWidthMm, 20);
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
  b.addText('ANNOTATIONS', frontX, topY - 75, 28, 'VIEW 3: TOP PLAN (MM)');
  if (showDesk) {
    b.addRect('TIMBER_PANELS', frontX, topY, d.deskWidthMm, d.deskDepthMm);
  }
  if (showChair) {
    const cx = showDesk ? frontX + (d.deskWidthMm - d.seatWidthMm) / 2 : frontX;
    const cy = showDesk ? topY - d.seatDepthMm - 90 : topY;
    b.addRect('TIMBER_PANELS', cx, cy, d.seatWidthMm, d.seatDepthMm);
  }

  // --- 4. TITLE BLOCK ---
  const tbX = 0;
  const tbY = -480;
  b.addRect('TITLE_BLOCK', tbX, tbY, 2700, 290);
  b.addLine('TITLE_BLOCK', tbX + 1700, tbY, tbX + 1700, tbY + 290);
  b.addText('TITLE_BLOCK', tbX + 35, tbY + 220, 32, `${BRAND_CONFIG.name.en} (${BRAND_CONFIG.code}) — ERGONOMIC CAD SPECIFICATION`);
  b.addText('TITLE_BLOCK', tbX + 35, tbY + 150, 24, `DESIGN: ${input.title} | COHORT: ${input.cohortLabel}`);
  b.addText('TITLE_BLOCK', tbX + 35, tbY + 85, 22, `STANDARDS: ${input.standardRef} | UNITS: MILLIMETERS (MM)`);
  b.addText('TITLE_BLOCK', tbX + 1735, tbY + 215, 22, `SH:${d.seatHeightMm}  SD:${d.seatDepthMm}  SW:${d.seatWidthMm}  BH:${d.backrestHeightMm}`);
  b.addText('TITLE_BLOCK', tbX + 1735, tbY + 145, 22, `DH:${d.deskHeightMm}  DW:${d.deskWidthMm}  DD:${d.deskDepthMm}  UTC:${d.underDeskThighClearMm}`);
  b.addText('TITLE_BLOCK', tbX + 1735, tbY + 75, 20, `A_BACK:${d.backrestAngleDeg}deg  A_SEAT:${d.seatAngleDeg}deg  UKD:${d.underDeskKneeDepthMm}`);

  b.pair(0, 'ENDSEC');
  b.pair(0, 'EOF');
  return b.build();
}
