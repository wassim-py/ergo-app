import { describe, expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import { buildExcelTemplateBuffer, parseSpreadsheetBuffer } from '../exporters/excel-io';

function bufferToArrayBuffer(buf: Buffer): ArrayBuffer {
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
}

function makeWorkbookArrayBuffer(rows: unknown[][]): ArrayBuffer {
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
  return bufferToArrayBuffer(buf);
}

describe('Excel anthropometric template & batch parser', () => {
  it('round-trips buildExcelTemplateBuffer cleanly through parseSpreadsheetBuffer', () => {
    const buf = buildExcelTemplateBuffer();
    expect(Buffer.isBuffer(buf)).toBe(true);
    expect(buf.byteLength).toBeGreaterThan(100);

    const parsed = parseSpreadsheetBuffer(bufferToArrayBuffer(buf));
    expect(parsed).toHaveLength(2);

    expect(parsed[0]).toMatchObject({
      studentCode: 'STD-001',
      age: 9.5,
      sex: 'F',
      stature: 134.5,
      poplitealHeight: 34.0,
      weightKg: 29.5,
      specialNeedsProfile: 'NONE',
      captureMethod: 'EXCEL',
    });
    expect(parsed[1]).toMatchObject({
      studentCode: 'STD-002',
      age: 10.2,
      sex: 'M',
      stature: 141.0,
      poplitealHeight: 36.2,
      weightKg: 34.0,
      specialNeedsProfile: 'WHEELCHAIR',
      wheelchairSeatHeight: 48,
      wheelchairArmrestHeight: 68,
      wheelchairWidth: 65,
      forwardReach: 42,
    });
  });

  it('recognizes Arabic column headers, mixed punctuation, and Arabic female gender values', () => {
    const ab = makeWorkbookArrayBuffer([
      ['رمز التلميذ', 'العمر', 'الجنس', 'القامة', 'المأبض', 'طول الجلوس', 'الوزن', 'الاحتياجات'],
      ['AR-101', 12, 'أنثى', 148, 38, 77, 41, 'LUMBAR'],
      ['AR-102', 13, 'ذكر', 155, 40, 81, 46, 'WHEELCHAIR'],
    ]);

    const parsed = parseSpreadsheetBuffer(ab);
    expect(parsed).toHaveLength(2);
    expect(parsed[0]).toMatchObject({
      studentCode: 'AR-101',
      age: 12,
      sex: 'F',
      stature: 148,
      poplitealHeight: 38,
      sittingHeight: 77,
      weightKg: 41,
      specialNeedsProfile: 'LUMBAR',
    });
    expect(parsed[1]).toMatchObject({
      studentCode: 'AR-102',
      sex: 'M',
      specialNeedsProfile: 'WHEELCHAIR',
    });
  });

  it('applies proportional fallbacks for omitted core fields, sanitizes invalid profiles, and skips blank/invalid rows', () => {
    const ab = makeWorkbookArrayBuffer([
      ['Height (cm)', 'Popliteal', 'Special_Needs'],
      [140, 36, 'ADHD'],
      ['not-a-number', 36, 'NONE'], // skipped
      [150, null, 'NONE'], // skipped (blank popliteal)
      [null, null, null], // skipped (blank trailing row)
      [145, 37, 'UNKNOWN_PROFILE'],
    ]);

    const parsed = parseSpreadsheetBuffer(ab);
    expect(parsed).toHaveLength(2);

    expect(parsed[0].studentCode).toBe('XLS-001');
    expect(parsed[0].age).toBe(10);
    expect(parsed[0].sex).toBe('M');
    expect(parsed[0].specialNeedsProfile).toBe('ADHD');
    expect(parsed[0].sittingHeight).toBe(Number((140 * 0.525).toFixed(1)));
    expect(parsed[0].kneeHeightSit).toBe(44);
    expect(parsed[0].weightKg).toBeNull();

    expect(parsed[1].stature).toBe(145);
    expect(parsed[1].specialNeedsProfile).toBe('NONE');
  });

  it('skips rows with non-numeric stature or popliteal height', () => {
    const ab = makeWorkbookArrayBuffer([
      ['stature', 'poplitealHeight'],
      ['bad', 35],
      [140, 'bad'],
      [138, 35.5],
    ]);
    const parsed = parseSpreadsheetBuffer(ab);
    expect(parsed).toHaveLength(1);
    expect(parsed[0].stature).toBe(138);
    expect(parsed[0].poplitealHeight).toBe(35.5);
  });
});
