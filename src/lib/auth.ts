import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { prisma } from './db';

export type UserRole = 'ENGINEER' | 'DIRECTORATE' | 'FACTORY';

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  nameAr: string | null;
  role: UserRole;
  wilayaCode: string | null;
  organization: string | null;
}

const COOKIE_NAME = 'qawam_session';

function getSecretKey() {
  const secret = process.env.JWT_SECRET || 'qawam-ergonomic-local-secret-key-2026-dz';
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(getSecretKey());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

export function setSessionCookie(token: string) {
  cookies().set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
}

export function clearSessionCookie() {
  cookies().delete(COOKIE_NAME);
}

/**
 * Returns the active authenticated user, or falls back to the seeded default
 * ENGINEER workspace profile so unauthenticated demo exploration works seamlessly.
 */
export async function getActiveSession(): Promise<SessionPayload> {
  const cookieStore = cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (token) {
    const parsed = await verifySessionToken(token);
    if (parsed) return parsed;
  }

  const defaultUser = await prisma.user.findFirst({
    where: { role: 'ENGINEER' },
    orderBy: { createdAt: 'asc' },
  });

  if (defaultUser) {
    return {
      userId: defaultUser.id,
      email: defaultUser.email,
      name: defaultUser.name,
      nameAr: defaultUser.nameAr,
      role: defaultUser.role as UserRole,
      wilayaCode: defaultUser.wilayaCode,
      organization: defaultUser.organization,
    };
  }

  return {
    userId: 'demo-engineer',
    email: 'engineer@qawam.io',
    name: 'Dr. Amel Bensalem',
    nameAr: 'د. آمال بن سالم',
    role: 'ENGINEER',
    wilayaCode: '18',
    organization: 'Qawam Ergonomic Research Lab',
  };
}
