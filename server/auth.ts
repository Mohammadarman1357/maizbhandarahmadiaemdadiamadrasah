import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import { betterAuth } from 'better-auth';
import { mongodbAdapter } from '@better-auth/mongo-adapter';
import { memoryAdapter } from 'better-auth/adapters/memory';
import { admin, bearer } from 'better-auth/plugins';
import { createAccessControl } from 'better-auth/plugins/access';
import { adminAc, defaultStatements } from 'better-auth/plugins/admin/access';
import { fromNodeHeaders, toNodeHandler } from 'better-auth/node';
import {
  dbCols,
  findAuthUserById,
  getDevAuthDb,
  getMongoContext,
  initializeDatabase,
  isProductionMode,
  persistDevStore,
} from './db.ts';
import type { AccountStatus, PermissionKey, RoleDefinition, UserRole } from './types.ts';

export const DEFAULT_ROLE_DEFINITIONS: RoleDefinition[] = [
  {
    id: 'role-super-admin',
    role: 'super_admin',
    label: { bn: 'সুপার অ্যাডমিন', en: 'Super Admin', ar: 'المشرف الأعلى' },
    description: 'Complete unrestricted control over identity, theme studio, pages, Better Auth roles, verification queue, and audit logs.',
    permissions: ['*'],
    isSystem: true,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'role-admin',
    role: 'admin',
    label: { bn: 'অ্যাডমিন', en: 'Admin', ar: 'المسؤول' },
    description: 'Configurable administrative permissions for pages, institutional modules, notices, events, media, admissions, and academics.',
    permissions: [
      'cms:pages',
      'cms:publish',
      'cms:navigation',
      'cms:media',
      'cms:institutional',
      'academics:manage',
      'admissions:manage',
    ],
    isSystem: true,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'role-editor',
    role: 'editor',
    label: { bn: 'সম্পাদক', en: 'Editor', ar: 'المحرر' },
    description: 'Limited content editor for creating and updating drafts, institutional records, notices, events, and media.',
    permissions: ['cms:pages', 'cms:media', 'cms:institutional'],
    isSystem: true,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'role-principal',
    role: 'principal',
    label: { bn: 'অধ্যক্ষ', en: 'Principal', ar: 'المدير' },
    description: 'Head of Institution oversight portal for faculty, students, admissions review, attendance, and exam results.',
    permissions: [],
    isSystem: true,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'role-teacher',
    role: 'teacher',
    label: { bn: 'শিক্ষক', en: 'Teacher', ar: 'المعلم' },
    description: 'Faculty portal access for assigned class attendance and subject marks entry.',
    permissions: [],
    isSystem: true,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'role-student',
    role: 'student',
    label: { bn: 'শিক্ষার্থী', en: 'Student', ar: 'الطالب' },
    description: 'Student portal access for attendance, class schedule, and published exam results.',
    permissions: [],
    isSystem: true,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'role-guardian',
    role: 'guardian',
    label: { bn: 'অভিভাবক', en: 'Guardian', ar: 'ولي الأمر' },
    description: 'Guardian portal access for linked ward attendance, notices, and results.',
    permissions: [],
    isSystem: true,
    updatedAt: new Date().toISOString(),
  },
];

let authInstance: ReturnType<typeof createBetterAuthInstance> | null = null;
let authSecretCache: string | null = null;

function resolveAuthSecret(): string {
  if (authSecretCache) return authSecretCache;
  const envSecret = process.env.BETTER_AUTH_SECRET?.trim();
  if (envSecret && envSecret.length >= 32) {
    authSecretCache = envSecret;
    return authSecretCache;
  }
  if (isProductionMode() && (!envSecret || envSecret.length < 32)) {
    throw new Error(
      'FATAL: BETTER_AUTH_SECRET environment variable (minimum 32 characters) is required in production mode.'
    );
  }
  // Stable dev-only derived fallback if BETTER_AUTH_SECRET is not yet set in AI Studio Secrets
  authSecretCache = crypto
    .createHash('sha256')
    .update(`${process.cwd()}::maizbhandar-dev-auth-seed`)
    .digest('hex');
  return authSecretCache;
}

