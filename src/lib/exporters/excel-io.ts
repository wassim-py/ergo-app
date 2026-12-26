import * as XLSX from 'xlsx';
import {
  ALL_SPECIAL_NEEDS,
  type CaptureMethod,
  type Sex,
  type SpecialNeedsProfile,
  type StudentRecordInput,
} from '../anthropometry/validation';

const TEMPLATE_HEADERS = [
  'studentCode',
  'age',
  'sex',
  'stature_cm',
  'weight_kg',
  'sittingHeight_cm',
  'poplitealHeight_cm',
  'buttockPoplitealLen_cm',
  'sittingElbowHeight_cm',
  'hipBreadthSit_cm',
  'thighThickness_cm',
  'kneeHeightSit_cm',
  'sittingShoulderHeight_cm',
  'buttockKneeLength_cm',
  'shoulderBreadth_cm',
  'elbowToElbowBreadth_cm',
  'forearmLength_cm',
  'upperArmLength_cm',
  'specialNeeds',
  'wheelchairSeatHeight_cm',
  'wheelchairArmrestHeight_cm',
  'wheelchairWidth_cm',
  'forwardReach_cm',
];

export function buildExcelTemplateBuffer(): Buffer {
  const sampleRows = [
    TEMPLATE_HEADERS,
    ['STD-001', 9.5, 'F', 134.5, 29.5, 70.2, 34.0, 36.5, 19.2, 26.8, 11.4, 41.8, 45.2, 44.5, 31.2, 35.0, 34.0, 25.0, 'NONE', null, null, null, null],
    ['STD-002', 10.2, 'M', 141.0, 34.0, 73.1, 36.2, 38.4, 20.1, 28.0, 12.1, 44.2, 47.6, 46.8, 33.4, 37.2, 35.8, 26.2, 'WHEELCHAIR', 48, 68, 65, 42],
  ];
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(sampleRows);
  XLSX.utils.book_append_sheet(wb, ws, 'Anthropometry_Template');
  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
}

const COLUMN_ALIASES: Record<string, string[]> = {
  studentCode: ['studentcode', 'code', 'id', 'student_id', 'رمز التلميذ', 'الرمز'],
  age: ['age', 'age_yrs', 'العمر', 'السن'],
  sex: ['sex', 'gender', 'الجنس'],
  stature: ['stature', 'stature_cm', 'height', 'height_cm', 'الطول الكلي', 'القامة', 'الطول'],
  weightKg: ['weight', 'weight_kg', 'weightkg', 'الوزن', 'وزن التلميذ'],
  sittingHeight: ['sittingheight', 'sittingheight_cm', 'طول الجلوس'],
  poplitealHeight: ['poplitealheight', 'poplitealheight_cm', 'popliteal', 'ارتفاع المأبض', 'المأبض'],
  buttockPoplitealLen: ['buttockpopliteallen', 'buttockpopliteallen_cm', 'bpl', 'طول الأرداف-المأبض', 'الأرداف المأبض'],
  sittingElbowHeight: ['sittingelbowheight', 'sittingelbowheight_cm', 'elbow', 'ارتفاع المرفق'],
  hipBreadthSit: ['hipbreadthsit', 'hipbreadthsit_cm', 'hip', 'عرض الورك'],
  thighThickness: ['thighthickness', 'thighthickness_cm', 'سمك الفخذ'],
  kneeHeightSit: ['kneeheightsit', 'kneeheightsit_cm', 'knee', 'ارتفاع الركبة'],
  sittingShoulderHeight: ['sittingshoulderheight', 'sittingshoulderheight_cm', 'ارتفاع الكتف'],
  buttockKneeLength: ['buttockkneelength', 'buttockkneelength_cm', 'bkl', 'طول الأرداف-الركبة'],
  shoulderBreadth: ['shoulderbreadth', 'shoulderbreadth_cm', 'عرض الكتفين'],
  elbowToElbowBreadth: ['elbowtoelbowbreadth', 'elbowtoelbowbreadth_cm', 'عرض المرفقين'],
  forearmLength: ['forearmlength', 'forearmlength_cm', 'طول الساعد'],
  upperArmLength: ['upperarmlength', 'upperarmlength_cm', 'طول الذراع'],
  specialNeedsProfile: ['specialneeds', 'specialneedsprofile', 'الاحتياجات', 'الاحتياجات الخاصة'],
  wheelchairSeatHeight: ['wheelchairseatheight', 'wheelchairseatheight_cm', 'ارتفاع الجلوس على الكرسي المتحرك'],
  wheelchairArmrestHeight: ['wheelchairarmrestheight', 'wheelchairarmrestheight_cm', 'ارتفاع مسند الذراع للكرسي'],
  wheelchairWidth: ['wheelchairwidth', 'wheelchairwidth_cm', 'عرض الكرسي المتحرك'],
  forwardReach: ['forwardreach', 'forwardreach_cm', 'مدى الوصول الأمامي'],
};

