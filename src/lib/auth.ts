import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { auth, currentUser } from '@clerk/nextjs/server';
import { prisma } from './db';

export type UserRole = 'ENGINEER' | 'DIRECTORATE' | 'FACTORY';

export interface SessionPayload {
  userId: string;
  clerkUserId?: string | null;
  email: string;
  name: string;
  nameAr: string | null;
  role: UserRole;
  wilayaCode: string | null;
  organization: string | null;
}

export interface SessionResolution {
  user: SessionPayload;
  authProvider: 'clerk' | 'legacy' | 'demo';
  isAuthenticated: boolean;
  clerkEnabled: boolean;
}

const COOKIE_NAME = 'qawam_session';
const WORKSPACE_ROLE_COOKIE = 'qawam_workspace_role';
const VALID_ROLES: readonly UserRole[] = ['ENGINEER', 'DIRECTORATE', 'FACTORY'];

function normalizeRole(value: unknown, fallback: UserRole = 'ENGINEER'): UserRole {
  return typeof value === 'string' && (VALID_ROLES as readonly string[]).includes(value)
    ? (value as UserRole)
    : fallback;
}

export function isClerkConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY
  );
}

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
  cookies().delete(WORKSPACE_ROLE_COOKIE);
}

export function setWorkspacePreviewRole(role: UserRole) {
  cookies().set(WORKSPACE_ROLE_COOKIE, role, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
}

export function getWorkspacePreviewRole(): UserRole | null {
  try {
    const raw = cookies().get(WORKSPACE_ROLE_COOKIE)?.value;
    if (raw && (VALID_ROLES as readonly string[]).includes(raw)) {
      return raw as UserRole;
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Resolves the active Clerk session and synchronizes/links it to the local Prisma `User`
 * record by `clerkUserId` or verified primary email (preserving `Cohort.createdById`
 * and OAuth continuity).
 */
export async function getClerkSessionUser(): Promise<SessionPayload | null> {
  if (!isClerkConfigured()) return null;

  try {
    const { userId } = await auth();
    if (!userId) return null;

    const previewRole = getWorkspacePreviewRole();

    let dbUser = await prisma.user.findFirst({
      where: { clerkUserId: userId },
    });

    if (!dbUser) {
      const clerkUser = await currentUser();
      if (!clerkUser) return null;

      const primaryEmail =
        clerkUser.primaryEmailAddress?.emailAddress?.trim().toLowerCase() ||
        clerkUser.emailAddresses?.[0]?.emailAddress?.trim().toLowerCase() ||
        `${userId}@clerk.qawam.io`;

      const fullName =
        [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(' ').trim() ||
        clerkUser.username ||
        primaryEmail.split('@')[0] ||
        'Qawam Member';

      const meta = (clerkUser.publicMetadata ?? {}) as Record<string, unknown>;
      const metaRole = normalizeRole(meta.role, 'ENGINEER');
      const metaNameAr = typeof meta.nameAr === 'string' ? meta.nameAr : null;
      const metaWilaya = typeof meta.wilayaCode === 'string' ? meta.wilayaCode : '16';
      const metaOrg = typeof meta.organization === 'string' ? meta.organization : 'Qawam Workspace';

      const existingByEmail = await prisma.user.findUnique({
        where: { email: primaryEmail },
      });

      if (existingByEmail) {
        dbUser = await prisma.user.update({
          where: { id: existingByEmail.id },
          data: { clerkUserId: userId },
        });
      } else {
        dbUser = await prisma.user.create({
          data: {
            clerkUserId: userId,
            email: primaryEmail,
            passwordHash: null,
            name: fullName,
            nameAr: metaNameAr,
            role: metaRole,
            wilayaCode: metaWilaya,
            organization: metaOrg,
          },
        });
      }
    }

    return {
      userId: dbUser.id,
      clerkUserId: dbUser.clerkUserId ?? userId,
      email: dbUser.email,
      name: dbUser.name,
      nameAr: dbUser.nameAr,
      role: previewRole ?? normalizeRole(dbUser.role, 'ENGINEER'),
      wilayaCode: dbUser.wilayaCode,
      organization: dbUser.organization,
    };
  } catch {
    return null;
  }
}

/**
 * Returns the authenticated user strictly (Clerk first, then legacy JWT cookie during cutover).
 * Returns null if signed out — never falls back to a demo account.
 */
export async function getAuthenticatedSession(): Promise<SessionPayload | null> {
  const clerkSession = await getClerkSessionUser();
  if (clerkSession) return clerkSession;

  try {
    const cookieStore = cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (token) {
      const parsed = await verifySessionToken(token);
      if (parsed) return parsed;
    }
  } catch {
    return null;
  }

  return null;
}

/**
 * Returns the resolved session with provider metadata (used by `/api/auth/me` and `AppShell`).
 */
export async function getActiveSessionWithMeta(): Promise<SessionResolution> {
  const clerkEnabled = isClerkConfigured();

  const clerkSession = await getClerkSessionUser();
  if (clerkSession) {
    return {
      user: clerkSession,
      authProvider: 'clerk',
      isAuthenticated: true,
      clerkEnabled,
    };
  }

  const cookieStore = cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (token) {
    const parsed = await verifySessionToken(token);
    if (parsed) {
      return {
        user: parsed,
        authProvider: 'legacy',
        isAuthenticated: true,
        clerkEnabled,
      };
    }
  }

  const defaultUser = await prisma.user.findFirst({
    where: { role: 'ENGINEER' },
    orderBy: { createdAt: 'asc' },
  });

  if (defaultUser) {
    return {
      user: {
        userId: defaultUser.id,
        email: defaultUser.email,
        name: defaultUser.name,
        nameAr: defaultUser.nameAr,
        role: normalizeRole(defaultUser.role, 'ENGINEER'),
        wilayaCode: defaultUser.wilayaCode,
        organization: defaultUser.organization,
      },
      authProvider: 'demo',
      isAuthenticated: false,
      clerkEnabled,
    };
  }

  return {
    user: {
      userId: 'demo-engineer',
      email: 'engineer@qawam.io',
      name: 'Dr. Amel Bensalem',
      nameAr: 'د. آمال بن سالم',
      role: 'ENGINEER',
      wilayaCode: '18',
      organization: 'Qawam Ergonomic Research Lab',
    },
    authProvider: 'demo',
    isAuthenticated: false,
    clerkEnabled,
  };
}

/**
 * Returns the active authenticated user, or falls back to the seeded default
 * ENGINEER workspace profile so unauthenticated demo exploration works seamlessly.
 */
export async function getActiveSession(): Promise<SessionPayload> {
  const resolved = await getActiveSessionWithMeta();
  return resolved.user;
}