const betterAuthAc = createAccessControl(defaultStatements);
const betterAuthRoles = {
  super_admin: betterAuthAc.newRole({ ...adminAc.statements }),
  admin: betterAuthAc.newRole({ ...adminAc.statements }),
  editor: betterAuthAc.newRole({}),
  principal: betterAuthAc.newRole({}),
  teacher: betterAuthAc.newRole({}),
  student: betterAuthAc.newRole({}),
  guardian: betterAuthAc.newRole({}),
};

function createBetterAuthInstance() {
  const { client, db } = getMongoContext();
  const uri = process.env.MONGODB_URI?.trim() || '';
  const appUrl = process.env.BETTER_AUTH_URL?.trim() || process.env.APP_URL?.trim() || 'http://localhost:3000';
  const isHttps = appUrl.startsWith('https://');

  const database = db
    ? mongodbAdapter(db, {
        client: client ?? undefined,
        usePlural: true,
        transaction: uri.includes('mongodb+srv') || uri.includes('replicaSet='),
      })
    : memoryAdapter(getDevAuthDb());

  return betterAuth({
    secret: resolveAuthSecret(),
    baseURL: appUrl,
    basePath: '/api/auth',
    database,
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      autoSignIn: true,
    },
    session: {
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
      cookieCache: {
        enabled: false,
      },
    },
    user: {
      additionalFields: {
        role: {
          type: 'string',
          defaultValue: 'student',
          input: false,
        },
        status: {
          type: 'string',
          defaultValue: 'active',
          input: false,
        },
        linkedEntityId: {
          type: 'string',
          required: false,
          input: false,
        },
        customPermissions: {
          type: 'string',
          required: false,
          input: false,
        },
      },
    },
    trustedOrigins: (request) => {
      const allowed = new Set<string>([
        'http://localhost:3000',
        'http://127.0.0.1:3000',
        'http://0.0.0.0:3000',
        appUrl,
      ]);
      if (process.env.APP_URL?.trim()) allowed.add(process.env.APP_URL.trim());
      if (process.env.BETTER_AUTH_URL?.trim()) allowed.add(process.env.BETTER_AUTH_URL.trim());
      const reqOrigin = request?.headers.get('origin');
      if (reqOrigin && /^https:\/\/[a-z0-9.-]+\.run\.app$/i.test(reqOrigin)) {
        allowed.add(reqOrigin);
      }
      if (reqOrigin && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(reqOrigin)) {
        allowed.add(reqOrigin);
      }
      return Array.from(allowed);
    },
    advanced: {
      useSecureCookies: isHttps,
      defaultCookieAttributes: isHttps
        ? {
            sameSite: 'none',
            secure: true,
            httpOnly: true,
            partitioned: true,
          }
        : {
            sameSite: 'lax',
            secure: false,
            httpOnly: true,
          },
    },
    plugins: [
      admin({
        ac: betterAuthAc,
        roles: betterAuthRoles,
        defaultRole: 'student',
        adminRoles: ['super_admin', 'admin', 'editor'],
      }),
      bearer(),
    ],
  });
}

export async function getBetterAuth() {
  await initializeDatabase();
  if (!authInstance) {
    authInstance = createBetterAuthInstance();
  }
  return authInstance;
}

export async function seedDefaultRoles(): Promise<void> {
  await dbCols.roles.seedIfEmpty(DEFAULT_ROLE_DEFINITIONS);
  // Ensure principal role exists even on previously seeded databases
  const existingPrincipal = await dbCols.roles.findOne({ role: 'principal' });
  if (!existingPrincipal) {
    const principalDef = DEFAULT_ROLE_DEFINITIONS.find((r) => r.role === 'principal');
    if (principalDef) {
      await dbCols.roles.upsertByKey('role', principalDef);
    }
  }
}