function findVal(row: Record<string, unknown>, field: string): unknown {
  const aliases = COLUMN_ALIASES[field] ?? [field.toLowerCase()];
  for (const [k, v] of Object.entries(row)) {
    const clean = k.toLowerCase().replace(/[\s_()-]/g, '');
    if (aliases.some((a) => a.toLowerCase().replace(/[\s_()-]/g, '') === clean)) {
      return v;
    }
  }
  return undefined;
}

export function parseSpreadsheetBuffer(buffer: ArrayBuffer): StudentRecordInput[] {
  const wb = XLSX.read(buffer, { type: 'array' });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: null });

  return rows
    .map((row, idx): StudentRecordInput | null => {
      const stature = Number(findVal(row, 'stature'));
      const poplitealHeight = Number(findVal(row, 'poplitealHeight'));
      if (
        !Number.isFinite(stature) ||
        !Number.isFinite(poplitealHeight) ||
        stature <= 0 ||
        poplitealHeight <= 0
      ) {
        return null;
      }

      const age = Number(findVal(row, 'age')) || 10;
      const rawSex = String(findVal(row, 'sex') ?? 'M').trim().toUpperCase();
      const sex: Sex = rawSex.startsWith('F') || rawSex.includes('أنثى') ? 'F' : 'M';

      const numOr = (field: string, fallback: number) => {
        const val = Number(findVal(row, field));
        return Number.isFinite(val) && val > 0 ? val : fallback;
      };
      const optNum = (field: string): number | null => {
        const raw = findVal(row, field);
        if (raw === null || raw === undefined || raw === '') return null;
        const val = Number(raw);
        return Number.isFinite(val) && val > 0 ? val : null;
      };

      const rawNeed = String(findVal(row, 'specialNeedsProfile') ?? 'NONE').trim().toUpperCase();
      const specialNeedsProfile = (ALL_SPECIAL_NEEDS.includes(rawNeed as SpecialNeedsProfile)
        ? rawNeed
        : 'NONE') as SpecialNeedsProfile;

      return {
        studentCode: String(findVal(row, 'studentCode') ?? `XLS-${String(idx + 1).padStart(3, '0')}`),
        age,
        sex,
        specialNeedsProfile,
        captureMethod: 'EXCEL' as CaptureMethod,
        stature,
        sittingHeight: numOr('sittingHeight', Number((stature * 0.525).toFixed(1))),
        poplitealHeight,
        buttockPoplitealLen: numOr('buttockPoplitealLen', Number((stature * 0.275).toFixed(1))),
        sittingElbowHeight: numOr('sittingElbowHeight', Number((stature * 0.145).toFixed(1))),
        hipBreadthSit: numOr('hipBreadthSit', Number((stature * 0.205).toFixed(1))),
        thighThickness: numOr('thighThickness', Number((stature * 0.088).toFixed(1))),
        kneeHeightSit: numOr('kneeHeightSit', Number((poplitealHeight + 8.0).toFixed(1))),
        weightKg: optNum('weightKg'),
        sittingShoulderHeight: optNum('sittingShoulderHeight'),
        buttockKneeLength: optNum('buttockKneeLength'),
        shoulderBreadth: optNum('shoulderBreadth'),
        elbowToElbowBreadth: optNum('elbowToElbowBreadth'),
        forearmLength: optNum('forearmLength'),
        upperArmLength: optNum('upperArmLength'),
        wheelchairSeatHeight: optNum('wheelchairSeatHeight'),
        wheelchairArmrestHeight: optNum('wheelchairArmrestHeight'),
        wheelchairWidth: optNum('wheelchairWidth'),
        forwardReach: optNum('forwardReach'),
      };
    })
    .filter((r): r is StudentRecordInput => r !== null);
}
