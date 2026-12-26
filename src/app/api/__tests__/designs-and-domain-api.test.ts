import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { computeFurnitureDimensions } from '@/lib/ergonomics/equations';

const mockPrisma = vi.hoisted(() => ({
  cohort: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
    findFirst: vi.fn(),
  },
  furnitureDesign: {
    findMany: vi.fn(),
    findUnique: vi.fn(),
    create: vi.fn(),
  },
  chairAsset: {
    upsert: vi.fn(),
    findUnique: vi.fn(),
  },
  ergonomicRuleProfile: {
    findMany: vi.fn(),
    create: vi.fn(),
  },
  complianceCertificate: {
    findMany: vi.fn(),
    create: vi.fn(),
  },
  comfortSurveyResponse: {
    findMany: vi.fn(),
    create: vi.fn(),
  },
}));

vi.mock('@/lib/db', () => ({
  prisma: mockPrisma,
}));

import { GET as getDesigns, POST as createDesign } from '../designs/route';
import { GET as getDesignDxf } from '../designs/[id]/dxf/route';
import { POST as previewDxf } from '../dxf/preview/route';
import { GET as getRules, POST as createRule } from '../rules/route';
import { GET as getCerts, POST as createCert } from '../certificates/route';
import { GET as getSurveys, POST as createSurvey } from '../surveys/route';
import { GET as getWilayaAnalytics } from '../analytics/wilayas/route';