export function resolveEnvSuperAdminEmail(): string | null {
  const raw = process.env.SUPER_ADMIN?.trim();
  if (!raw) return null;
  if (raw.includes('@')) return raw.toLowerCase();
  return `${raw.toLowerCase()}@superadmin.local`;
}

export function resolveLoginIdentifier(identifier: string): string {
  const trimmed = identifier.trim().toLowerCase();
  const envRaw = process.env.SUPER_ADMIN?.trim().toLowerCase();
  if (envRaw && !envRaw.includes('@') && trimmed === envRaw) {
    return `${envRaw}@superadmin.local`;
  }
  return trimmed;
}

export async function ensureEnvSuperAdmin(): Promise<void> {
  const email = resolveEnvSuperAdminEmail();
  const password = process.env.SUPER_ADMIN_PASSWORD;
  if (!email || !password || password.length < 8) return;

  const { findAuthUserByEmail, updateAuthUserFields } = await import('./db.ts');
  const existing = await findAuthUserByEmail(email);
  if (existing) {
    // Preserve existing Super Admin without modifying password or demoting role
    return;
  }

  const auth = await getBetterAuth();
  const signupRes = await auth.api.signUpEmail({
    body: {
      name: 'Super Admin',
      email,
      password,
    },
    asResponse: true,
  });
  const signupJson = (await signupRes.json()) as { user?: { id: string } };
  if (signupRes.ok && signupJson.user?.id) {
    await updateAuthUserFields(signupJson.user.id, {
      role: 'super_admin',
      status: 'active',
      banned: false,
    });
    await persistDevStore();
  }
}

export async function createBetterAuthExpressMiddleware() {
  const auth = await getBetterAuth();
  const nodeHandler = toNodeHandler(auth);

  return async (req: Request, res: Response) => {
    await nodeHandler(req, res);
    if (req.method !== 'GET') {
      await persistDevStore().catch(() => {});
    }
  };
}

export interface AuthenticatedContextUser {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
  status: AccountStatus;
  linkedEntityId?: string;
  rejectionReason?: string;
  registrationMeta?: Record<string, unknown>;
  permissions: PermissionKey[];
  sessionId: string;
}

export interface AuthenticatedRequest extends Request {
  authUser?: AuthenticatedContextUser;
}

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthenticatedContextUser;
    }
  }
}

export async function resolvePermissionsForUser(
  role: UserRole,
  customPermissionsRaw?: unknown
): Promise<PermissionKey[]> {
  if (role === 'super_admin') return ['*'];
  if (typeof customPermissionsRaw === 'string' && customPermissionsRaw.trim().length > 0) {
    try {
      const parsed = JSON.parse(customPermissionsRaw) as unknown;
      if (Array.isArray(parsed)) {
        return parsed.filter((p): p is PermissionKey => typeof p === 'string');
      }
    } catch {
      // fall back to role definition
    }
  }
  if (Array.isArray(customPermissionsRaw)) {
    return customPermissionsRaw.filter((p): p is PermissionKey => typeof p === 'string');
  }
  const roleDef = await dbCols.roles.findOne({ role });
  if (roleDef?.permissions) return roleDef.permissions;
  const fallback = DEFAULT_ROLE_DEFINITIONS.find((r) => r.role === role);
  return fallback ? fallback.permissions : [];
}

export function hasPermission(user: AuthenticatedContextUser, required: PermissionKey): boolean {
  if (user.role === 'super_admin' || user.permissions.includes('*')) return true;
  return user.permissions.includes(required);
}

