import { PrismaClient } from '@prisma/client';
import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import {
  estimateExpectedWeightKg,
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
  computeEn1729Distribution,
  computeSmlTierAllocation,
  evaluateCohortMismatch,
} from '../src/lib/ergonomics/accommodation';
import { computeStructuralMaterialSpec } from '../src/lib/ergonomics/materials';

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
  const stageParams: Record<
    Stage,
    { baseAge: number; ageSpread: number; baseStature: number; spread: number; minS: number; maxS: number }
  > = {
    KINDERGARTEN: { baseAge: 4.5, ageSpread: 1.4, baseStature: 105, spread: 10, minS: 88, maxS: 120 },
    PRIMARY: { baseAge: 8.8, ageSpread: 2.2, baseStature: 132, spread: 14, minS: 108, maxS: 156 },
    MIDDLE: { baseAge: 12.8, ageSpread: 2.0, baseStature: 154, spread: 16, minS: 132, maxS: 178 },
    SECONDARY: { baseAge: 16.5, ageSpread: 1.8, baseStature: 169, spread: 15, minS: 148, maxS: 194 },
    UNIVERSITY: { baseAge: 20.2, ageSpread: 2.6, baseStature: 174, spread: 16, minS: 154, maxS: 200 },
  };
  const sp = stageParams[stage];

  return Array.from({ length: count }, (_, idx) => {
    const sex = idx % 2 === 0 ? 'F' : 'M';
    const sexBias =
      sex === 'M'
        ? stage === 'SECONDARY' || stage === 'UNIVERSITY'
          ? 6.0
          : stage === 'KINDERGARTEN'
          ? 0.8
          : 1.5
        : 0;
    const u1 = Math.max(0.0001, rand());
    const u2 = rand();
    // Box-Muller normal approximation
    const z = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
    const stature = Number(
      Math.max(sp.minS, Math.min(sp.maxS, sp.baseStature + sexBias + z * (sp.spread / 2.2))).toFixed(1)
    );
    const age = Number(
      Math.max(3.2, sp.baseAge + (rand() - 0.5) * sp.ageSpread).toFixed(1)
    );
    const popliteal = Number((stature * (0.258 + (rand() - 0.5) * 0.016)).toFixed(1));
    const sittingH = Number((stature * (0.524 + (rand() - 0.5) * 0.014)).toFixed(1));
    const bpl = Number((stature * (0.272 + (rand() - 0.5) * 0.015)).toFixed(1));
    const elbowH = Number((stature * (0.146 + (rand() - 0.5) * 0.016)).toFixed(1));
    const hipB = Number(
      (stature * (0.205 + (sex === 'F' ? 0.01 : 0) + (rand() - 0.5) * 0.018)).toFixed(1)
    );
    const thighT = Number((stature * (0.088 + (rand() - 0.5) * 0.012)).toFixed(1));
    const kneeH = Number((popliteal + (stage === 'KINDERGARTEN' ? 6.2 : 8.1) + (rand() - 0.5) * 1.1).toFixed(1));

    // Realistic weight with slight natural variance per student
    const baseW = estimateExpectedWeightKg(stature, stage);
    const weightKg = Number(Math.max(12, baseW * (0.9 + rand() * 0.24)).toFixed(1));

    // Realistic UNESCO/UNICEF inclusive student profiles across every classroom
    let specialNeedsProfile: SpecialNeedsProfile = 'NONE';
    if (idx === 1) specialNeedsProfile = 'WHEELCHAIR';
    else if (idx === 3) specialNeedsProfile = 'LOW_VISION';
    else if (idx === 6) specialNeedsProfile = 'MOTOR_SUPPORT';
    else if (idx === count - 1) specialNeedsProfile = 'ADHD';
    else if (idx === count - 4 && stage !== 'KINDERGARTEN') specialNeedsProfile = 'LUMBAR';

    const isWc = specialNeedsProfile === 'WHEELCHAIR';
    const wcScale =
      stage === 'KINDERGARTEN' ? 0.78 : stage === 'PRIMARY' ? 0.92 : stage === 'MIDDLE' ? 0.98 : 1.04;

    const norm = validateAndNormalizeStudent(
      {
        studentCode: `${prefix}-${String(idx + 1).padStart(3, '0')}`,
        age,
        sex,
        specialNeedsProfile,
        captureMethod: idx % 5 === 0 ? 'EXCEL' : 'MANUAL',
        stature,
        weightKg,
        sittingHeight: sittingH,
        poplitealHeight: popliteal,
        buttockPoplitealLen: bpl,
        sittingElbowHeight: elbowH,
        hipBreadthSit: hipB,
        thighThickness: thighT,
        kneeHeightSit: kneeH,
        wheelchairSeatHeight: isWc ? Number((46 * wcScale).toFixed(1)) : null,
        wheelchairArmrestHeight: isWc ? Number((66 * wcScale).toFixed(1)) : null,
        wheelchairWidth: isWc ? Number((63 * wcScale).toFixed(1)) : null,
        forwardReach: isWc ? Number((42 * wcScale).toFixed(1)) : null,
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
      wheelchairSeatHeight: norm.wheelchairSeatHeight,
      wheelchairArmrestHeight: norm.wheelchairArmrestHeight,
      wheelchairWidth: norm.wheelchairWidth,
      forwardReach: norm.forwardReach,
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
      name: 'ISO 5970 & EN 1729-1/2 Inclusive Standard Profile',
      standardRef: 'ISO 5970 / EN 1729-1/2 / UNESCO-UNICEF / ADA',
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
      name: 'Tlemcen Kindergarten — Early Years Pilot',
      nameAr: 'روضة البراعم النموذجية — تلمسان (تحضيري)',
      wilayaCode: '13',
      wilayaName: 'Tlemcen',
      schoolName: 'Jardin d\'Enfants El Baraem Tlemcen',
      stage: 'KINDERGARTEN',
      classroomLabel: 'KG-A',
      sittingMinutes: 30,
      prefix: 'TLM',
      count: 20,
      seed: 1300,
    },
    {
      name: 'Jijel Primary — 4AP Inclusive Classroom A',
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
    {
      name: 'Béjaïa University — Ergonomics Studio L1',
      nameAr: 'جامعة عبد الرحمان ميرة — بجاية (مدرج السنة الأولى)',
      wilayaCode: '06',
      wilayaName: 'Béjaïa',
      schoolName: 'Université Abderrahmane Mira Béjaïa',
      stage: 'UNIVERSITY',
      classroomLabel: 'L1-ERG',
      sittingMinutes: 60,
      prefix: 'BJA',
      count: 24,
      seed: 6007,
    },
  ];

  let totalStudents = 0;

  for (let cIdx = 0; cIdx < cohortConfigs.length; cIdx++) {
    const cfg = cohortConfigs[cIdx];
    const generated = buildCohortStudents(cfg.prefix, cfg.count, cfg.stage, cfg.seed);
    totalStudents += generated.length;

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
    const en1729Dist = computeEn1729Distribution(normalizedList, 'SET', DEFAULT_ERGONOMIC_RULES);
    const materialSpec = computeStructuralMaterialSpec(normalizedList, cfg.stage, 'NONE', dims);
    const seatingMap = buildClassroomSeatingMap(normalizedList, cfg.prefix);

    const design = await prisma.furnitureDesign.create({
      data: {
        cohortId: cohort.id,
        ruleProfileId: defaultRuleProfile.id,
        title: `${cfg.wilayaName} ${cfg.classroomLabel} — S/M/L & EN 1729 Spec`,
        furnitureType: 'SET',
        sizingMode: 'SML_3TIER',
        inclusiveVariant: 'NONE',
        dimensionsJson: JSON.stringify({
          primary: dims,
          tiers: sml.tiers,
          materialSpec,
          en1729Distribution: en1729Dist,
        }),
        accommodationRate: sml.combinedAccommodationRate,
        mismatchBreakdownJson: JSON.stringify(mismatch),
        seatingMapJson: JSON.stringify(seatingMap),
      },
    });

    // Also seed a dedicated Wheelchair ADA Inclusive Spec for Jijel Primary so Factory showcases cutout CAD immediately
    if (cfg.prefix === 'JIL') {
      const wcDims = computeFurnitureDimensions(
        normalizedList,
        'TABLE',
        DEFAULT_ERGONOMIC_RULES,
        'WHEELCHAIR',
        { hasErgonomicCutout: true, hasTiltableTop: true, deskTiltDeg: 12 }
      );
      const wcMaterial = computeStructuralMaterialSpec(normalizedList, cfg.stage, 'WHEELCHAIR', wcDims);
      const wcDesign = await prisma.furnitureDesign.create({
        data: {
          cohortId: cohort.id,
          ruleProfileId: defaultRuleProfile.id,
          title: `${cfg.wilayaName} ${cfg.classroomLabel} — Wheelchair ADA Adaptive Desk`,
          furnitureType: 'TABLE',
          sizingMode: 'ADJUSTABLE',
          inclusiveVariant: 'WHEELCHAIR',
          dimensionsJson: JSON.stringify({
            primary: wcDims,
            tiers: sml.tiers,
            materialSpec: wcMaterial,
            en1729Distribution: en1729Dist,
          }),
          accommodationRate: 100,
          mismatchBreakdownJson: JSON.stringify(mismatch),
          seatingMapJson: JSON.stringify(seatingMap),
        },
      });
      await prisma.complianceCertificate.create({
        data: {
          certCode: 'QWM-DZ-18-2026-INC1',
          designId: wcDesign.id,
          issuedToFactory: 'Atlas School Wood & Steel Co.',
          standardsJson: JSON.stringify([
            'ISO 5970:1979',
            'EN 1729-1:2015',
            'EN 1729-2:2015 (Structural Load)',
            'UNESCO/UNICEF Inclusive Classroom',
            'ADA Accessibility Standards',
          ]),
          status: 'VALID',
        },
      });
    }

    // Create traceable QR chair assets for first 12 seats of each cohort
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

    // Issue Compliance Certificate for first 4 cohorts
    if (cIdx < 4) {
      await prisma.complianceCertificate.create({
        data: {
          certCode: `QWM-DZ-${cfg.wilayaCode}-2026-0${cIdx + 1}`,
          designId: design.id,
          issuedToFactory: 'Atlas School Wood & Steel Co.',
          standardsJson: JSON.stringify([
            'ISO 5970:1979',
            'EN 1729-1:2015',
            'EN 1729-2:2015 (Structural Load)',
            'NA-DZ-EDU',
            'UNESCO/UNICEF Inclusive Classroom',
          ]),
          status: 'VALID',
        },
      });
    }

    // Seed 90-day comfort survey responses
    const surveySamples = [
      {
        respondentType: 'TEACHER',
        backPainScore: 1,
        footContactOk: true,
        deskHeightFeel: 'COMFORTABLE',
        defectReported: false,
        notes: 'Students maintain upright posture; wheelchair front-row station integrates seamlessly.',
      },
      {
        respondentType: 'STUDENT',
        backPainScore: 2,
        footContactOk: true,
        deskHeightFeel: 'COMFORTABLE',
        defectReported: false,
        notes: 'Easy reach to desktop; no knee collision and comfortable backrest.',
      },
      {
        respondentType: 'TEACHER',
        backPainScore: cIdx === 2 ? 3 : 1,
        footContactOk: cIdx !== 2,
        deskHeightFeel: cIdx === 2 ? 'TOO_HIGH' : 'COMFORTABLE',
        defectReported: false,
        notes:
          cIdx === 2
            ? 'Two taller pupils need Size L swap; EN 1729 labels made sorting fast.'
            : 'Weight-matched lightweight chairs easy for pupils to rearrange safely.',
      },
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

  console.log(
    `Seed completed: 3 roles, ${cohortConfigs.length} cohorts (KG to Univ), ${totalStudents} students (with Wheelchair/Motor/Vision/ADHD), 9 designs, QR assets, certificates & surveys.`
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
