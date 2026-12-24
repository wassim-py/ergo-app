import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockCookieStore = {
  get: vi.fn(),
  set: vi.fn(),
  delete: vi.fn(),
};

const mockPrismaUserFindFirst = vi.fn();

vi.mock('next/headers', () => ({
  cookies: () => mockCookieStore,
}));

vi.mock('../db', () => ({
  prisma: {
    user: {
      findFirst: (...args: unknown[]) => mockPrismaUserFindFirst(...args),
    },
  },
}));

import {
  clearSessionCookie,
  getActiveSession,
  setSessionCookie,
  signSessionToken,
  verifySessionToken,
  type SessionPayload,
} from '../auth';

const sampleSession: SessionPayload = {
  userId: 'user-123',
  email: 'directorate@qawam.io',
  name: 'M. Karim Hadj',
  nameAr: 'السيد كريم حاج',
  role: 'DIRECTORATE',
  wilayaCode: '16',
  organization: 'Directorate of Education - Algiers',
};

describe('JWT session signing, cookie helpers, and fallback resolution', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('signs and verifies a valid session JWT payload round-trip', async () => {
    const token = await signSessionToken(sampleSession);
    expect(typeof token).toBe('string');
    expect(token.split('.')).toHaveLength(3);

    const verified = await verifySessionToken(token);
    expect(verified).toMatchObject(sampleSession);
  });

  it('rejects tampered or malformed tokens cleanly by returning null', async () => {
    const token = await signSessionToken(sampleSession);
    const tampered = token.slice(0, -4) + 'XXXX';

    expect(await verifySessionToken(tampered)).toBeNull();
    expect(await verifySessionToken('not-a-jwt')).toBeNull();
    expect(await verifySessionToken('')).toBeNull();
  });

  it('sets and clears the HTTP-only session cookie with safe attributes', () => {
    setSessionCookie('signed.jwt.token');
    expect(mockCookieStore.set).toHaveBeenCalledWith(
      'qawam_session',
      'signed.jwt.token',
      expect.objectContaining({
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 7,
      })
    );

    clearSessionCookie();
    expect(mockCookieStore.delete).toHaveBeenCalledWith('qawam_session');
  });

  it('returns cookie user when valid JWT cookie is present', async () => {
    const token = await signSessionToken(sampleSession);
    mockCookieStore.get.mockReturnValue({ value: token });

    const active = await getActiveSession();
    expect(active).toMatchObject(sampleSession);
    expect(mockPrismaUserFindFirst).not.toHaveBeenCalled();
  });

  it('falls back to DB default engineer when cookie is missing or invalid', async () => {
    mockCookieStore.get.mockReturnValue({ value: 'invalid.token.here' });
    mockPrismaUserFindFirst.mockResolvedValue({
      id: 'db-eng-1',
      email: 'eng@db.dz',
      name: 'DB Engineer',
      nameAr: 'مهندس',
      role: 'ENGINEER',
      wilayaCode: '18',
      organization: 'Lab',
    });

    const active = await getActiveSession();
    expect(active).toEqual({
      userId: 'db-eng-1',
      email: 'eng@db.dz',
      name: 'DB Engineer',
      nameAr: 'مهندس',
      role: 'ENGINEER',
      wilayaCode: '18',
      organization: 'Lab',
    });
  });

  it('falls back to hardcoded demo engineer if both cookie and DB are empty', async () => {
    mockCookieStore.get.mockReturnValue(undefined);
    mockPrismaUserFindFirst.mockResolvedValue(null);

    const active = await getActiveSession();
    expect(active.userId).toBe('demo-engineer');
    expect(active.role).toBe('ENGINEER');
  });
});