export async function getAuthenticatedUserFromRequest(
  req: Request
): Promise<AuthenticatedContextUser | null> {
  const auth = await getBetterAuth();
  const sessionResult = await auth.api.getSession({
    headers: fromNodeHeaders(req.headers),
  });
  if (!sessionResult?.user || !sessionResult?.session) {
    return null;
  }

  const dbUser = await findAuthUserById(sessionResult.user.id);
  const effectiveRole = ((dbUser?.role as UserRole) ||
    (sessionResult.user.role as UserRole) ||
    'student') as UserRole;
  const effectiveStatus = ((dbUser?.status as AccountStatus) || 'active') as AccountStatus;
  const banned = Boolean(dbUser?.banned ?? (sessionResult.user as { banned?: boolean }).banned);

  if (banned || effectiveStatus === 'inactive') {
    return null;
  }

  const permissions =
    effectiveStatus === 'active'
      ? await resolvePermissionsForUser(
          effectiveRole,
          dbUser?.customPermissions ?? (sessionResult.user as { customPermissions?: unknown }).customPermissions
        )
      : [];

  return {
    userId: sessionResult.user.id,
    email: sessionResult.user.email,
    name: (dbUser?.name as string) || sessionResult.user.name,
    role: effectiveRole,
    status: effectiveStatus,
    linkedEntityId: (dbUser?.linkedEntityId as string | undefined) || undefined,
    rejectionReason: (dbUser?.rejectionReason as string | undefined) || undefined,
    registrationMeta:
      dbUser?.registrationMeta && typeof dbUser.registrationMeta === 'object'
        ? (dbUser.registrationMeta as Record<string, unknown>)
        : undefined,
    permissions,
    sessionId: sessionResult.session.id,
  };
}

export async function requireSession(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authUser = await getAuthenticatedUserFromRequest(req);
    if (!authUser) {
      res.status(401).json({ error: 'Authentication required. Please sign in.' });
      return;
    }
    req.authUser = authUser;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired Better Auth session.' });
  }
}

export function ensureApprovedAccount(req: AuthenticatedRequest, res: Response): boolean {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return false;
  }
  if (req.authUser.status === 'pending') {
    res.status(403).json({
      error: 'Your account is pending administrative approval.',
      code: 'ACCOUNT_PENDING',
    });
    return false;
  }
  if (req.authUser.status === 'rejected') {
    res.status(403).json({
      error: 'Your account application was rejected.',
      code: 'ACCOUNT_REJECTED',
    });
    return false;
  }
  if (req.authUser.status !== 'active') {
    res.status(403).json({
      error: 'Account is inactive.',
      code: 'ACCOUNT_INACTIVE',
    });
    return false;
  }
  return true;
}

export function requireApprovedAccount(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!ensureApprovedAccount(req, res)) return;
  next();
}

export function requireRoles(allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!ensureApprovedAccount(req, res)) return;
    if (!allowedRoles.includes(req.authUser!.role)) {
      res.status(403).json({ error: 'Forbidden: insufficient role privileges.' });
      return;
    }
    next();
  };
}

export function requirePermission(permission: PermissionKey) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!ensureApprovedAccount(req, res)) return;
    if (!hasPermission(req.authUser!, permission)) {
      res.status(403).json({ error: `Forbidden: missing permission '${permission}'.` });
      return;
    }
    next();
  };
}

export function stripDangerousKeys(input: unknown): unknown {
  if (Array.isArray(input)) {
    return input.map(stripDangerousKeys);
  }
  if (input && typeof input === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      if (k.startsWith('$') || k.includes('.')) continue;
      clean[k] = stripDangerousKeys(v);
    }
    return clean;
  }
  return input;
}

export async function sanitizeRichTextHtml(html: string): Promise<string> {
  if (!html) return '';
  const mod = await import('sanitize-html');
  const sanitize = (mod as unknown as { default?: typeof import('sanitize-html') }).default ??
    (mod as unknown as typeof import('sanitize-html'));

  return sanitize(html, {
    allowedTags: [
      'p',
      'br',
      'strong',
      'b',
      'em',
      'i',
      'u',
      'blockquote',
      'ul',
      'ol',
      'li',
      'h2',
      'h3',
      'h4',
      'a',
      'span',
      'hr',
    ],
    allowedAttributes: {
      a: ['href', 'target', 'rel'],
      span: ['lang', 'dir'],
    },
    allowedSchemes: ['http', 'https', 'mailto', 'tel'],
  });
}