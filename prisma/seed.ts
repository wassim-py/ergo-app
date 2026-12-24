import { PrismaClient } from '@prisma/client';
import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import {
  validateAndNormalizeStudent,
  type SpecialNeedsProfile,
  type Stage,
} from '../src/lib/anthropometry/validation';
import {
  computeFurnitureDimensions,
  DEFAULT_ERGONOMIC_RULES,
} from '../src/lib/ergonomics/equations';
import {
  buildClassroomSeatingMap,
  computeSmlTierAllocation,
  evaluateCohortMismatch,
} from '../src/lib/ergonomics/accommodation';

function loadEnvIfNeeded() {
  if (process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL) return;
  for (const filename of ['.env.local', '.env']) {
    const filePath = path.resolve(process.cwd(), filename);
    if (!fs.existsSync(filePath)) continue;
    const content = fs.readFileSync(filePath, 'utf8');
    for (const line of content.split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (!match) continue;
      const [, key, rawVal] = match;
      if (!process.env[key]) {
        process.env[key] = rawVal.replace(/^["']|["']$/g, '');
      }
    }
  }
}

loadEnvIfNeeded();

const prisma = new PrismaClient({
  datasourceUrl: process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL,
});

function seededRand(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function buildCohortStudents(
  prefix: string,
  count: number,
  stage: Stage,
  seedNum: number
) {
  const rand = seededRand(seedNum);
  const baseAge = stage === 'PRIMARY' ? 8.8 : stage === 'MIDDLE' ? 12.8 : 16.5;
  const baseStature = stage === 'PRIMARY' ? 132 : stage === 'MIDDLE' ? 154 : 169;
  const spread = stage === 'PRIMARY' ? 14 : stage === 'MIDDLE' ? 16 : 15;

  const specialPool: SpecialNeedsProfile[] = [
    'NONE',
    'NONE',
    'NONE',
    'NONE',
    'NONE',
    'NONE',
    'NONE',
    'NONE',
    'NONE',
    'NONE',
    'NONE',
    'ADHD',
    'LUMBAR',
    'LOW_VISION',
    'WHEELCHAIR',
  ];

  return Array.from({ length: count }, (_, idx) => {
    const sex = idx % 2 === 0 ? 'F' : 'M';
    const sexBias = sex === 'M' ? (stage === 'SECONDARY' ? 5.5 : 1.5) : 0;
    const u1 = Math.max(0.0001, rand());
    const u2 = rand();
    // Box-Muller normal approximation
    const z = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
    const stature = Number(
      Math.max(108, Math.min(194, baseStature + sexBias + z * (spread / 2.2))).toFixed(1)
    );
    const age = Number((baseAge + (rand() - 0.5) * 2.2).toFixed(1));
    const popliteal = Number((stature * (0.258 + (rand() - 0.5) * 0.016)).toFixed(1));
    const sittingH = Number((stature * (0.524 + (rand() - 0.5) * 0.014)).toFixed(1));
    const bpl = Number((stature * (0.272 + (rand() - 0.5) * 0.015)).toFixed(1));
    const elbowH = Number((stature * (0.146 + (rand() - 0.5) * 0.016)).toFixed(1));
    const hipB = Number((stature * (0.205 + (sex === 'F' ? 0.01 : 0) + (rand() - 0.5) * 0.018)).toFixed(1));
    const thighT = Number((stature * (0.088 + (rand() - 0.5) * 0.012)).toFixed(1));
    const kneeH = Number((popliteal + 8.1 + (rand() - 0.5) * 1.1).toFixed(1));

    const specialNeedsProfile =
      idx === count - 1 ? 'ADHD' : idx === 3 ? 'LOW_VISION' : specialPool[idx % specialPool.length] === 'NONE' ? 'NONE' : 'NONE';

    const norm = validateAndNormalizeStudent(
      {
        studentCode: `${prefix}-${String(idx + 1).padStart(3, '0')}`,
        age,
        sex,
        specialNeedsProfile,
        captureMethod: idx % 5 === 0 ? 'EXCEL' : 'MANUAL',
        stature,
        sittingHeight: sittingH,
        poplitealHeight: popliteal,
        buttockPoplitealLen: bpl,
        sittingElbowHeight: elbowH,
        hipBreadthSit: hipB,
        thighThickness: thighT,
        kneeHeightSit: kneeH,
      },
      stage
    );

    return {
      studentCode: norm.studentCode,
      age: norm.age,
      sex: norm.sex,
      specialNeedsProfile: norm.specialNeedsProfile,
      captureMethod: norm.captureMethod,
      stature: norm.stature,
      sittingHeight: norm.sittingHeight,
      poplitealHeight: norm.poplitealHeight,
      buttockPoplitealLen: norm.buttockPoplitealLen,
      sittingElbowHeight: norm.sittingElbowHeight,
      hipBreadthSit: norm.hipBreadthSit,
      thighThickness: norm.thighThickness,
      kneeHeightSit: norm.kneeHeightSit,
      weightKg: norm.weightKg,
      trunkLength: norm.trunkLength,
      thighLength: norm.thighLength,
      lowerLegLength: norm.lowerLegLength,
      upperArmLength: norm.upperArmLength,
      forearmLength: norm.forearmLength,
      shoulderBreadth: norm.shoulderBreadth,
      elbowToElbowBreadth: norm.elbowToElbowBreadth,
      sittingShoulderHeight: norm.sittingShoulderHeight,
      buttockKneeLength: norm.buttockKneeLength,
      hasOutlierWarning: norm.hasOutlierWarning,
      outlierNotes: norm.outlierNotes.join('; '),
      normalized: norm,
    };
  });
}

async function main() {
  await prisma.comfortSurveyResponse.deleteMany();
  await prisma.chairAsset.deleteMany();
  await prisma.complianceCertificate.deleteMany();
  await prisma.furnitureDesign.deleteMany();
  await prisma.studentMeasurement.deleteMany();
  await prisma.cohort.deleteMany();
  await prisma.ergonomicRuleProfile.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash('qawam2026', 10);

  const engineer = await prisma.user.create({
    data: {
      email: 'engineer@qawam.io',
      passwordHash,
      name: 'Dr. Amel Bensalem',
      nameAr: 'د. آمال بن سالم',
      role: 'ENGINEER',
      wilayaCode: '18',
      organization: 'Qawam Ergonomics & Anthropometry Lab',
    },
  });

  await prisma.user.create({
    data: {
      email: 'directorate@qawam.io',
      passwordHash,
      name: 'Karim Bouzid',
      nameAr: 'كريم بوزيد',
      role: 'DIRECTORATE',
      wilayaCode: '19',
      organization: 'Directorate of Education — Wilaya Planning',
    },
  });

  await prisma.user.create({
    data: {
      email: 'factory@qawam.io',
      passwordHash,
      name: 'Atlas School Wood & Steel Co.',
      nameAr: 'شركة أطلس لصناعة الأثاث المدرسي',
      role: 'FACTORY',
      wilayaCode: '16',
      organization: 'Atlas Manufacturing Plant (Rouiba)',
    },
  });

  const defaultRuleProfile = await prisma.ergonomicRuleProfile.create({
    data: {
      name: 'ISO 5970 & EN 1729 Standard Profile',
      standardRef: 'ISO 5970 / EN 1729-1 / NA',
      rulesJson: JSON.stringify(DEFAULT_ERGONOMIC_RULES),
      isDefault: true,
    },
  });

  const cohortConfigs: {
    name: string;
    nameAr: string;
    wilayaCode: string;
    wilayaName: string;
    schoolName: string;
    stage: Stage;
    classroomLabel: string;
    sittingMinutes: number;
    prefix: string;
    count: number;
    seed: number;
  }[] = [
    {
      name: 'Jijel Primary — 4AP Classroom A',
      nameAr: 'ابتدائية الشهيد بن بلعيد — جيجل (4 ابتدائي أ)',
      wilayaCode: '18',
      wilayaName: 'Jijel',
      schoolName: 'Ecole Primaire Chahid Benbelaid',
      stage: 'PRIMARY',
      classroomLabel: '4AP-A',
      sittingMinutes: 45,
      prefix: 'JIL',
      count: 30,
      seed: 1801,
    },
    {
      name: 'Sétif Middle — 2AM Pilot Class',
      nameAr: 'متوسطة الإخوة بوعلام — سطيف (2 متوسط)',
      wilayaCode: '19',
      wilayaName: 'Sétif',
      schoolName: 'CEM Frères Boualam Sétif',
      stage: 'MIDDLE',
      classroomLabel: '2AM-B',
      sittingMinutes: 55,
      prefix: 'STF',
      count: 32,
      seed: 1902,
    },
    {
      name: 'Algiers Secondary — 2AS STEM Lab',
      nameAr: 'ثانوية حسيبة بن بوعلي — الجزائر (2 ثانوي)',
      wilayaCode: '16',
      wilayaName: 'Algiers',
      schoolName: 'Lycée Hassiba Ben Bouali',
      stage: 'SECONDARY',
      classroomLabel: '2AS-STEM',
      sittingMinutes: 50,
      prefix: 'ALG',
      count: 28,
      seed: 1603,
    },
    {
      name: 'Oran Primary — 5AP Ergonomic Trial',
      nameAr: 'ابتدائية الأمير عبد القادر — وهران (5 ابتدائي)',
      wilayaCode: '31',
      wilayaName: 'Oran',
      schoolName: 'Ecole Emir Abdelkader Oran',
      stage: 'PRIMARY',
      classroomLabel: '5AP-C',
      sittingMinutes: 40,
      prefix: 'ORN',
      count: 28,
      seed: 3104,
    },
    {
      name: 'Constantine Middle — 3AM Class',
      nameAr: 'متوسطة ابن باديس — قسنطينة (3 متوسط)',
      wilayaCode: '25',
      wilayaName: 'Constantine',
      schoolName: 'CEM Ibn Badis Constantine',
      stage: 'MIDDLE',
      classroomLabel: '3AM-A',
      sittingMinutes: 45,
      prefix: 'CST',
      count: 30,
      seed: 2505,
    },
    {
      name: 'Ouargla Secondary — 1AS Class',
      nameAr: 'ثانوية مالك بن نبي — ورقلة (1 ثانوي)',
      wilayaCode: '30',
      wilayaName: 'Ouargla',
      schoolName: 'Lycée Malek Bennabi Ouargla',
      stage: 'SECONDARY',
      classroomLabel: '1AS-D',
      sittingMinutes: 55,
      prefix: 'WRG',
      count: 28,
      seed: 3006,
    },
  ];

  for (let cIdx = 0; cIdx < cohortConfigs.length; cIdx++) {
    const cfg = cohortConfigs[cIdx];
    const generated = buildCohortStudents(cfg.prefix, cfg.count, cfg.stage, cfg.seed);

    const cohort = await prisma.cohort.create({
      data: {
        name: cfg.name,
        nameAr: cfg.nameAr,
        wilayaCode: cfg.wilayaCode,
        wilayaName: cfg.wilayaName,
        schoolName: cfg.schoolName,
        stage: cfg.stage,
        classroomLabel: cfg.classroomLabel,
        sittingMinutes: cfg.sittingMinutes,
        createdById: engineer.id,
        students: {
          create: generated.map(({ normalized: _n, ...dbFields }) => dbFields),
        },
      },
    });

    const normalizedList = generated.map((g) => g.normalized);
    const dims = computeFurnitureDimensions(normalizedList, 'SET', DEFAULT_ERGONOMIC_RULES);
    const mismatch = evaluateCohortMismatch(normalizedList, dims);
    const sml = computeSmlTierAllocation(normalizedList, 'SET', DEFAULT_ERGONOMIC_RULES);
    const seatingMap = buildClassroomSeatingMap(normalizedList, cfg.prefix);

    const design = await prisma.furnitureDesign.create({
      data: {
        cohortId: cohort.id,
        ruleProfileId: defaultRuleProfile.id,
        title: `${cfg.wilayaName} ${cfg.classroomLabel} — S/M/L & Set Spec`,
        furnitureType: 'SET',
        sizingMode: 'SML_3TIER',
        inclusiveVariant: 'NONE',
        dimensionsJson: JSON.stringify({ primary: dims, tiers: sml.tiers }),
        accommodationRate: sml.combinedAccommodationRate,
        mismatchBreakdownJson: JSON.stringify(mismatch),
        seatingMapJson: JSON.stringify(seatingMap),
      },
    });

    // Create traceable QR chair assets for first 12 seats of each primary/middle cohort
    const createdAssets = [];
    for (const slot of seatingMap.slice(0, 12)) {
      const asset = await prisma.chairAsset.create({
        data: {
          assetCode: slot.assetCode,
          designId: design.id,
          sizeLabel: slot.tier,
          colorHex: slot.colorHex,
          rowIndex: slot.row,
          colIndex: slot.col,
        },
      });
      createdAssets.push(asset);
    }

    // Issue Compliance Certificate for first 3 cohorts
    if (cIdx < 3) {
      await prisma.complianceCertificate.create({
        data: {
          certCode: `QWM-DZ-${cfg.wilayaCode}-2026-0${cIdx + 1}`,
          designId: design.id,
          issuedToFactory: 'Atlas School Wood & Steel Co.',
          standardsJson: JSON.stringify(['ISO 5970:1979', 'EN 1729-1:2015', 'NA-DZ-EDU']),
          status: 'VALID',
        },
      });
    }

    // Seed 90-day comfort survey responses
    const surveySamples = [
      { respondentType: 'TEACHER', backPainScore: 1, footContactOk: true, deskHeightFeel: 'COMFORTABLE', defectReported: false, notes: 'Students maintain upright posture through 45-min block.' },
      { respondentType: 'STUDENT', backPainScore: 2, footContactOk: true, deskHeightFeel: 'COMFORTABLE', defectReported: false, notes: 'Easy reach to desktop; no knee collision.' },
      { respondentType: 'TEACHER', backPainScore: cIdx === 1 ? 3 : 1, footContactOk: cIdx !== 1, deskHeightFeel: cIdx === 1 ? 'TOO_HIGH' : 'COMFORTABLE', defectReported: false, notes: cIdx === 1 ? 'Two taller pupils need Size L swap.' : 'Size S/M/L QR labels helped fast seating.' },
    ];
    for (let sIdx = 0; sIdx < surveySamples.length; sIdx++) {
      await prisma.comfortSurveyResponse.create({
        data: {
          cohortId: cohort.id,
          chairAssetId: createdAssets[sIdx]?.id ?? null,
          ...surveySamples[sIdx],
        },
      });
    }
  }

  console.log('Seed completed: 3 roles, 6 cohorts, 176 students, 6 designs, QR assets, certificates & surveys.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
