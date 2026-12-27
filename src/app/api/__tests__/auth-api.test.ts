import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import bcrypt from 'bcryptjs';

const { mockCookieStore, mockPrisma } = vi.hoisted(() => ({
  mockCookieStore: {
    get: vi.fn(),
    set: vi.fn(),
    delete: vi.fn(),
  },
  mockPrisma: {
    user: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
    },
  },
}));

vi.mock('next/headers', () => ({
  cookies: () => mockCookieStore,
}));

vi.mock('@/lib/db', () => ({
  prisma: mockPrisma,
}));

import { POST as loginPost } from '../auth/login/route';
import { POST as registerPost } from '../auth/register/route';
import { POST as demoSwitchPost } from '../auth/demo-switch/route';
import { GET as meGet, POST as mePost } from '../auth/me/route';
import { POST as logoutPost } from '../auth/logout/route';

describe('Auth API routes (login, register, demo-switch, me, logout)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('POST /api/auth/login rejects unknown email or bad password (401) and sets JWT cookie on valid credentials', async () => {
    mockPrisma.user.findUnique.mockResolvedValueOnce(null);
    const badEmail = await loginPost(
      new NextRequest('http://localhost:3000/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: 'nobody@qawam.io', password: 'secret' }),
        headers: { 'Content-Type': 'application/json' },
      })
    );
    expect(badEmail.status).toBe(401);

    const passwordHash = await bcrypt.hash('qawam2026', 6);
    const dbUser = {
      id: 'u1',
      email: 'engineer@qawam.io',
      passwordHash,
      name: 'Dr. Amel',
      nameAr: 'د. آمال',
      role: 'ENGINEER',
      wilayaCode: '18',
      organization: 'Lab',
    };

    mockPrisma.user.findUnique.mockResolvedValueOnce(dbUser);
    const badPass = await loginPost(
      new NextRequest('http://localhost:3000/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: 'ENGINEER@qawam.io', password: 'wrong' }),
        headers: { 'Content-Type': 'application/json' },
      })
    );
    expect(badPass.status).toBe(401);

    mockPrisma.user.findUnique.mockResolvedValueOnce(dbUser);
    const okRes = await loginPost(
      new NextRequest('http://localhost:3000/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: '  ENGINEER@qawam.io  ', password: 'qawam2026' }),
        headers: { 'Content-Type': 'application/json' },
      })
    );
    const okBody = await okRes.json();

    expect(okRes.status).toBe(200);
    expect(okBody.user).toMatchObject({ userId: 'u1', email: 'engineer@qawam.io', role: 'ENGINEER' });
    expect(mockCookieStore.set).toHaveBeenCalledTimes(1);
  });

  it('POST /api/auth/register enforces input validation (400), duplicate checks (409), and creates hashed user (201)', async () => {
    const shortPass = await registerPost(
      new NextRequest('http://localhost:3000/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name: 'Test', email: 't@dz.com', password: '123' }),
        headers: { 'Content-Type': 'application/json' },
      })
    );
    expect(shortPass.status).toBe(400);

    mockPrisma.user.findUnique.mockResolvedValueOnce({ id: 'existing' });
    const dup = await registerPost(
      new NextRequest('http://localhost:3000/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name: 'Test', email: 'dup@dz.com', password: 'password123' }),
        headers: { 'Content-Type': 'application/json' },
      })
    );
    expect(dup.status).toBe(409);

    mockPrisma.user.findUnique.mockResolvedValueOnce(null);
    mockPrisma.user.create.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({
      id: 'new-u1',
      nameAr: null,
      ...data,
    }));

    const created = await registerPost(
      new NextRequest('http://localhost:3000/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Factory Manager',
          email: 'Manager@Factory.DZ',
          password: 'securePassword',
          role: 'FACTORY',
          wilayaCode: '31',
        }),
        headers: { 'Content-Type': 'application/json' },
      })
    );
    const body = await created.json();

    expect(created.status).toBe(201);
    expect(body.user).toMatchObject({
      userId: 'new-u1',
      email: 'manager@factory.dz',
      role: 'FACTORY',
      wilayaCode: '31',
    });
    expect(mockCookieStore.set).toHaveBeenCalledTimes(1);
    // Ensure password passed to Prisma was bcrypt-hashed, not plaintext
    const createArg = mockPrisma.user.create.mock.calls[0][0].data;
    expect(createArg.passwordHash).not.toBe('securePassword');
    expect(await bcrypt.compare('securePassword', createArg.passwordHash)).toBe(true);
  });

  it('POST /api/auth/demo-switch switches demo roles and returns 404 when unseeded', async () => {
    mockPrisma.user.findFirst.mockResolvedValueOnce(null);
    const missing = await demoSwitchPost(
      new NextRequest('http://localhost:3000/api/auth/demo-switch', {
        method: 'POST',
        body: JSON.stringify({ role: 'DIRECTORATE' }),
        headers: { 'Content-Type': 'application/json' },
      })
    );
    expect(missing.status).toBe(404);

    mockPrisma.user.findFirst.mockResolvedValueOnce({
      id: 'u-fac',
      email: 'factory@qawam.io',
      name: 'Factory Lead',
      nameAr: null,
      role: 'FACTORY',
      wilayaCode: '25',
      organization: 'Numidia',
    });

    const ok = await demoSwitchPost(
      new NextRequest('http://localhost:3000/api/auth/demo-switch', {
        method: 'POST',
        body: JSON.stringify({ role: 'FACTORY' }),
        headers: { 'Content-Type': 'application/json' },
      })
    );
    expect(ok.status).toBe(200);
    expect((await ok.json()).user.role).toBe('FACTORY');
    expect(mockCookieStore.set).toHaveBeenCalledTimes(1);
  });

  it('GET/POST /api/auth/me and POST /api/auth/logout read and clear session cookies', async () => {
    mockCookieStore.get.mockReturnValue(undefined);
    mockPrisma.user.findFirst.mockResolvedValueOnce(null);

    const meRes = await meGet();
    expect(meRes.status).toBe(200);
    expect((await meRes.json()).user.role).toBe('ENGINEER');

    const mePostRes = await mePost();
    expect(mePostRes.status).toBe(200);
    expect(mockCookieStore.delete).toHaveBeenCalledWith('qawam_session');
    expect(mockCookieStore.delete).toHaveBeenCalledWith('qawam_workspace_role');

    const logoutRes = await logoutPost();
    expect(logoutRes.status).toBe(200);
    expect(mockCookieStore.delete).toHaveBeenCalledTimes(4);
  });
});