describe('Designs, DXF, Rules, Certificates, Surveys & Wilaya Analytics API routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GET /api/designs filters by cohortId and POST /api/designs computes S/M/L & upserts chair assets', async () => {
    mockPrisma.furnitureDesign.findMany.mockResolvedValueOnce([]);
    const listRes = await getDesigns(new NextRequest('http://localhost:3000/api/designs?cohortId=c1'));
    expect(listRes.status).toBe(200);
    expect(mockPrisma.furnitureDesign.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { cohortId: 'c1' } })
    );

    mockPrisma.cohort.findUnique.mockResolvedValueOnce(null);
    const notFoundRes = await createDesign(
      new NextRequest('http://localhost:3000/api/designs', {
        method: 'POST',
        body: JSON.stringify({ cohortId: 'missing' }),
        headers: { 'Content-Type': 'application/json' },
      })
    );
    expect(notFoundRes.status).toBe(404);

    mockPrisma.cohort.findUnique.mockResolvedValueOnce({
      id: 'c1',
      wilayaCode: '18',
      wilayaName: 'Jijel',
      classroomLabel: '4AP-A',
      stage: 'PRIMARY',
      students: [
        {
          id: 's1',
          studentCode: 'J1',
          age: 9,
          sex: 'F',
          specialNeedsProfile: 'NONE',
          captureMethod: 'MANUAL',
          stature: 132,
          sittingHeight: 69,
          poplitealHeight: 34,
          buttockPoplitealLen: 36,
          sittingElbowHeight: 19,
          hipBreadthSit: 27,
          thighThickness: 11,
          kneeHeightSit: 42,
        },
        {
          id: 's2',
          studentCode: 'J2',
          age: 10,
          sex: 'M',
          specialNeedsProfile: 'WHEELCHAIR',
          captureMethod: 'MANUAL',
          stature: 142,
          sittingHeight: 74,
          poplitealHeight: 37,
          buttockPoplitealLen: 39,
          sittingElbowHeight: 20.5,
          hipBreadthSit: 29,
          thighThickness: 12,
          kneeHeightSit: 45,
        },
      ],
    });
    mockPrisma.furnitureDesign.create.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({
      id: 'des-9988',
      ...data,
    }));
    mockPrisma.chairAsset.upsert.mockResolvedValue({});

    const createRes = await createDesign(
      new NextRequest('http://localhost:3000/api/designs', {
        method: 'POST',
        body: JSON.stringify({
          cohortId: 'c1',
          furnitureType: 'SET',
          sizingMode: 'SML_3TIER',
          inclusiveVariant: 'NONE',
        }),
        headers: { 'Content-Type': 'application/json' },
      })
    );
    const created = await createRes.json();

    expect(createRes.status).toBe(201);
    expect(created.design.id).toBe('des-9988');
    expect(created.design.accommodationRate).toBeGreaterThan(0);
    const parsedDims = JSON.parse(created.design.dimensionsJson);
    expect(parsedDims.materialSpec).toBeDefined();
    expect(parsedDims.materialSpec.stage).toBe('PRIMARY');
    expect(parsedDims.en1729Distribution.totalStudents).toBe(2);
    expect(parsedDims.en1729Distribution.inclusiveStudentsCount).toBe(1);
    expect(mockPrisma.chairAsset.upsert).toHaveBeenCalledTimes(2);
  });

  it('GET /api/designs/[id]/dxf returns 404 when missing and valid DXF download when found', async () => {
    mockPrisma.furnitureDesign.findUnique.mockResolvedValueOnce(null);
    const missing = await getDesignDxf(new NextRequest('http://localhost:3000/api/designs/x/dxf'), {
      params: { id: 'x' },
    });
    expect(missing.status).toBe(404);

    const primary = computeFurnitureDimensions([], 'SET');
    mockPrisma.furnitureDesign.findUnique.mockResolvedValueOnce({
      id: 'des-1',
      title: 'Jijel 4AP Primary Set',
      furnitureType: 'SET',
      dimensionsJson: JSON.stringify({ primary }),
      cohort: { wilayaName: 'Jijel', classroomLabel: '4AP-A' },
      ruleProfile: { standardRef: 'ISO 5970 / EN 1729-1' },
    });

    const ok = await getDesignDxf(new NextRequest('http://localhost:3000/api/designs/des-1/dxf'), {
      params: { id: 'des-1' },
    });
    const text = await ok.text();

    expect(ok.status).toBe(200);
    expect(ok.headers.get('Content-Type')).toBe('application/dxf');
    expect(ok.headers.get('Content-Disposition')).toContain('jijel-4ap-primary-set.dxf');
    expect(text).toContain('$INSUNITS\n70\n4');
    expect(text.trim().endsWith('EOF')).toBe(true);

    // Stateless Quick Calculator DXF preview endpoint
    const quickDxfRes = await previewDxf(
      new NextRequest('http://localhost:3000/api/dxf/preview', {
        method: 'POST',
        body: JSON.stringify({
          title: 'Quick Wheelchair Preview',
          furnitureType: 'TABLE',
          dimensionsMm: computeFurnitureDimensions([], 'TABLE', undefined, 'WHEELCHAIR'),
        }),
        headers: { 'Content-Type': 'application/json' },
      })
    );
    expect(quickDxfRes.status).toBe(200);
    const quickText = await quickDxfRes.text();
    expect(quickText).toContain('INCLUSIVE_ADA');
    expect(quickText.trim().endsWith('EOF')).toBe(true);
  });

  it('GET & POST /api/rules and /api/certificates handle CRUD and missing design errors', async () => {
    mockPrisma.ergonomicRuleProfile.findMany.mockResolvedValueOnce([]);
    const rulesRes = await getRules();
    const rulesBody = await rulesRes.json();
    expect(rulesRes.status).toBe(200);
    expect(rulesBody.defaultRules).toHaveLength(12);

    mockPrisma.ergonomicRuleProfile.create.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({
      id: 'rp-1',
      ...data,
    }));
    const newRuleRes = await createRule(
      new NextRequest('http://localhost:3000/api/rules', {
        method: 'POST',
        body: JSON.stringify({ name: 'School Lab Custom' }),
        headers: { 'Content-Type': 'application/json' },
      })
    );
    expect(newRuleRes.status).toBe(201);

    mockPrisma.complianceCertificate.findMany.mockResolvedValueOnce([]);
    expect((await getCerts()).status).toBe(200);

    mockPrisma.furnitureDesign.findUnique.mockResolvedValueOnce(null);
    const badCert = await createCert(
      new NextRequest('http://localhost:3000/api/certificates', {
        method: 'POST',
        body: JSON.stringify({ designId: 'nope' }),
        headers: { 'Content-Type': 'application/json' },
      })
    );
    expect(badCert.status).toBe(404);

    mockPrisma.furnitureDesign.findUnique.mockResolvedValueOnce({
      id: 'des-1',
      cohort: { wilayaCode: '18' },
    });
    mockPrisma.complianceCertificate.create.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({
      id: 'cert-1',
      ...data,
    }));

    const certRes = await createCert(
      new NextRequest('http://localhost:3000/api/certificates', {
        method: 'POST',
        body: JSON.stringify({ designId: 'des-1', issuedToFactory: 'Numidia Woodworks' }),
        headers: { 'Content-Type': 'application/json' },
      })
    );
    const certBody = await certRes.json();
    expect(certRes.status).toBe(201);
    expect(certBody.certificate.certCode).toMatch(/^QWM-DZ-18-2026-[A-Z0-9]{1,4}$/);
    expect(certBody.certificate.issuedToFactory).toBe('Numidia Woodworks');
    expect(certBody.certificate.standardsJson).toContain('EN 1729-2:2015 (Structural Load)');
  });

  it('POST /api/surveys resolves cohort via assetCode, clamps backPainScore, and rejects when no cohort exists', async () => {
    mockPrisma.comfortSurveyResponse.findMany.mockResolvedValueOnce([]);
    expect((await getSurveys(new NextRequest('http://localhost:3000/api/surveys'))).status).toBe(200);

    // Resolves cohort via assetCode & clamps score > 5 down to 5
    mockPrisma.chairAsset.findUnique.mockResolvedValueOnce({
      id: 'asset-1',
      design: { cohortId: 'c-jijel' },
    });
    mockPrisma.comfortSurveyResponse.create.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({
      id: 'srv-1',
      ...data,
    }));

    const okRes = await createSurvey(
      new NextRequest('http://localhost:3000/api/surveys', {
        method: 'POST',
        body: JSON.stringify({
          assetCode: '9988-18-S-01',
          respondentType: 'STUDENT',
          backPainScore: 99,
          footContactOk: false,
          deskHeightFeel: 'INVALID_FEEL',
          defectReported: true,
        }),
        headers: { 'Content-Type': 'application/json' },
      })
    );
    const okBody = await okRes.json();
    expect(okRes.status).toBe(201);
    expect(okBody.survey).toMatchObject({
      cohortId: 'c-jijel',
      chairAssetId: 'asset-1',
      respondentType: 'STUDENT',
      backPainScore: 5,
      footContactOk: false,
      deskHeightFeel: 'COMFORTABLE',
      defectReported: true,
    });

    // No cohortId and no fallback cohort in DB -> 400
    mockPrisma.cohort.findFirst.mockResolvedValueOnce(null);
    const failRes = await createSurvey(
      new NextRequest('http://localhost:3000/api/surveys', {
        method: 'POST',
        body: JSON.stringify({ backPainScore: 2 }),
        headers: { 'Content-Type': 'application/json' },
      })
    );
    expect(failRes.status).toBe(400);
  });

  it('GET /api/analytics/wilayas merges live cohort data into the 58-Wilaya baseline registry', async () => {
    mockPrisma.cohort.findMany.mockResolvedValueOnce([
      {
        wilayaCode: '18',
        students: [{ stature: 140, poplitealHeight: 36 }, { stature: 150, poplitealHeight: 39 }],
        designs: [{ accommodationRate: 94.2 }],
        surveys: [],
      },
      {
        wilayaCode: '19',
        students: [{ stature: 138, poplitealHeight: 35 }],
        designs: [{ accommodationRate: 52.0 }], // < 60 triggers live alert
        surveys: [],
      },
    ]);

    const res = await getWilayaAnalytics();
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.wilayas).toHaveLength(58);

    const jijel = body.wilayas.find((w: { code: string }) => w.code === '18');
    expect(jijel).toMatchObject({
      hasLiveSurvey: true,
      liveCohortsCount: 1,
      liveStudentsCount: 2,
      meanStatureCm: 145,
      complianceRate: 94.2,
    });

    const setif = body.wilayas.find((w: { code: string }) => w.code === '19');
    expect(setif.alertsCount).toBeGreaterThanOrEqual(2); // 1 live alert (<60) + 1 baseline alert (<50)

    const adrar = body.wilayas.find((w: { code: string }) => w.code === '01');
    expect(adrar.hasLiveSurvey).toBe(false);
    expect(adrar.complianceRate).toBe(adrar.baselineCompliance);
  });
});
