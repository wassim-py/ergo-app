import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { buildExcelTemplateBuffer } from '@/lib/exporters/excel-io';

const mockPrisma = vi.hoisted(() => ({
  cohort: {
    findMany: vi.fn(),
    findUnique: vi.fn(),
    create: vi.fn(),
    delete: vi.fn(),
  },
  studentMeasurement: {
    create: vi.fn(),
    createMany: vi.fn(),
    deleteMany: vi.fn(),
  },
}));

vi.mock('@/lib/db', () => ({
  prisma: mockPrisma,
}));

import { GET as getCohorts, POST as createCohort } from '../cohorts/route';
import { GET as getCohortById, DELETE as deleteCohort } from '../cohorts/[id]/route';
import { POST as addStudent, DELETE as deleteStudent } from '../cohorts/[id]/students/route';
import { GET as downloadTemplate, POST as importSpreadsheet } from '../cohorts/[id]/import/route';

describe('Cohorts, Students & Excel Import API routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GET /api/cohorts aggregates meanStature, outliersCount, and latestAccommodationRate', async () => {
    mockPrisma.cohort.findMany.mockResolvedValue([
      {
        id: 'c1',
        name: 'Jijel 4AP',
        nameAr: 'جيجل 4 ابتدائي',
        wilayaCode: '18',
        wilayaName: 'Jijel',
        schoolName: 'Ecole Emir',
        stage: 'PRIMARY',
        classroomLabel: '4AP-A',
        academicYear: '2026-2027',
        sittingMinutes: 45,
        _count: { students: 2, designs: 1, surveys: 3 },
        designs: [{ id: 'd1', accommodationRate: 92.5, title: 'Set 1' }],
        students: [
          { stature: 130, poplitealHeight: 34, hasOutlierWarning: false },
          { stature: 140, poplitealHeight: 36, hasOutlierWarning: true },
        ],
      },
      {
        id: 'c2',
        name: 'Empty Class',
        nameAr: null,
        wilayaCode: '16',
        wilayaName: 'Algiers',
        schoolName: 'Pilot',
        stage: 'MIDDLE',
        classroomLabel: '1AM-A',
        academicYear: '2026-2027',
        sittingMinutes: 50,
        _count: { students: 0, designs: 0, surveys: 0 },
        designs: [],
        students: [],
      },
    ]);

    const res = await getCohorts();
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.cohorts).toHaveLength(2);
    expect(body.cohorts[0]).toMatchObject({
      id: 'c1',
      meanStature: 135,
      outliersCount: 1,
      latestAccommodationRate: 92.5,
      latestDesignId: 'd1',
    });
    expect(body.cohorts[1]).toMatchObject({
      meanStature: 0,
      outliersCount: 0,
      latestAccommodationRate: null,
      latestDesignId: null,
    });
  });

  it('POST /api/cohorts pads wilayaCode, resolves wilayaName, and clamps invalid stage to PRIMARY', async () => {
    mockPrisma.cohort.create.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({
      id: 'new-c',
      ...data,
    }));

    const req = new NextRequest('http://localhost:3000/api/cohorts', {
      method: 'POST',
      body: JSON.stringify({
        name: '  Bejaia Pilot  ',
        wilayaCode: '6',
        stage: 'INVALID_STAGE',
        schoolName: 'Ecole Liberté',
        classroomLabel: '5AP-B',
        sittingMinutes: 55,
      }),
      headers: { 'Content-Type': 'application/json' },
    });

    const res = await createCohort(req);
    const body = await res.json();

    expect(res.status).toBe(201);
    expect(body.cohort).toMatchObject({
      name: 'Bejaia Pilot',
      wilayaCode: '06',
      wilayaName: 'Béjaïa',
      stage: 'PRIMARY',
      sittingMinutes: 55,
    });

    // Supports KINDERGARTEN and UNIVERSITY stages cleanly
    const kgRes = await createCohort(
      new NextRequest('http://localhost:3000/api/cohorts', {
        method: 'POST',
        body: JSON.stringify({ name: 'KG Pilot', wilayaCode: '13', stage: 'KINDERGARTEN' }),
        headers: { 'Content-Type': 'application/json' },
      })
    );
    expect((await kgRes.json()).cohort.stage).toBe('KINDERGARTEN');

    const uniRes = await createCohort(
      new NextRequest('http://localhost:3000/api/cohorts', {
        method: 'POST',
        body: JSON.stringify({ name: 'Uni Studio', wilayaCode: '06', stage: 'UNIVERSITY' }),
        headers: { 'Content-Type': 'application/json' },
      })
    );
    expect((await uniRes.json()).cohort.stage).toBe('UNIVERSITY');
  });

  it('GET and DELETE /api/cohorts/[id] handle 404 and 200 paths', async () => {
    mockPrisma.cohort.findUnique.mockResolvedValueOnce(null);
    const notFound = await getCohortById(new NextRequest('http://localhost:3000/api/cohorts/missing'), {
      params: { id: 'missing' },
    });
    expect(notFound.status).toBe(404);

    mockPrisma.cohort.findUnique.mockResolvedValueOnce({ id: 'c1', name: 'Jijel', students: [], designs: [], surveys: [] });
    const found = await getCohortById(new NextRequest('http://localhost:3000/api/cohorts/c1'), {
      params: { id: 'c1' },
    });
    expect(found.status).toBe(200);

    mockPrisma.cohort.delete.mockResolvedValueOnce({ id: 'c1' });
    const del = await deleteCohort(new NextRequest('http://localhost:3000/api/cohorts/c1', { method: 'DELETE' }), {
      params: { id: 'c1' },
    });
    expect(del.status).toBe(200);
    expect(await del.json()).toEqual({ ok: true });
  });

  it('POST and DELETE /api/cohorts/[id]/students validate, persist, and enforce query params', async () => {
    mockPrisma.cohort.findUnique.mockResolvedValueOnce(null);
    const missingCohort = await addStudent(
      new NextRequest('http://localhost:3000/api/cohorts/x/students', {
        method: 'POST',
        body: JSON.stringify({}),
        headers: { 'Content-Type': 'application/json' },
      }),
      { params: { id: 'x' } }
    );
    expect(missingCohort.status).toBe(404);

    mockPrisma.cohort.findUnique.mockResolvedValueOnce({ id: 'c1', stage: 'PRIMARY' });
    mockPrisma.studentMeasurement.create.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({
      id: 'st-1',
      ...data,
    }));

    const res = await addStudent(
      new NextRequest('http://localhost:3000/api/cohorts/c1/students', {
        method: 'POST',
        body: JSON.stringify({
          studentCode: 'STD-99',
          age: 9,
          sex: 'F',
          stature: 135,
          sittingHeight: 71,
          poplitealHeight: 35,
          buttockPoplitealLen: 37,
          sittingElbowHeight: 19.5,
          hipBreadthSit: 27,
          thighThickness: 11.5,
          kneeHeightSit: 43,
        }),
        headers: { 'Content-Type': 'application/json' },
      }),
      { params: { id: 'c1' } }
    );
    const createdBody = await res.json();
    expect(res.status).toBe(201);
    expect(createdBody.student.studentCode).toBe('STD-99');
    expect(createdBody.validation.hasOutlierWarning).toBe(false);
    expect(createdBody.validation.estimatedFields).toHaveLength(10);

    const badDel = await deleteStudent(
      new NextRequest('http://localhost:3000/api/cohorts/c1/students', { method: 'DELETE' }),
      { params: { id: 'c1' } }
    );
    expect(badDel.status).toBe(400);

    mockPrisma.studentMeasurement.deleteMany.mockResolvedValueOnce({ count: 1 });
    const okDel = await deleteStudent(
      new NextRequest('http://localhost:3000/api/cohorts/c1/students?studentId=st-1', { method: 'DELETE' }),
      { params: { id: 'c1' } }
    );
    expect(okDel.status).toBe(200);
    expect(mockPrisma.studentMeasurement.deleteMany).toHaveBeenCalledWith({
      where: { id: 'st-1', cohortId: 'c1' },
    });
  });

  it('GET and POST /api/cohorts/[id]/import serve template and batch-import Excel files', async () => {
    const tplRes = await downloadTemplate();
    expect(tplRes.status).toBe(200);
    expect(tplRes.headers.get('Content-Type')).toContain('spreadsheetml.sheet');
    const tplBytes = await tplRes.arrayBuffer();
    expect(tplBytes.byteLength).toBeGreaterThan(100);

    // Missing file -> 400
    mockPrisma.cohort.findUnique.mockResolvedValueOnce({ id: 'c1', stage: 'PRIMARY' });
    const emptyForm = new FormData();
    const noFileRes = await importSpreadsheet(
      new NextRequest('http://localhost:3000/api/cohorts/c1/import', {
        method: 'POST',
        body: emptyForm,
      }),
      { params: { id: 'c1' } }
    );
    expect(noFileRes.status).toBe(400);

    // Valid template file -> 200 and calls createMany with 2 rows
    mockPrisma.cohort.findUnique.mockResolvedValueOnce({ id: 'c1', stage: 'PRIMARY' });
    mockPrisma.studentMeasurement.createMany.mockResolvedValueOnce({ count: 2 });

    const buf = buildExcelTemplateBuffer();
    const file = new File([new Uint8Array(buf)], 'students.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const form = new FormData();
    form.append('file', file);

    const okRes = await importSpreadsheet(
      new NextRequest('http://localhost:3000/api/cohorts/c1/import', {
        method: 'POST',
        body: form,
      }),
      { params: { id: 'c1' } }
    );
    const importBody = await okRes.json();

    expect(okRes.status).toBe(200);
    expect(importBody.importedCount).toBe(2);
    expect(importBody.outlierCount).toBe(0);
    expect(mockPrisma.studentMeasurement.createMany).toHaveBeenCalledTimes(1);
  });
});
