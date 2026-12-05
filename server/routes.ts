import crypto from 'crypto';
import express, { type Request, type Response } from 'express';
import { fromNodeHeaders } from 'better-auth/node';
import { hashPassword } from 'better-auth/crypto';
import { z } from 'zod';
import {
  DEFAULT_ROLE_DEFINITIONS,
  ensureApprovedAccount,
  getAuthenticatedUserFromRequest,
  getBetterAuth,
  hasPermission,
  requirePermission,
  requireRoles,
  requireSession,
  resolveLoginIdentifier,
  sanitizeRichTextHtml,
  stripDangerousKeys,
  type AuthenticatedRequest,
} from './auth.ts';
import {
  calculateBangladeshGrade,
  claimBootstrapLockAtomic,
  createRevisionSnapshot,
  dbCols,
  findAuthUserByEmail,
  findAuthUserById,
  getAuthUserCountByRole,
  getDevAuthDb,
  getMongoContext,
  getPersistenceMode,
  listAllAuthUsers,
  persistDevStore,
  recordAuditLog,
  releaseBootstrapLockOnFailure,
  updateAuthUserFields,
} from './db.ts';
import { INITIAL_THEME_SETTINGS } from './seed-institutional.ts';
import type {
  AccountStatus,
  BilingualText,
  CmsPage,
  DocumentRecord,
  ExaminationRecord,
  InstitutionalProfileModule,
  MediaAsset,
  NavItemNode,
  PermissionKey,
  PublishStatus,
  SectionData,
  SiteSettings,
  ThemeSettings,
  UserRole,
} from './types.ts';

function makeSlug(text: string): string {
  const base = text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 64);
  return base || `page-${Date.now()}`;
}

function isPubliclyVisible(status?: PublishStatus, scheduledAt?: string): boolean {
  if (status !== 'published') return false;
  if (!scheduledAt) return true;
  const ts = Date.parse(scheduledAt);
  if (Number.isNaN(ts)) return true;
  return ts <= Date.now();
}

async function calculateConfiguredGrade(
  obtainedMarks: number,
  fullMarks: number,
  classId: string,
  examType?: string
): Promise<{ grade: string; gpa: number }> {
  const policies = await dbCols.gradingPolicies.findAll();
  const activePolicy = policies.find((policy) =>
    policy.active &&
    (policy.classIds.length === 0 || policy.classIds.includes(classId)) &&
    (policy.examTypes.length === 0 || (examType ? policy.examTypes.includes(examType) : true))
  );
  if (!activePolicy) {
    return calculateBangladeshGrade(obtainedMarks, fullMarks);
  }
  const percentage = fullMarks > 0 ? (obtainedMarks / fullMarks) * 100 : 0;
  const matchedRule = activePolicy.rules
    .slice()
    .sort((a, b) => b.minPercent - a.minPercent)
    .find((rule) => percentage >= rule.minPercent && percentage <= rule.maxPercent);
  return matchedRule
    ? { grade: matchedRule.grade, gpa: matchedRule.gpa }
    : { grade: 'F', gpa: 0 };
}

async function sanitizeUnknownStringsDeep(val: unknown): Promise<unknown> {
  if (typeof val === 'string') {
    if (/<[a-z][\s\S]*>/i.test(val)) {
      return await sanitizeRichTextHtml(val);
    }
    return val;
  }
  if (Array.isArray(val)) {
    return Promise.all(val.map((item) => sanitizeUnknownStringsDeep(item)));
  }
  if (val && typeof val === 'object') {
    const entries = await Promise.all(
      Object.entries(val as Record<string, unknown>).map(async ([k, v]) => [
        k,
        await sanitizeUnknownStringsDeep(v),
      ])
    );
    return Object.fromEntries(entries);
  }
  return val;
}

const bilingualSchema = z.object({
  bn: z.string(),
  en: z.string(),
  ar: z.string().optional(),
  arVerified: z.boolean().optional(),
});

const ALLOWED_UPLOAD_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
  'text/plain',
]);

function buildHandbookExportText(
  doc: DocumentRecord,
  profilesMap: Record<string, { dataBn: Record<string, unknown>; dataEn: Record<string, unknown> }>
): string {
  const lines: string[] = [
    '========================================================================',
    'মাইজভাণ্ডার আহ্‌মদিয়া এমদাদীয়া মাদ্রাসা | Maizbhandar Ahmadia Emdadia Madrasah',
    'গামরীতলা, ফটিকছড়ি, চট্টগ্রাম | Gamritala, Fatikchhari, Chattogram',
    '========================================================================',
    '',
    `Document / নথি: ${doc.title.bn} / ${doc.title.en}`,
    `Description: ${doc.description.bn} | ${doc.description.en}`,
    `Generated: ${new Date().toISOString()}`,
    '',
  ];

  const appendSection = (heading: string, obj?: Record<string, unknown>) => {
    if (!obj) return;
    lines.push('------------------------------------------------------------------------');
    lines.push(heading);
    lines.push('------------------------------------------------------------------------');
    lines.push(JSON.stringify(obj, null, 2));
    lines.push('');
  };

  if (doc.category === 'admission' || doc.category === 'exam') {
    appendSection('Admission Rules (BN)', profilesMap.admission_rules?.dataBn);
    appendSection('Admission Rules (EN)', profilesMap.admission_rules?.dataEn);
    appendSection('Exam Rules (BN)', profilesMap.exam_rules?.dataBn);
    appendSection('Exam Rules (EN)', profilesMap.exam_rules?.dataEn);
  } else if (doc.category === 'academic') {
    appendSection('Marks Distribution (BN)', profilesMap.marks_distribution?.dataBn);
    appendSection('Marks Distribution (EN)', profilesMap.marks_distribution?.dataEn);
    appendSection('Institutional Rules (BN)', profilesMap.institutional_rules?.dataBn);
    appendSection('Institutional Rules (EN)', profilesMap.institutional_rules?.dataEn);
  } else {
    appendSection('Guardian Guidelines (BN)', profilesMap.guardian_guidelines?.dataBn);
    appendSection('Guardian Guidelines (EN)', profilesMap.guardian_guidelines?.dataEn);
    appendSection('Student Instructions (BN)', profilesMap.student_instructions?.dataBn);
    appendSection('Student Instructions (EN)', profilesMap.student_instructions?.dataEn);
    appendSection('Classroom Discipline (BN)', profilesMap.classroom_discipline?.dataBn);
    appendSection('Classroom Discipline (EN)', profilesMap.classroom_discipline?.dataEn);
    appendSection('Parent Guidance (BN)', profilesMap.parent_guidance?.dataBn);
    appendSection('Parent Guidance (EN)', profilesMap.parent_guidance?.dataEn);
  }

  return lines.join('\n');
}

function sanitizeAuthUserRecord(raw: Record<string, unknown>) {
  return {
    id: String(raw.id || raw._id || ''),
    email: String(raw.email || ''),
    name: String(raw.name || ''),
    role: ((raw.role as UserRole) || 'student') as UserRole,
    status: ((raw.status as AccountStatus) || 'active') as AccountStatus,
    banned: Boolean(raw.banned),
    linkedEntityId: raw.linkedEntityId ? String(raw.linkedEntityId) : undefined,
    rejectionReason: raw.rejectionReason ? String(raw.rejectionReason) : undefined,
    approvedBy: raw.approvedBy ? String(raw.approvedBy) : undefined,
    approvedAt: raw.approvedAt ? String(raw.approvedAt) : undefined,
    rejectedBy: raw.rejectedBy ? String(raw.rejectedBy) : undefined,
    rejectedAt: raw.rejectedAt ? String(raw.rejectedAt) : undefined,
    registrationMeta:
      raw.registrationMeta && typeof raw.registrationMeta === 'object'
        ? (raw.registrationMeta as Record<string, unknown>)
        : undefined,
    customPermissions: raw.customPermissions,
    createdAt: raw.createdAt ? new Date(String(raw.createdAt)).toISOString() : undefined,
    updatedAt: raw.updatedAt ? new Date(String(raw.updatedAt)).toISOString() : undefined,
  };
}

export function createApiRouter() {
  const router = express.Router();
  const publicResultSearchHits = new Map<string, { count: number; resetAt: number }>();

  router.use(async (req, _res, next) => {
    if (req.body && typeof req.body === 'object') {
      req.body = stripDangerousKeys(req.body);
      req.body = await sanitizeUnknownStringsDeep(req.body);
    }
    next();
  });

  // ---------------- HEALTH & SETUP ----------------
  router.get('/health', async (_req, res) => {
    const [pagesCount, teachersCount, studentsCount, superAdminCount] = await Promise.all([
      dbCols.pages.count(),
      dbCols.teachers.count(),
      dbCols.students.count(),
      getAuthUserCountByRole('super_admin'),
    ]);
    res.json({
      ok: true,
      persistenceMode: getPersistenceMode(),
      betterAuthReady: true,
      superAdminInitialized: superAdminCount > 0,
      counts: { pagesCount, teachersCount, studentsCount },
    });
  });

  router.get('/setup/status', async (_req, res) => {
    const superAdminCount = await getAuthUserCountByRole('super_admin');
    res.json({
      superAdminExists: superAdminCount > 0,
      initialized: superAdminCount > 0,
    });
  });

  const bootstrapSchema = z.object({
    name: z.string().trim().min(2).max(120),
    email: z.string().trim().email().max(120),
    password: z.string().min(8).max(128),
  });

  router.post('/setup/super-admin', async (req, res) => {
    const parsed = bootstrapSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Valid full name, email, and password (minimum 8 characters) are required.' });
      return;
    }

    const existingSuperCount = await getAuthUserCountByRole('super_admin');
    if (existingSuperCount > 0) {
      res.status(403).json({ error: 'Initial Super Admin has already been configured. Please sign in.' });
      return;
    }

    const emailLower = parsed.data.email.toLowerCase();
    try {
      await claimBootstrapLockAtomic(emailLower);
    } catch (err) {
      if (err instanceof Error && err.message === 'SUPER_ADMIN_ALREADY_CLAIMED') {
        res.status(403).json({ error: 'Initial Super Admin setup has already been claimed.' });
        return;
      }
      res.status(500).json({ error: 'Failed to lock bootstrap sequence.' });
      return;
    }

    try {
      const countAfterLock = await getAuthUserCountByRole('super_admin');
      if (countAfterLock > 0) {
        res.status(403).json({ error: 'Super Admin already exists.' });
        return;
      }

      const auth = await getBetterAuth();
      const signupRes = await auth.api.signUpEmail({
        body: {
          name: parsed.data.name,
          email: emailLower,
          password: parsed.data.password,
        },
        headers: fromNodeHeaders(req.headers),
        asResponse: true,
      });

      const signupJson = (await signupRes.json()) as {
        user?: { id: string; email: string; name: string };
        token?: string;
        message?: string;
        code?: string;
      };

      if (!signupRes.ok || !signupJson.user?.id) {
        await releaseBootstrapLockOnFailure(emailLower);
        res.status(signupRes.status || 400).json({
          error: signupJson.message || 'Unable to register Super Admin with Better Auth.',
        });
        return;
      }

      const userId = signupJson.user.id;
      await updateAuthUserFields(userId, {
        role: 'super_admin',
        status: 'active',
        banned: false,
      });
      await persistDevStore();

      await recordAuditLog({
        actorId: userId,
        actorName: parsed.data.name,
        actorRole: 'super_admin',
        action: 'SUPER_ADMIN_BOOTSTRAP',
        targetType: 'user',
        targetId: userId,
        details: `Initial Super Admin provisioned for ${emailLower}`,
      });

      // Forward cookies and bearer token from Better Auth response
      const setCookie = signupRes.headers.getSetCookie?.() ?? [];
      if (setCookie.length > 0) {
        res.setHeader('Set-Cookie', setCookie);
      } else {
        const singleCookie = signupRes.headers.get('set-cookie');
        if (singleCookie) res.setHeader('Set-Cookie', singleCookie);
      }

      const authBearer = signupRes.headers.get('set-auth-token') || signupJson.token || '';
      if (authBearer) {
        res.setHeader('set-auth-token', authBearer);
      }

      res.status(201).json({
        token: authBearer,
        user: {
          userId,
          id: userId,
          email: emailLower,
          name: parsed.data.name,
          role: 'super_admin' as UserRole,
          status: 'active',
          permissions: ['*'] as PermissionKey[],
        },
      });
    } catch (err) {
      await releaseBootstrapLockOnFailure(emailLower);
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to initialize Super Admin.',
      });
    }
  });

  router.get('/auth/current-session', async (req, res) => {
    try {
      const authUser = await getAuthenticatedUserFromRequest(req);
      res.json({ authenticated: Boolean(authUser), user: authUser });
    } catch {
      res.json({ authenticated: false, user: null });
    }
  });

  router.get('/auth/me', requireSession, async (req: AuthenticatedRequest, res) => {
    res.json({ user: req.authUser });
  });

  const studentRegisterSchema = z.object({
    name: z.string().trim().min(2).max(120),
    email: z.string().trim().email().max(120),
    password: z.string().min(8).max(128),
    phone: z.string().trim().max(30).optional().default(''),
    guardianName: z.string().trim().max(120).optional().default(''),
    guardianPhone: z.string().trim().max(30).optional().default(''),
    classId: z.string().trim().max(60).optional().default(''),
    address: z.string().trim().max(240).optional().default(''),
    note: z.string().trim().max(500).optional().default(''),
  });

  router.post('/auth/register-student', async (req, res) => {
    const parsed = studentRegisterSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Valid full name, email, and password (minimum 8 characters) are required.' });
      return;
    }

    const emailLower = parsed.data.email.toLowerCase();
    const existing = await findAuthUserByEmail(emailLower);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists. Please sign in instead.' });
      return;
    }

    const auth = await getBetterAuth();
    const signupRes = await auth.api.signUpEmail({
      body: {
        name: parsed.data.name,
        email: emailLower,
        password: parsed.data.password,
      },
      headers: fromNodeHeaders(req.headers),
      asResponse: true,
    });
    const signupJson = (await signupRes.json()) as {
      user?: { id: string; email: string; name: string };
      token?: string;
      message?: string;
    };

    if (!signupRes.ok || !signupJson.user?.id) {
      res.status(signupRes.status || 400).json({
        error: signupJson.message || 'Unable to register student account.',
      });
      return;
    }

    const userId = signupJson.user.id;
    const registrationMeta = {
      phone: parsed.data.phone || undefined,
      guardianName: parsed.data.guardianName || undefined,
      guardianPhone: parsed.data.guardianPhone || undefined,
      classId: parsed.data.classId || undefined,
      address: parsed.data.address || undefined,
      note: parsed.data.note || undefined,
      requestedAt: new Date().toISOString(),
    };

    // Server strictly enforces student role + pending approval status
    await updateAuthUserFields(userId, {
      role: 'student',
      status: 'pending',
      banned: false,
      registrationMeta,
    });
    await persistDevStore();

    await recordAuditLog({
      actorId: userId,
      actorName: parsed.data.name,
      actorRole: 'student',
      action: 'STUDENT_REGISTRATION_SUBMITTED',
      targetType: 'user',
      targetId: userId,
      details: `Student registration submitted for ${emailLower} (status: pending approval)`,
    });
    
    const setCookie = signupRes.headers.getSetCookie?.() ?? [];
    if (setCookie.length > 0) {
      res.setHeader('Set-Cookie', setCookie);
    } else {
      const singleCookie = signupRes.headers.get('set-cookie');
      if (singleCookie) res.setHeader('Set-Cookie', singleCookie);
    }

    const authBearer = signupRes.headers.get('set-auth-token') || signupJson.token || '';
    if (authBearer) {
      res.setHeader('set-auth-token', authBearer);
    }

    res.status(201).json({
      token: authBearer,
      user: {
        id: userId,
        userId,
        email: emailLower,
        name: parsed.data.name,
        role: 'student' as UserRole,
        status: 'pending' as AccountStatus,
        registrationMeta,
        permissions: [] as PermissionKey[],
      },
    });
  });

  const portalLoginSchema = z.object({
    identifier: z.string().trim().min(2).max(160),
    password: z.string().min(1).max(128),
  });

  router.post('/auth/portal-login', async (req, res) => {
    const parsed = portalLoginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Valid email/identifier and password are required.' });
      return;
    }

    const resolvedEmail = resolveLoginIdentifier(parsed.data.identifier);
    const auth = await getBetterAuth();
    const signinRes = await auth.api.signInEmail({
      body: {
        email: resolvedEmail,
        password: parsed.data.password,
      },
      headers: fromNodeHeaders(req.headers),
      asResponse: true,
    });

    const signinJson = (await signinRes.json()) as {
      user?: { id: string; email: string; name: string };
      token?: string;
      message?: string;
    };

    if (!signinRes.ok || !signinJson.user?.id) {
      res.status(signinRes.status || 401).json({
        error: signinJson.message || 'Invalid credentials.',
      });
      return;
    }

    const dbUser = await findAuthUserById(signinJson.user.id);
    const effectiveStatus = ((dbUser?.status as AccountStatus) || 'active') as AccountStatus;
    if (Boolean(dbUser?.banned) || effectiveStatus === 'inactive') {
      res.status(403).json({ error: 'This account is suspended or inactive. Contact administration.' });
      return;
    }

    const setCookie = signinRes.headers.getSetCookie?.() ?? [];
    if (setCookie.length > 0) {
      res.setHeader('Set-Cookie', setCookie);
    } else {
      const singleCookie = signinRes.headers.get('set-cookie');
      if (singleCookie) res.setHeader('Set-Cookie', singleCookie);
    }

    const authBearer = signinRes.headers.get('set-auth-token') || signinJson.token || '';
    if (authBearer) {
      res.setHeader('set-auth-token', authBearer);
    }

    const sanitized = dbUser ? sanitizeAuthUserRecord(dbUser) : null;
    res.json({
      token: authBearer,
      user: {
        id: signinJson.user.id,
        userId: signinJson.user.id,
        email: signinJson.user.email,
        name: sanitized?.name || signinJson.user.name,
        role: sanitized?.role || 'student',
        status: effectiveStatus,
        linkedEntityId: sanitized?.linkedEntityId,
        rejectionReason: sanitized?.rejectionReason,
        registrationMeta: sanitized?.registrationMeta,
        permissions: effectiveStatus === 'active' ? undefined : [],
      },
    });
  });

  // Self-service account view & profile settings (does NOT permit changing role or approval status)
  router.get('/portal/account', requireSession, async (req: AuthenticatedRequest, res) => {
    const dbUser = await findAuthUserById(req.authUser!.userId);
    res.json({
      account: {
        ...req.authUser,
        id: req.authUser!.userId,
        createdAt: dbUser?.createdAt ? new Date(String(dbUser.createdAt)).toISOString() : undefined,
      },
    });
  });

  router.put('/portal/account', requireSession, async (req: AuthenticatedRequest, res) => {
    if (!ensureApprovedAccount(req, res)) return;
    const schema = z.object({
      name: z.string().trim().min(2).max(120),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Valid full name (2-120 characters) is required.' });
      return;
    }
    await updateAuthUserFields(req.authUser!.userId, { name: parsed.data.name });
    await persistDevStore();
    res.json({ ok: true, name: parsed.data.name });
  });

  // ---------------- BINARY FILE SERVING ----------------
  router.get('/files/:id', async (req, res) => {
    const file = await dbCols.binaryFiles.findOne({ id: req.params.id });
    if (!file || !ALLOWED_UPLOAD_MIMES.has(file.mimeType)) {
      res.status(404).json({ error: 'File not found.' });
      return;
    }
    const buffer = Buffer.from(file.base64Data, 'base64');
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Content-Length', String(buffer.length));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    if (req.query.download === '1') {
      const safeName = file.fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
      res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
    }
    res.send(buffer);
  });

  // ---------------- PUBLIC ROUTES ----------------
  router.get('/public/bootstrap', async (_req, res) => {
    const [
      settingsList,
      themesList,
      navigation,
      pages,
      profiles,
      managementMembers,
      teachers,
      programs,
      notices,
      events,
      news,
      gallery,
      documents,
    ] = await Promise.all([
      dbCols.siteSettings.findAll(),
      dbCols.themes.findAll(),
      dbCols.navigation.findAll(),
      dbCols.pages.findAll(),
      dbCols.institutionalProfiles.findAll(),
      dbCols.managementMembers.findAll(),
      dbCols.teachers.findAll(),
      dbCols.programs.findAll(),
      dbCols.announcements.findAll(),
      dbCols.events.findAll(),
      dbCols.news.findAll(),
      dbCols.gallery.findAll(),
      dbCols.documents.findAll(),
    ]);

    const publishedPages = pages
      .filter((p) => isPubliclyVisible(p.status, p.scheduledAt))
      .map((p) => ({
        ...p,
        sections: (p.sections || [])
          .filter((s) => s.visible)
          .sort((a, b) => a.order - b.order),
      }));

    const publishedProfiles = profiles.filter((m) => isPubliclyVisible(m.status));
    const profilesByKey: Record<string, (typeof publishedProfiles)[number]> = {};
    for (const prof of publishedProfiles) {
      profilesByKey[prof.key] = prof;
    }

    const visibleNav = navigation
      .filter((n) => n.visible)
      .sort((a, b) => a.order - b.order)
      .map((item) => ({
        ...item,
        children: item.children
          ? item.children.filter((c) => c.visible).sort((a, b) => a.order - b.order)
          : undefined,
      }));

    res.json({
      settings: settingsList[0]
        ? {
            ...settingsList[0],
            seoDefaults: {
              ...settingsList[0].seoDefaults,
              googleSiteVerification:
                settingsList[0].seoDefaults?.googleSiteVerification ||
                process.env.GOOGLE_SITE_VERIFICATION?.trim() ||
                '',
            },
          }
        : settingsList[0],
      theme: themesList[0] || INITIAL_THEME_SETTINGS,
      navigation: visibleNav,
      pages: publishedPages,
      institutionalProfiles: publishedProfiles,
      profilesByKey,
      managementMembers: managementMembers.filter((m) => m.active).sort((a, b) => a.order - b.order),
      teachers: teachers.filter((t) => t.active && t.status !== 'inactive').sort((a, b) => a.order - b.order),
      programs: programs.filter((p) => p.isPublished).sort((a, b) => a.order - b.order),
      notices: notices
        .filter((n) => isPubliclyVisible(n.status, n.scheduledAt))
        .sort((a, b) => Number(b.isPinned) - Number(a.isPinned) || b.publishedAt.localeCompare(a.publishedAt)),
      events: events
        .filter((e) => isPubliclyVisible(e.status))
        .sort((a, b) => b.eventDate.localeCompare(a.eventDate)),
      news: news
        .filter((n) => isPubliclyVisible(n.status))
        .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)),
      gallery: gallery
        .filter((g) => isPubliclyVisible(g.status))
        .sort((a, b) => a.order - b.order || b.capturedAt.localeCompare(a.capturedAt)),
      documents: documents
        .filter((d) => isPubliclyVisible(d.status))
        .sort((a, b) => a.order - b.order),
    });
  });

  router.get('/public/pages/:slug', async (req, res) => {
    const slug = req.params.slug.replace(/^\/+|\/+$/g, '').toLowerCase() || 'home';
    const wantPreview = req.query.preview === '1';
    let allowDraftPreview = false;

    if (wantPreview) {
      const authUser = await getAuthenticatedUserFromRequest(req);
      if (authUser && ['super_admin', 'admin', 'editor'].includes(authUser.role)) {
        allowDraftPreview = true;
      }
    }

    const page = await dbCols.pages.findOne((p) => p.slug.toLowerCase() === slug);
    if (!page) {
      res.status(404).json({ error: 'Page not found.' });
      return;
    }
    if (!allowDraftPreview && !isPubliclyVisible(page.status, page.scheduledAt)) {
      res.status(404).json({ error: 'Page is not published.' });
      return;
    }
    res.json({
      page: {
        ...page,
        sections: (page.sections || [])
          .filter((s) => allowDraftPreview || s.visible)
          .sort((a, b) => a.order - b.order),
      },
      previewMode: allowDraftPreview,
    });
  });

  router.get('/public/news/:slug', async (req, res) => {
    const item = await dbCols.news.findOne((n) => n.slug === req.params.slug && isPubliclyVisible(n.status));
    if (!item) {
      res.status(404).json({ error: 'Article not found.' });
      return;
    }
    res.json({ item });
  });

  router.get('/public/events/:slug', async (req, res) => {
    const item = await dbCols.events.findOne((e) => e.slug === req.params.slug && isPubliclyVisible(e.status));
    if (!item) {
      res.status(404).json({ error: 'Event not found.' });
      return;
    }
    res.json({ item });
  });

  router.get('/public/documents/:id/export', async (req, res) => {
    const doc = await dbCols.documents.findOne({ id: req.params.id });
    if (!doc || !isPubliclyVisible(doc.status)) {
      res.status(404).json({ error: 'Document not found.' });
      return;
    }
    await dbCols.documents.updateById(doc.id, { downloadCount: (doc.downloadCount || 0) + 1 });

    if (doc.fileUrl && doc.fileUrl.startsWith('/api/files/')) {
      const fileId = doc.fileUrl.replace('/api/files/', '').split('?')[0];
      res.redirect(`/api/files/${fileId}?download=1`);
      return;
    }
    if (doc.fileUrl && /^https?:\/\//i.test(doc.fileUrl)) {
      res.redirect(doc.fileUrl);
      return;
    }

    const profiles = await dbCols.institutionalProfiles.findAll();
    const map: Record<string, { dataBn: Record<string, unknown>; dataEn: Record<string, unknown> }> = {};
    for (const p of profiles) map[p.key] = { dataBn: p.dataBn, dataEn: p.dataEn };

    const text = buildHandbookExportText(doc, map);
    const safeName = (doc.fileName || `${doc.id}.txt`).replace(/[^a-zA-Z0-9._-]/g, '_').replace(/\.pdf$/i, '.txt');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
    res.send(text);
  });

  router.get('/public/results/options', async (_req, res) => {
    const [examinations, sessions, classes] = await Promise.all([
      dbCols.examinations.findAll(),
      dbCols.academicSessions.findAll(),
      dbCols.classes.findAll(),
    ]);
    res.json({
      examinations: examinations
        .filter((exam) => exam.status === 'published')
        .map((exam) => ({
          id: exam.id,
          title: exam.title,
          titleBn: exam.titleBn,
          titleAr: exam.titleAr,
          examType: exam.examType,
          sessionId: exam.sessionId,
          classId: exam.classId,
        })),
      sessions,
      classes: classes.filter((item) => item.active !== false),
    });
  });

  router.post('/public/results/search', async (req, res) => {
    const ip = String(req.ip || req.socket.remoteAddress || 'unknown');
    const now = Date.now();
    const hit = publicResultSearchHits.get(ip);
    if (!hit || hit.resetAt <= now) {
      publicResultSearchHits.set(ip, { count: 1, resetAt: now + 10 * 60 * 1000 });
    } else if (hit.count >= 30) {
      res.status(429).json({ error: 'Too many result searches. Please try again later.' });
      return;
    } else {
      hit.count += 1;
    }

    const schema = z.object({
      examId: z.string().trim().min(1).max(80),
      rollNumber: z.string().trim().min(1).max(30),
      registrationNumber: z.string().trim().max(40).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please provide a valid examination and roll number.' });
      return;
    }

    const exam = await dbCols.examinations.findOne({ id: parsed.data.examId });
    if (!exam || exam.status !== 'published') {
      res.status(404).json({ error: 'No matching published result was found.' });
      return;
    }

    const student = (await dbCols.students.findMany((item) => item.rollNumber === parsed.data.rollNumber && item.classId === exam.classId))
      .find((item) =>
        item.status === 'active' &&
        (!parsed.data.registrationNumber || item.registrationNumber === parsed.data.registrationNumber)
      );
    if (!student) {
      res.status(404).json({ error: 'No matching published result was found.' });
      return;
    }

    const [session, classItem, subjects, marks] = await Promise.all([
      dbCols.academicSessions.findOne({ id: exam.sessionId }),
      dbCols.classes.findOne({ id: exam.classId }),
      dbCols.subjects.findMany((item) => item.classId === exam.classId),
      dbCols.marks.findMany((item) => item.examId === exam.id && item.studentId === student.id),
    ]);
    const publishedMarks = marks.filter((item) => item.status === 'published' || (!item.status && exam.status === 'published'));
    if (publishedMarks.length === 0) {
      res.status(404).json({ error: 'No matching published result was found.' });
      return;
    }

    const subjectMap = new Map(subjects.map((subject) => [subject.id, subject]));
    const subjectResults = publishedMarks.map((mark) => {
      const subject = subjectMap.get(mark.subjectId);
      return {
        code: subject?.code || '',
        name: subject?.name || '',
        nameBn: subject?.nameBn || '',
        obtainedMarks: mark.absent ? null : mark.obtainedMarks,
        fullMarks: mark.fullMarks,
        grade: mark.absent ? 'Absent' : mark.grade,
        gpa: mark.absent ? null : mark.gpa,
      };
    });
    const totalFullMarks = publishedMarks.reduce((sum, mark) => sum + mark.fullMarks, 0);
    const totalObtained = publishedMarks.reduce((sum, mark) => sum + (mark.absent ? 0 : mark.obtainedMarks), 0);
    const averageGpa = publishedMarks.length
      ? publishedMarks
          .filter((mark) => !mark.absent)
          .reduce((sum, mark) => sum + mark.gpa, 0) / Math.max(1, publishedMarks.filter((mark) => !mark.absent).length)
      : 0;

    res.json({
      result: {
        studentName: student.name,
        studentNameBn: student.nameBn,
        rollNumber: student.rollNumber,
        registrationNumber: student.registrationNumber,
        studentCode: student.studentCode,
        className: classItem?.name || exam.classId,
        classNameBn: classItem?.nameBn || exam.classId,
        sessionName: session?.name || '',
        examTitle: exam.title,
        examTitleBn: exam.titleBn,
        examType: exam.examType || '',
        publicationAt: exam.publicationAt || exam.examDate,
        subjects: subjectResults,
        totalFullMarks,
        totalObtained,
        percentage: totalFullMarks ? Number(((totalObtained / totalFullMarks) * 100).toFixed(2)) : 0,
        gpa: Number(averageGpa.toFixed(2)),
        overallResult: publishedMarks.some((mark) => !mark.absent && mark.obtainedMarks < mark.fullMarks * 0.33) ? 'Fail' : 'Pass',
      },
    });
  });

  const admissionSchema = z.object({
    applicantName: z.string().trim().min(2).max(120),
    applicantNameBn: z.string().trim().max(120).optional().default(''),
    dateOfBirth: z.string().trim().min(4).max(30),
    gender: z.enum(['male', 'female']),
    programId: z.string().trim().min(2).max(60),
    previousSchool: z.string().trim().max(140).optional().default(''),
    guardianName: z.string().trim().min(2).max(120),
    guardianRelation: z.string().trim().min(2).max(60),
    guardianPhone: z.string().trim().min(6).max(30),
    guardianEmail: z.string().trim().email().optional().or(z.literal('')),
    address: z.string().trim().min(5).max(300),
    statement: z.string().trim().max(800).optional().default(''),
  });

  router.post('/public/admissions', async (req, res) => {
    const parsed = admissionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please complete all required admission fields accurately.' });
      return;
    }
    const existingCount = await dbCols.admissions.count();
    const now = new Date().toISOString();
    const trackingId = `MAEM-ADM-${new Date().getFullYear()}${String(existingCount + 1).padStart(3, '0')}`;
    const record = {
      id: `adm-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      trackingId,
      ...parsed.data,
      guardianEmail: parsed.data.guardianEmail || undefined,
      status: 'pending' as const,
      submittedAt: now,
      updatedAt: now,
    };
    await dbCols.admissions.insertOne(record);
    res.status(201).json({
      trackingId: record.trackingId,
      status: record.status,
      submittedAt: record.submittedAt,
    });
  });

  router.get('/public/admissions/track/:trackingId', async (req, res) => {
    const trackingId = req.params.trackingId.trim().toUpperCase();
    const found = await dbCols.admissions.findOne((a) => a.trackingId.toUpperCase() === trackingId);
    if (!found) {
      res.status(404).json({ error: 'No admission application found with this tracking ID.' });
      return;
    }
    const program = await dbCols.programs.findOne({ id: found.programId });
    res.json({
      trackingId: found.trackingId,
      applicantName: found.applicantName,
      applicantNameBn: found.applicantNameBn,
      programTitle: program?.title ?? { bn: found.programId, en: found.programId },
      status: found.status,
      reviewNotes: found.reviewNotes || '',
      submittedAt: found.submittedAt,
      updatedAt: found.updatedAt,
    });
  });

  const contactSchema = z.object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().email().max(120),
    phone: z.string().trim().max(30).optional().default(''),
    subject: z.string().trim().min(2).max(140),
    message: z.string().trim().min(5).max(1500),
  });

  router.post('/public/contact', async (req, res) => {
    const parsed = contactSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please fill out your name, email, subject, and message.' });
      return;
    }
    await dbCols.inquiries.insertOne({
      id: `inq-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      ...parsed.data,
      createdAt: new Date().toISOString(),
      status: 'new',
    });
    res.status(201).json({ ok: true });
  });

  // ---------------- ADMIN & SUPER ADMIN CMS ROUTES ----------------
  const adminRouter = express.Router();
  adminRouter.use(requireSession, requireRoles(['super_admin', 'admin', 'editor']));

  adminRouter.get('/workspace', async (req: AuthenticatedRequest, res) => {
    const [
      settingsList,
      themesList,
      pages,
      navigation,
      media,
      documents,
      institutionalProfiles,
      managementMembers,
      teachers,
      announcements,
      events,
      news,
      gallery,
      programs,
      verificationItems,
      revisions,
      roles,
      rawUsers,
      auditLogs,
      students,
      guardians,
      academicSessions,
      classes,
      sections,
      subjects,
      attendance,
      examinations,
      marks,
      gradingPolicies,
      assignments,
      fees,
      leaves,
      communications,
      admissions,
      inquiries,
    ] = await Promise.all([
      dbCols.siteSettings.findAll(),
      dbCols.themes.findAll(),
      dbCols.pages.findAll(),
      dbCols.navigation.findAll(),
      dbCols.media.findAll(),
      dbCols.documents.findAll(),
      dbCols.institutionalProfiles.findAll(),
      dbCols.managementMembers.findAll(),
      dbCols.teachers.findAll(),
      dbCols.announcements.findAll(),
      dbCols.events.findAll(),
      dbCols.news.findAll(),
      dbCols.gallery.findAll(),
      dbCols.programs.findAll(),
      dbCols.verificationItems.findAll(),
      dbCols.revisions.findAll(),
      dbCols.roles.findAll(),
      listAllAuthUsers(),
      dbCols.auditLogs.findAll(),
      dbCols.students.findAll(),
      dbCols.guardians.findAll(),
      dbCols.academicSessions.findAll(),
      dbCols.classes.findAll(),
      dbCols.sections.findAll(),
      dbCols.subjects.findAll(),
      dbCols.attendance.findAll(),
      dbCols.examinations.findAll(),
      dbCols.marks.findAll(),
      dbCols.gradingPolicies.findAll(),
      dbCols.assignments.findAll(),
      dbCols.fees.findAll(),
      dbCols.leaves.findAll(),
      dbCols.communications.findAll(),
      dbCols.admissions.findAll(),
      dbCols.inquiries.findAll(),
    ]);

    const canManageUsers = hasPermission(req.authUser!, 'users:manage');
    const canReadAudit = hasPermission(req.authUser!, 'audit:read');

    res.json({
      persistenceMode: getPersistenceMode(),
      imgbbConfigured: Boolean(process.env.IMGBB_API_KEY && process.env.IMGBB_API_KEY.trim().length > 0),
      settings: settingsList[0],
      theme: themesList[0] || INITIAL_THEME_SETTINGS,
      pages: pages.sort((a, b) => Number(b.isSystemPage) - Number(a.isSystemPage) || a.slug.localeCompare(b.slug)),
      navigation: navigation.sort((a, b) => a.order - b.order),
      media: media.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      documents: documents.sort((a, b) => a.order - b.order),
      institutionalProfiles,
      managementMembers: managementMembers.sort((a, b) => a.order - b.order),
      teachers: teachers.sort((a, b) => a.order - b.order),
      notices: announcements.sort((a, b) => Number(b.isPinned) - Number(a.isPinned) || b.publishedAt.localeCompare(a.publishedAt)),
      events: events.sort((a, b) => b.eventDate.localeCompare(a.eventDate)),
      news: news.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)),
      gallery: gallery.sort((a, b) => a.order - b.order || b.capturedAt.localeCompare(a.capturedAt)),
      programs: programs.sort((a, b) => a.order - b.order),
      verificationItems,
      revisions: revisions.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 80),
      roles: roles.length ? roles : DEFAULT_ROLE_DEFINITIONS,
      users: canManageUsers ? rawUsers.map(sanitizeAuthUserRecord) : [],
      auditLogs: canReadAudit ? auditLogs.sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, 150) : [],
      students,
      guardians,
      academicSessions,
      classes: classes.sort((a, b) => a.order - b.order),
      sections,
      subjects,
      attendance,
      examinations,
      marks,
      admissions,
      inquiries,
    });
  });

  // 1. Website Identity & Global Metadata
  adminRouter.put('/settings', requirePermission('cms:identity'), async (req: AuthenticatedRequest, res) => {
    const existing = (await dbCols.siteSettings.findAll())[0];
    if (!existing) {
      res.status(404).json({ error: 'Site settings not initialized.' });
      return;
    }
    const patch = (await sanitizeUnknownStringsDeep(req.body)) as Partial<SiteSettings>;
    delete (patch as { id?: string }).id;
    const updated: SiteSettings = {
      ...existing,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    await createRevisionSnapshot({
      entityType: 'settings',
      entityId: existing.id,
      summary: 'Before updating Website Identity & Metadata',
      snapshot: existing,
      createdBy: req.authUser!.userId,
      createdByName: req.authUser!.name,
    });
    await dbCols.siteSettings.upsertByKey('id', updated);
    await recordAuditLog({
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'UPDATE_SITE_IDENTITY',
      targetType: 'site_settings',
      targetId: updated.id,
      details: 'Updated institutional website identity, logos, or contact metadata.',
    });
    res.json({ settings: updated });
  });

  // 2. Theme Studio
  const hexSchema = z.string().regex(/^#[0-9A-Fa-f]{6}$/);
  const paletteSchema = z.object({
    canvas: hexSchema,
    surface: hexSchema,
    sage: hexSchema.optional().default('#E7EFE8'),
    text: hexSchema,
    mutedText: hexSchema,
    border: hexSchema,
    primary: hexSchema,
    primaryDark: hexSchema,
    secondary: hexSchema.optional().default('#287A5A'),
    highlight: hexSchema,
    accent: hexSchema,
  });

  const themeSchema = z.object({
    activePresetName: z.string().trim().min(1).max(80).optional(),
    mode: z.enum(['light', 'dark']),
    light: paletteSchema,
    dark: paletteSchema,
    typography: z.object({
      banglaFont: z.enum(['Hind Siliguri', 'Noto Sans Bengali']),
      englishFont: z.enum(['Poppins', 'Inter']),
      arabicFont: z.enum(['Noto Naskh Arabic', 'Amiri']).optional().default('Noto Naskh Arabic'),
      editorialFont: z.enum(['Cormorant Garamond', 'Georgia']),
      baseSizePx: z.number().min(14).max(20),
      headingScale: z.number().min(0.85).max(1.25),
    }),
    buttonStyle: z.enum(['sharp', 'subtle', 'pill']),
    surfaceRadiusPx: z.number().min(0).max(24),
  });

  adminRouter.put('/theme', requirePermission('cms:theme'), async (req: AuthenticatedRequest, res) => {
    const parsed = themeSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid theme configuration. Ensure valid 6-digit hex colors.' });
      return;
    }
    const existing = (await dbCols.themes.findAll())[0] || INITIAL_THEME_SETTINGS;
    await createRevisionSnapshot({
      entityType: 'theme',
      entityId: existing.id,
      summary: `Before theme update (${parsed.data.activePresetName || existing.activePresetName})`,
      snapshot: existing,
      createdBy: req.authUser!.userId,
      createdByName: req.authUser!.name,
    });
    const updated: ThemeSettings = {
      ...existing,
      ...parsed.data,
      light: { ...INITIAL_THEME_SETTINGS.light, ...parsed.data.light },
      dark: { ...INITIAL_THEME_SETTINGS.dark, ...parsed.data.dark },
      activePresetName: parsed.data.activePresetName || existing.activePresetName,
      updatedAt: new Date().toISOString(),
    };
    await dbCols.themes.upsertByKey('id', updated);
    await recordAuditLog({
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'UPDATE_THEME',
      targetType: 'theme',
      targetId: updated.id,
      details: `Updated theme preset "${updated.activePresetName}" (${updated.mode} mode)`,
    });
    res.json({ theme: updated });
  });

  adminRouter.post('/theme/reset', requirePermission('cms:theme'), async (req: AuthenticatedRequest, res) => {
    const existing = (await dbCols.themes.findAll())[0] || INITIAL_THEME_SETTINGS;
    await createRevisionSnapshot({
      entityType: 'theme',
      entityId: existing.id,
      summary: 'Before resetting theme to institutional defaults',
      snapshot: existing,
      createdBy: req.authUser!.userId,
      createdByName: req.authUser!.name,
    });
    const resetTheme: ThemeSettings = {
      ...INITIAL_THEME_SETTINGS,
      updatedAt: new Date().toISOString(),
    };
    await dbCols.themes.upsertByKey('id', resetTheme);
    await recordAuditLog({
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'RESET_THEME',
      targetType: 'theme',
      targetId: resetTheme.id,
      details: 'Reset theme colors & typography to Maizbhandar Institutional Classic defaults.',
    });
    res.json({ theme: resetTheme });
  });

  // 3. Navigation Manager
  const navChildSchema = z.object({
    id: z.string().min(1),
    label: bilingualSchema,
    href: z.string().trim().min(1).max(200),
    isExternal: z.boolean().default(false),
    order: z.number().int().min(0),
    visible: z.boolean().default(true),
  });

  const navItemSchema = z.object({
    id: z.string().min(1),
    location: z.enum(['header', 'footer']),
    groupKey: z.string().optional(),
    label: bilingualSchema,
    href: z.string().trim().min(1).max(200),
    isExternal: z.boolean().default(false),
    order: z.number().int().min(0),
    visible: z.boolean().default(true),
    children: z.array(navChildSchema).optional(),
  });

  adminRouter.put('/navigation', requirePermission('cms:navigation'), async (req: AuthenticatedRequest, res) => {
    const schema = z.object({ items: z.array(navItemSchema).min(1) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid navigation payload.' });
      return;
    }
    const existing = await dbCols.navigation.findAll();
    const incomingIds = new Set(parsed.data.items.map((i) => i.id));
    for (const old of existing) {
      if (!incomingIds.has(old.id)) {
        await dbCols.navigation.deleteById(old.id);
      }
    }
    for (const item of parsed.data.items) {
      await dbCols.navigation.upsertByKey('id', item as NavItemNode);
    }
    await recordAuditLog({
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'UPDATE_NAVIGATION',
      targetType: 'navigation',
      details: `Updated ${parsed.data.items.length} navigation menu nodes.`,
    });
    res.json({ navigation: parsed.data.items });
  });

  // 4. Pages, Sections, Homepage Builder & Revisions
  const sectionSchema = z.object({
    id: z.string().min(1),
    pageId: z.string().optional(),
    order: z.number().int().min(0),
    blockType: z.enum([
      'hero',
      'rich_text',
      'image_gallery',
      'video_embed',
      'cta',
      'statistics',
      'profile_statement',
      'management_directory',
      'teachers_directory',
      'announcements_notices',
      'events_list',
      'downloadable_documents',
      'data_table',
      'sacred_quotes_testimonials',
      'faq_accordion',
      'custom_section',
    ]),
    layoutVariant: z.enum(['default', 'split', 'centered', 'bordered', 'dark']).default('default'),
    visible: z.boolean().default(true),
    backgroundStyle: z.enum(['canvas', 'surface', 'primary', 'accent']).default('canvas'),
    title: bilingualSchema,
    subtitle: bilingualSchema,
    content: z.object({
      bn: z.record(z.string(), z.unknown()),
      en: z.record(z.string(), z.unknown()),
      ar: z.record(z.string(), z.unknown()).optional(),
      arVerified: z.boolean().optional(),
    }),
    imageUrl: z.string().optional(),
    backgroundImageUrl: z.string().optional(),
    ctaPrimary: z.object({ label: bilingualSchema, href: z.string() }).optional(),
    ctaSecondary: z.object({ label: bilingualSchema, href: z.string() }).optional(),
    updatedAt: z.string().optional(),
  });

  const cmsPageSchema = z.object({
    slug: z.string().trim().min(1).max(80),
    title: bilingualSchema,
    subtitle: bilingualSchema.optional().default({ bn: '', en: '' }),
    bannerImageUrl: z.string().optional(),
    status: z.enum(['draft', 'published', 'unpublished']).default('draft'),
    scheduledAt: z.string().optional(),
    showInNav: z.boolean().default(false),
    seo: z
      .object({
        title: bilingualSchema,
        description: bilingualSchema,
        ogImageUrl: z.string().optional(),
      })
      .optional(),
    sections: z.array(sectionSchema).default([]),
  });

  adminRouter.post('/pages', requirePermission('cms:pages'), async (req: AuthenticatedRequest, res) => {
    const parsed = cmsPageSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid page payload.' });
      return;
    }
    if (parsed.data.status !== 'draft' && !hasPermission(req.authUser!, 'cms:publish')) {
      res.status(403).json({ error: 'Publish permission (cms:publish) is required to publish pages directly.' });
      return;
    }

    const cleanSlug = makeSlug(parsed.data.slug);
    const conflict = await dbCols.pages.findOne({ slug: cleanSlug });
    if (conflict) {
      res.status(409).json({ error: `A page with slug "${cleanSlug}" already exists.` });
      return;
    }

    const now = new Date().toISOString();
    const pageId = `page-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
    const sections = await Promise.all(
      parsed.data.sections.map(async (s, i) => ({
        ...s,
        pageId,
        order: i + 1,
        content: (await sanitizeUnknownStringsDeep(s.content)) as SectionData['content'],
        updatedAt: now,
      }))
    );

    const newPage: CmsPage = {
      id: pageId,
      slug: cleanSlug,
      isSystemPage: false,
      pageKind: 'custom',
      title: parsed.data.title,
      subtitle: parsed.data.subtitle,
      bannerImageUrl: parsed.data.bannerImageUrl,
      status: parsed.data.status,
      scheduledAt: parsed.data.scheduledAt,
      showInNav: parsed.data.showInNav,
      seo: parsed.data.seo || {
        title: parsed.data.title,
        description: parsed.data.subtitle,
      },
      sections,
      createdAt: now,
      updatedAt: now,
    };
    await dbCols.pages.insertOne(newPage);
    await recordAuditLog({
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'CREATE_CMS_PAGE',
      targetType: 'page',
      targetId: newPage.id,
      details: `Created custom page /${newPage.slug} (${newPage.status})`,
    });
    res.status(201).json({ page: newPage });
  });

  adminRouter.put('/pages/:id', requirePermission('cms:pages'), async (req: AuthenticatedRequest, res) => {
    const existing = await dbCols.pages.findOne({ id: req.params.id });
    if (!existing) {
      res.status(404).json({ error: 'Page not found.' });
      return;
    }
    const parsed = cmsPageSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid page update payload.' });
      return;
    }

    const nextStatus = parsed.data.status ?? existing.status;
    if (nextStatus !== existing.status && !hasPermission(req.authUser!, 'cms:publish')) {
      res.status(403).json({ error: 'Publish permission (cms:publish) is required to publish or unpublish pages.' });
      return;
    }

    let nextSlug = existing.slug;
    if (parsed.data.slug && !existing.isSystemPage) {
      const candidate = makeSlug(parsed.data.slug);
      const conflict = await dbCols.pages.findOne((p) => p.slug === candidate && p.id !== existing.id);
      if (conflict) {
        res.status(409).json({ error: `Slug "${candidate}" is already used by another page.` });
        return;
      }
      nextSlug = candidate;
    }

    const now = new Date().toISOString();
    await createRevisionSnapshot({
      entityType: 'page',
      entityId: existing.id,
      summary: `Before updating /${existing.slug}`,
      snapshot: existing,
      createdBy: req.authUser!.userId,
      createdByName: req.authUser!.name,
    });

    const nextSections = parsed.data.sections
      ? await Promise.all(
          parsed.data.sections.map(async (s, idx) => ({
            ...s,
            pageId: existing.id,
            order: idx + 1,
            content: (await sanitizeUnknownStringsDeep(s.content)) as SectionData['content'],
            updatedAt: now,
          }))
        )
      : existing.sections;

    const updated = await dbCols.pages.updateById(existing.id, {
      ...parsed.data,
      slug: nextSlug,
      sections: nextSections,
      updatedAt: now,
    });

    await recordAuditLog({
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'UPDATE_CMS_PAGE',
      targetType: 'page',
      targetId: existing.id,
      details: `Updated page /${nextSlug} (${nextStatus}, ${nextSections.length} sections)`,
    });

    res.json({ page: updated });
  });

  adminRouter.put('/pages/:id/sections/reorder', requirePermission('cms:pages'), async (req: AuthenticatedRequest, res) => {
    const existing = await dbCols.pages.findOne({ id: req.params.id });
    if (!existing) {
      res.status(404).json({ error: 'Page not found.' });
      return;
    }
    const schema = z.object({ orderedIds: z.array(z.string().min(1)) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'orderedIds array is required.' });
      return;
    }
    const map = new Map(existing.sections.map((s) => [s.id, s]));
    const reordered: SectionData[] = [];
    for (const id of parsed.data.orderedIds) {
      const s = map.get(id);
      if (s) {
        reordered.push({ ...s, order: reordered.length + 1 });
        map.delete(id);
      }
    }
    for (const leftover of map.values()) {
      reordered.push({ ...leftover, order: reordered.length + 1 });
    }
    const updated = await dbCols.pages.updateById(existing.id, {
      sections: reordered,
      updatedAt: new Date().toISOString(),
    });
    res.json({ page: updated });
  });

  adminRouter.post('/pages/:id/duplicate', requirePermission('cms:pages'), async (req: AuthenticatedRequest, res) => {
    const source = await dbCols.pages.findOne({ id: req.params.id });
    if (!source) {
      res.status(404).json({ error: 'Page not found.' });
      return;
    }
    const now = new Date().toISOString();
    const newId = `page-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
    const newSlug = `${source.slug}-copy-${Date.now().toString().slice(-4)}`;
    const copy: CmsPage = {
      ...source,
      id: newId,
      slug: newSlug,
      isSystemPage: false,
      pageKind: 'custom',
      status: source.status,
      title: {
        bn: `${source.title.bn} (অনুলিপি)`,
        en: `${source.title.en} (Copy)`,
      },
      sections: source.sections.map((s, idx) => ({
        ...s,
        id: `sec-${Date.now()}-${idx}`,
        pageId: newId,
        updatedAt: now,
      })),
      createdAt: now,
      updatedAt: now,
    };
    await dbCols.pages.insertOne(copy);
    res.status(201).json({ page: copy });
  });

  adminRouter.delete('/pages/:id', requirePermission('cms:pages'), async (req: AuthenticatedRequest, res) => {
    const existing = await dbCols.pages.findOne({ id: req.params.id });
    if (!existing) {
      res.status(404).json({ error: 'Page not found.' });
      return;
    }
    if (existing.isSystemPage) {
      res.status(400).json({ error: 'System pages cannot be deleted; you may hide or edit sections instead.' });
      return;
    }
    await dbCols.pages.deleteById(existing.id);
    await recordAuditLog({
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'DELETE_CMS_PAGE',
      targetType: 'page',
      targetId: existing.id,
      details: `Deleted custom page /${existing.slug}`,
    });
    res.json({ ok: true });
  });

  adminRouter.post('/revisions/:id/restore', requirePermission('cms:pages'), async (req: AuthenticatedRequest, res) => {
    const rev = await dbCols.revisions.findOne({ id: req.params.id });
    if (!rev) {
      res.status(404).json({ error: 'Revision snapshot not found.' });
      return;
    }
    if (rev.entityType === 'page') {
      const snap = rev.snapshot as CmsPage;
      await dbCols.pages.upsertByKey('id', { ...snap, updatedAt: new Date().toISOString() });
    } else if (rev.entityType === 'theme') {
      if (!hasPermission(req.authUser!, 'cms:theme')) {
        res.status(403).json({ error: 'Missing cms:theme permission.' });
        return;
      }
      const snap = rev.snapshot as ThemeSettings;
      await dbCols.themes.upsertByKey('id', { ...snap, updatedAt: new Date().toISOString() });
    } else if (rev.entityType === 'settings') {
      if (!hasPermission(req.authUser!, 'cms:identity')) {
        res.status(403).json({ error: 'Missing cms:identity permission.' });
        return;
      }
      const snap = rev.snapshot as SiteSettings;
      await dbCols.siteSettings.upsertByKey('id', { ...snap, updatedAt: new Date().toISOString() });
    } else if (rev.entityType === 'institutional_profile') {
      if (!hasPermission(req.authUser!, 'cms:institutional')) {
        res.status(403).json({ error: 'Missing cms:institutional permission.' });
        return;
      }
      const snap = rev.snapshot as InstitutionalProfileModule;
      await dbCols.institutionalProfiles.upsertByKey('key', {
        ...snap,
        updatedAt: new Date().toISOString(),
      });
    }
    await recordAuditLog({
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'RESTORE_REVISION',
      targetType: rev.entityType,
      targetId: rev.entityId,
      details: `Restored revision "${rev.summary}"`,
    });
    res.json({ ok: true });
  });

  // 5. Institutional Profiles (All 11-page modules, independent BN/EN)
  adminRouter.put('/institutional/:key', requirePermission('cms:institutional'), async (req: AuthenticatedRequest, res) => {
    const existing = await dbCols.institutionalProfiles.findOne({ key: req.params.key as never });
    if (!existing) {
      res.status(404).json({ error: 'Institutional module not found.' });
      return;
    }
    await createRevisionSnapshot({
      entityType: 'institutional_profile',
      entityId: existing.id,
      summary: `Before updating module ${existing.key}`,
      snapshot: existing,
      createdBy: req.authUser!.userId,
      createdByName: req.authUser!.name,
    });
    const cleanBody = (await sanitizeUnknownStringsDeep(req.body)) as Partial<typeof existing>;
    const updated = {
      ...existing,
      ...cleanBody,
      key: existing.key,
      id: existing.id,
      updatedAt: new Date().toISOString(),
    };
    await dbCols.institutionalProfiles.upsertByKey('key', updated);
    await recordAuditLog({
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'UPDATE_INSTITUTIONAL_MODULE',
      targetType: 'institutional_profile',
      targetId: existing.key,
      details: `Updated institutional content module ${existing.key}`,
    });
    res.json({ profile: updated });
  });

  // 6. Management Members CRUD
  adminRouter.post('/management-members', requirePermission('cms:institutional'), async (req: AuthenticatedRequest, res) => {
    const body = req.body as Partial<Record<string, unknown>>;
    const count = await dbCols.managementMembers.count();
    const record = {
      id: `mem-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      boardType: body.boardType === 'managing_committee' ? 'managing_committee' : 'central_board',
      serial: (body.serial as BilingualText) || { bn: String(count + 1), en: String(count + 1).padStart(2, '0') },
      name: (body.name as BilingualText) || { bn: '', en: '' },
      designation: (body.designation as BilingualText) || { bn: '', en: '' },
      phone: (body.phone as BilingualText) || { bn: '—', en: '—' },
      photoUrl: typeof body.photoUrl === 'string' ? body.photoUrl : undefined,
      order: typeof body.order === 'number' ? body.order : count + 1,
      active: body.active !== false,
      hasDiscrepancy: Boolean(body.hasDiscrepancy),
      verificationNote: typeof body.verificationNote === 'string' ? body.verificationNote : undefined,
      updatedAt: new Date().toISOString(),
    } as const;
    await dbCols.managementMembers.insertOne(record);
    await recordAuditLog({
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'CREATE_MANAGEMENT_MEMBER',
      targetType: 'management_member',
      targetId: record.id,
      details: `Added ${record.boardType} member ${record.name.en || record.name.bn}`,
    });
    res.status(201).json({ member: record });
  });

  adminRouter.put('/management-members/:id', requirePermission('cms:institutional'), async (req: AuthenticatedRequest, res) => {
    const updated = await dbCols.managementMembers.updateById(req.params.id, {
      ...(req.body as Record<string, unknown>),
      updatedAt: new Date().toISOString(),
    });
    if (!updated) {
      res.status(404).json({ error: 'Member not found.' });
      return;
    }
    await recordAuditLog({
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'UPDATE_MANAGEMENT_MEMBER',
      targetType: 'management_member',
      targetId: updated.id,
      details: `Updated member ${updated.name.en || updated.name.bn}`,
    });
    res.json({ member: updated });
  });

  adminRouter.delete('/management-members/:id', requirePermission('cms:institutional'), async (req: AuthenticatedRequest, res) => {
    const ok = await dbCols.managementMembers.deleteById(req.params.id);
    if (!ok) {
      res.status(404).json({ error: 'Member not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // 7. Teachers CRUD
  adminRouter.post('/teachers', requirePermission('cms:institutional'), async (req: AuthenticatedRequest, res) => {
    const b = req.body as Record<string, unknown>;
    const count = await dbCols.teachers.count();
    const record = {
      id: `tch-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      serial: (b.serial as BilingualText) || { bn: String(count + 1), en: String(count + 1).padStart(2, '0') },
      employeeId: (b.employeeId as string) || `MAEM-T-${String(count + 1).padStart(2, '0')}`,
      name: (b.name as BilingualText) || { bn: String(b.nameBn || ''), en: String(b.nameEn || '') },
      designation: (b.designation as BilingualText) || { bn: String(b.designationBn || ''), en: String(b.designationEn || '') },
      qualifications: (b.qualifications as BilingualText) || { bn: String(b.qualificationsBn || ''), en: String(b.qualificationsEn || '') },
      phone: (b.phone as BilingualText) || { bn: String(b.phoneBn || ''), en: String(b.phoneEn || '') },
      email: String(b.email || ''),
      photoUrl: typeof b.photoUrl === 'string' ? b.photoUrl : undefined,
      assignedClassIds: Array.isArray(b.assignedClassIds) ? (b.assignedClassIds as string[]) : [],
      assignedSubjectIds: Array.isArray(b.assignedSubjectIds) ? (b.assignedSubjectIds as string[]) : [],
      order: typeof b.order === 'number' ? b.order : count + 1,
      active: b.active !== false,
      status: ((b.status as 'active' | 'on_leave' | 'inactive') || 'active') as 'active' | 'on_leave' | 'inactive',
      hasDiscrepancy: Boolean(b.hasDiscrepancy),
      verificationNote: typeof b.verificationNote === 'string' ? b.verificationNote : undefined,
      updatedAt: new Date().toISOString(),
    };
    await dbCols.teachers.insertOne(record);
    await recordAuditLog({
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'CREATE_TEACHER',
      targetType: 'teacher',
      targetId: record.id,
      details: `Added faculty member ${record.name.en || record.name.bn}`,
    });
    res.status(201).json({ teacher: record });
  });

  adminRouter.put('/teachers/:id', requirePermission('cms:institutional'), async (req: AuthenticatedRequest, res) => {
    const updated = await dbCols.teachers.updateById(req.params.id, {
      ...(req.body as Record<string, unknown>),
      updatedAt: new Date().toISOString(),
    });
    if (!updated) {
      res.status(404).json({ error: 'Teacher not found.' });
      return;
    }
    await recordAuditLog({
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'UPDATE_TEACHER',
      targetType: 'teacher',
      targetId: updated.id,
      details: `Updated faculty member ${updated.name.en || updated.name.bn}`,
    });
    res.json({ teacher: updated });
  });

  adminRouter.delete('/teachers/:id', requirePermission('cms:institutional'), async (req: AuthenticatedRequest, res) => {
    const ok = await dbCols.teachers.deleteById(req.params.id);
    if (!ok) {
      res.status(404).json({ error: 'Teacher not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // 8. Notices, Events, News, Gallery, Documents, Programs CRUD
  adminRouter.post('/notices', requirePermission('cms:institutional'), async (req: AuthenticatedRequest, res) => {
    const n = req.body as Record<string, unknown>;
    const status = (n.status as PublishStatus) || 'published';
    if (status === 'published' && !hasPermission(req.authUser!, 'cms:publish')) {
      res.status(403).json({ error: 'cms:publish permission required to publish notices.' });
      return;
    }
    const created = {
      id: `not-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      title: n.title as BilingualText,
      body: n.body as BilingualText,
      category: (n.category as 'general' | 'academic' | 'exam' | 'admission' | 'urgent') || 'general',
      publishedAt: String(n.publishedAt || new Date().toISOString().slice(0, 10)),
      isPinned: Boolean(n.isPinned),
      isImportantHighlight: Boolean(n.isImportantHighlight),
      status,
      scheduledAt: typeof n.scheduledAt === 'string' ? n.scheduledAt : undefined,
    };
    await dbCols.announcements.insertOne(created);
    res.status(201).json({ item: created });
  });

  adminRouter.put('/notices/:id', requirePermission('cms:institutional'), async (req: AuthenticatedRequest, res) => {
    const updated = await dbCols.announcements.updateById(req.params.id, req.body as Record<string, unknown>);
    if (!updated) {
      res.status(404).json({ error: 'Notice not found.' });
      return;
    }
    res.json({ item: updated });
  });

  adminRouter.delete('/notices/:id', requirePermission('cms:institutional'), async (req, res) => {
    await dbCols.announcements.deleteById(req.params.id);
    res.json({ ok: true });
  });

  adminRouter.post('/events', requirePermission('cms:institutional'), async (req: AuthenticatedRequest, res) => {
    const e = req.body as Record<string, unknown>;
    const created = {
      id: `evt-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      slug: `${makeSlug((e.title as BilingualText)?.en || 'event')}-${Date.now().toString().slice(-4)}`,
      title: e.title as BilingualText,
      summary: e.summary as BilingualText,
      body: e.body as BilingualText,
      location: (e.location as BilingualText) || { bn: 'মাদ্রাসা প্রাঙ্গণ', en: 'Madrasah Campus' },
      eventDate: String(e.eventDate || new Date().toISOString().slice(0, 10)),
      eventTime: String(e.eventTime || '10:00 AM'),
      eventStatus: e.eventStatus === 'past' ? ('past' as const) : ('upcoming' as const),
      imageUrl: String(e.imageUrl || ''),
      status: ((e.status as PublishStatus) || 'published') as PublishStatus,
    };
    await dbCols.events.insertOne(created);
    res.status(201).json({ item: created });
  });

  adminRouter.put('/events/:id', requirePermission('cms:institutional'), async (req, res) => {
    const updated = await dbCols.events.updateById(req.params.id, req.body as Record<string, unknown>);
    if (!updated) {
      res.status(404).json({ error: 'Event not found.' });
      return;
    }
    res.json({ item: updated });
  });

  adminRouter.delete('/events/:id', requirePermission('cms:institutional'), async (req, res) => {
    await dbCols.events.deleteById(req.params.id);
    res.json({ ok: true });
  });

  adminRouter.post('/news', requirePermission('cms:institutional'), async (req: AuthenticatedRequest, res) => {
    const n = req.body as Record<string, unknown>;
    const created = {
      id: `news-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      slug: `${makeSlug((n.title as BilingualText)?.en || 'news')}-${Date.now().toString().slice(-4)}`,
      title: n.title as BilingualText,
      summary: n.summary as BilingualText,
      body: n.body as BilingualText,
      category: (n.category as BilingualText) || { bn: 'সংবাদ', en: 'News' },
      author: req.authUser!.name,
      publishedAt: String(n.publishedAt || new Date().toISOString().slice(0, 10)),
      imageUrl: String(n.imageUrl || ''),
      isFeatured: Boolean(n.isFeatured),
      status: ((n.status as PublishStatus) || 'published') as PublishStatus,
    };
    await dbCols.news.insertOne(created);
    res.status(201).json({ item: created });
  });

  adminRouter.put('/news/:id', requirePermission('cms:institutional'), async (req, res) => {
    const updated = await dbCols.news.updateById(req.params.id, req.body as Record<string, unknown>);
    if (!updated) {
      res.status(404).json({ error: 'News article not found.' });
      return;
    }
    res.json({ item: updated });
  });

  adminRouter.delete('/news/:id', requirePermission('cms:institutional'), async (req, res) => {
    await dbCols.news.deleteById(req.params.id);
    res.json({ ok: true });
  });

  adminRouter.post('/gallery', requirePermission('cms:media'), async (req: AuthenticatedRequest, res) => {
    const g = req.body as Record<string, unknown>;
    const count = await dbCols.gallery.count();
    const created = {
      id: `gal-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      title: g.title as BilingualText,
      caption: g.caption as BilingualText,
      category: ((g.category as 'campus' | 'academics' | 'prayer' | 'events') || 'campus') as 'campus' | 'academics' | 'prayer' | 'events',
      imageUrl: String(g.imageUrl),
      capturedAt: String(g.capturedAt || new Date().toISOString().slice(0, 10)),
      status: ((g.status as PublishStatus) || 'published') as PublishStatus,
      order: typeof g.order === 'number' ? g.order : count + 1,
    };
    await dbCols.gallery.insertOne(created);
    res.status(201).json({ item: created });
  });

  adminRouter.put('/gallery/:id', requirePermission('cms:media'), async (req, res) => {
    const updated = await dbCols.gallery.updateById(req.params.id, req.body as Record<string, unknown>);
    if (!updated) {
      res.status(404).json({ error: 'Gallery item not found.' });
      return;
    }
    res.json({ item: updated });
  });

  adminRouter.delete('/gallery/:id', requirePermission('cms:media'), async (req, res) => {
    await dbCols.gallery.deleteById(req.params.id);
    res.json({ ok: true });
  });

  adminRouter.post('/documents', requirePermission('cms:institutional'), async (req: AuthenticatedRequest, res) => {
    const d = req.body as Record<string, unknown>;
    const count = await dbCols.documents.count();
    const created: DocumentRecord = {
      id: `doc-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      title: d.title as BilingualText,
      description: d.description as BilingualText,
      category: (d.category as DocumentRecord['category']) || 'academic',
      fileUrl: String(d.fileUrl || ''),
      fileName: String(d.fileName || 'institutional-document.pdf'),
      mimeType: String(d.mimeType || 'application/pdf'),
      sizeLabel: String(d.sizeLabel || 'Document'),
      downloadCount: 0,
      status: ((d.status as PublishStatus) || 'published') as PublishStatus,
      order: typeof d.order === 'number' ? d.order : count + 1,
      updatedAt: new Date().toISOString(),
    };
    await dbCols.documents.insertOne(created);
    res.status(201).json({ document: created });
  });

  adminRouter.put('/documents/:id', requirePermission('cms:institutional'), async (req, res) => {
    const updated = await dbCols.documents.updateById(req.params.id, {
      ...(req.body as Record<string, unknown>),
      updatedAt: new Date().toISOString(),
    });
    if (!updated) {
      res.status(404).json({ error: 'Document not found.' });
      return;
    }
    res.json({ document: updated });
  });

  adminRouter.delete('/documents/:id', requirePermission('cms:institutional'), async (req, res) => {
    await dbCols.documents.deleteById(req.params.id);
    res.json({ ok: true });
  });

  adminRouter.post('/programs', requirePermission('cms:institutional'), async (req: AuthenticatedRequest, res) => {
    const p = req.body as Record<string, unknown>;
    const count = await dbCols.programs.count();
    const created = {
      id: `prog-${Date.now()}`,
      slug: makeSlug((p.title as BilingualText)?.en || 'program'),
      title: p.title as BilingualText,
      subtitle: p.subtitle as BilingualText,
      duration: p.duration as BilingualText,
      shift: (p.shift as BilingualText) || { bn: 'সকাল / দিবা শিফ্‌ট', en: 'Morning / Day Shift' },
      description: p.description as BilingualText,
      curriculum: Array.isArray(p.curriculum) ? (p.curriculum as BilingualText[]) : [],
      imageUrl: String(p.imageUrl || ''),
      order: count + 1,
      isPublished: p.isPublished !== false,
    };
    await dbCols.programs.insertOne(created);
    res.status(201).json({ program: created });
  });

  adminRouter.put('/programs/:id', requirePermission('cms:institutional'), async (req, res) => {
    const updated = await dbCols.programs.updateById(req.params.id, req.body as Record<string, unknown>);
    if (!updated) {
      res.status(404).json({ error: 'Academic program not found.' });
      return;
    }
    res.json({ program: updated });
  });

  adminRouter.delete('/programs/:id', requirePermission('cms:institutional'), async (req, res) => {
    await dbCols.programs.deleteById(req.params.id);
    res.json({ ok: true });
  });

  // 9. Media Library (ImgBB or validated MongoDB Binary Storage)
  const uploadSchema = z.object({
    base64Data: z.string().min(8).max(10_000_000),
    mimeType: z.string().trim(),
    fileName: z.string().trim().min(1).max(140),
    titleBn: z.string().trim().max(140).optional().default(''),
    titleEn: z.string().trim().max(140).optional().default(''),
    altBn: z.string().trim().max(240).optional().default(''),
    altEn: z.string().trim().max(240).optional().default(''),
    folder: z.enum(['campus', 'leadership', 'documents', 'branding', 'events', 'general']).default('general'),
  });

  adminRouter.post('/media/upload', requirePermission('cms:media'), async (req: AuthenticatedRequest, res) => {
    const parsed = uploadSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid upload payload.' });
      return;
    }
    const { mimeType, fileName, folder } = parsed.data;
    if (!ALLOWED_UPLOAD_MIMES.has(mimeType)) {
      res.status(400).json({ error: `Unsupported file type "${mimeType}". Allowed: JPG, PNG, WebP, PDF, TXT.` });
      return;
    }

    const cleanBase64 = parsed.data.base64Data.replace(/^data:[^;]+;base64,/, '');
    const buffer = Buffer.from(cleanBase64, 'base64');
    if (buffer.length > 6 * 1024 * 1024) {
      res.status(400).json({ error: 'File exceeds maximum 6 MB limit.' });
      return;
    }

    const isImage = mimeType.startsWith('image/');
    let finalUrl = '';
    let provider: MediaAsset['storageProvider'] = 'mongodb-binary';

    const imgbbKey = process.env.IMGBB_API_KEY?.trim();
    if (isImage && imgbbKey) {
      try {
        const form = new FormData();
        form.append('key', imgbbKey);
        form.append('image', cleanBase64);
        form.append('name', fileName.replace(/\.[^.]+$/, ''));
        const resp = await fetch('https://api.imgbb.com/1/upload', { method: 'POST', body: form });
        const json = (await resp.json()) as { success?: boolean; data?: { url?: string } };
        if (resp.ok && json.success && json.data?.url) {
          finalUrl = json.data.url;
          provider = 'imgbb';
        }
      } catch {
        // Fall through to validated MongoDB binary store
      }
    }

    if (!finalUrl) {
      const fileId = `bin-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
      await dbCols.binaryFiles.insertOne({
        id: fileId,
        fileName,
        mimeType,
        sizeBytes: buffer.length,
        base64Data: cleanBase64,
        createdAt: new Date().toISOString(),
      });
      finalUrl = `/api/files/${fileId}`;
      provider = 'mongodb-binary';
    }
    
    const asset: MediaAsset = {
      id: `med-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      title: {
        bn: parsed.data.titleBn || fileName,
        en: parsed.data.titleEn || fileName,
      },
      alt: {
        bn: parsed.data.altBn || parsed.data.titleBn || fileName,
        en: parsed.data.altEn || parsed.data.titleEn || fileName,
      },
      folder,
      category: isImage ? 'image' : 'document',
      mimeType,
      sizeBytes: buffer.length,
      url: finalUrl,
      storageProvider: provider,
      createdBy: req.authUser!.userId,
      createdAt: new Date().toISOString(),
    };
    await dbCols.media.insertOne(asset);
    await recordAuditLog({
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'UPLOAD_MEDIA',
      targetType: 'media',
      targetId: asset.id,
      details: `Uploaded ${asset.category} (${fileName}) via ${provider}`,
    });
    res.status(201).json({ asset });
  });

  adminRouter.post('/media', requirePermission('cms:media'), async (req: AuthenticatedRequest, res) => {
    const b = req.body as Record<string, unknown>;
    const asset: MediaAsset = {
      id: `med-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      title: (b.title as BilingualText) || { bn: 'মিডিয়া ফাইল', en: 'Media Asset' },
      alt: (b.alt as BilingualText) || { bn: '', en: '' },
      folder: (b.folder as MediaAsset['folder']) || 'general',
      category: b.category === 'document' ? 'document' : 'image',
      mimeType: String(b.mimeType || 'image/jpeg'),
      sizeBytes: Number(b.sizeBytes || 0),
      url: String(b.url || ''),
      storageProvider: 'external-url',
      createdBy: req.authUser!.userId,
      createdAt: new Date().toISOString(),
    };
    if (!asset.url) {
      res.status(400).json({ error: 'Asset URL is required.' });
      return;
    }
    await dbCols.media.insertOne(asset);
    res.status(201).json({ asset });
  });

  adminRouter.put('/media/:id', requirePermission('cms:media'), async (req, res) => {
    const updated = await dbCols.media.updateById(req.params.id, req.body as Record<string, unknown>);
    if (!updated) {
      res.status(404).json({ error: 'Media asset not found.' });
      return;
    }
    res.json({ asset: updated });
  });

  adminRouter.delete('/media/:id', requirePermission('cms:media'), async (req, res) => {
    const existing = await dbCols.media.findOne({ id: req.params.id });
    if (existing?.url.startsWith('/api/files/')) {
      const binId = existing.url.replace('/api/files/', '');
      await dbCols.binaryFiles.deleteById(binId);
    }
    await dbCols.media.deleteById(req.params.id);
    res.json({ ok: true });
  });

  // 10. Verification Queue
  adminRouter.put('/verification/:id', requirePermission('cms:verification'), async (req: AuthenticatedRequest, res) => {
    const schema = z.object({
      status: z.enum(['pending_verification', 'resolved']),
      resolutionNote: z.string().trim().max(500).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid verification update.' });
      return;
    }
    const updated = await dbCols.verificationItems.updateById(req.params.id, {
      status: parsed.data.status,
      resolutionNote: parsed.data.resolutionNote,
      resolvedBy: parsed.data.status === 'resolved' ? req.authUser!.name : undefined,
      resolvedAt: parsed.data.status === 'resolved' ? new Date().toISOString() : undefined,
    });
    if (!updated) {
      res.status(404).json({ error: 'Verification item not found.' });
      return;
    }
    await recordAuditLog({
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: parsed.data.status === 'resolved' ? 'RESOLVE_VERIFICATION' : 'REOPEN_VERIFICATION',
      targetType: 'verification_item',
      targetId: updated.id,
      details: `${updated.issueCode}: ${parsed.data.status}${parsed.data.resolutionNote ? ` (${parsed.data.resolutionNote})` : ''}`,
    });
    res.json({ item: updated });
  });

  // 11. Roles & Better Auth Users RBAC
  adminRouter.put('/roles/:role', requirePermission('roles:manage'), async (req: AuthenticatedRequest, res) => {
    const roleKey = req.params.role as UserRole;
    if (roleKey === 'super_admin') {
      res.status(400).json({ error: 'Super Admin role always retains full wildcard privileges.' });
      return;
    }
    const existing = await dbCols.roles.findOne({ role: roleKey });
    if (!existing) {
      res.status(404).json({ error: 'Role not found.' });
      return;
    }
    const schema = z.object({
      permissions: z.array(z.string()),
      description: z.string().max(400).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid permissions payload.' });
      return;
    }
    const updated = {
      ...existing,
      permissions: parsed.data.permissions.filter((p) => p !== '*') as PermissionKey[],
      description: parsed.data.description ?? existing.description,
      updatedAt: new Date().toISOString(),
    };
    await dbCols.roles.upsertByKey('role', updated);
    await recordAuditLog({
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'UPDATE_ROLE_PERMISSIONS',
      targetType: 'role',
      targetId: roleKey,
      details: `Updated permissions for role ${roleKey}`,
    });
    res.json({ role: updated });
  });

  const createUserSchema = z.object({
    name: z.string().trim().min(2).max(120),
    email: z.string().trim().email().max(120),
    role: z.enum(['super_admin', 'admin', 'editor', 'principal', 'teacher', 'student', 'guardian']),
    password: z.string().min(8).max(128),
    linkedEntityId: z.string().trim().optional(),
    status: z.enum(['pending', 'active']).optional(),
  });

  adminRouter.post('/users', requirePermission('users:manage'), async (req: AuthenticatedRequest, res) => {
    const parsed = createUserSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Valid name, email, role, and password (min 8 chars) are required.' });
      return;
    }
    if (
      (parsed.data.role === 'super_admin' || parsed.data.role === 'principal') &&
      req.authUser!.role !== 'super_admin'
    ) {
      res.status(403).json({ error: 'Only an existing Super Admin may provision a Super Admin or Principal account.' });
      return;
    }

    const emailLower = parsed.data.email.toLowerCase();
    const existing = await findAuthUserByEmail(emailLower);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists. Use update controls to modify role or reset password.' });
      return;
    }

    const auth = await getBetterAuth();
    const signupRes = await auth.api.signUpEmail({
      body: {
        name: parsed.data.name,
        email: emailLower,
        password: parsed.data.password,
      },
      asResponse: true,
    });
    const signupJson = (await signupRes.json()) as { user?: { id: string }; message?: string };
    if (!signupRes.ok || !signupJson.user?.id) {
      res.status(400).json({ error: signupJson.message || 'Unable to create Better Auth user.' });
      return;
    }

    // New Teacher, Principal, and Student accounts remain pending until explicitly approved
    const initialStatus: AccountStatus =
      parsed.data.role === 'teacher' || parsed.data.role === 'principal' || parsed.data.role === 'student'
        ? 'pending'
        : parsed.data.status || 'active';

    await updateAuthUserFields(signupJson.user.id, {
      role: parsed.data.role,
      status: initialStatus,
      banned: false,
      linkedEntityId: parsed.data.linkedEntityId || undefined,
    });
    await persistDevStore();

    await recordAuditLog({
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'PROVISION_USER_ACCOUNT',
      targetType: 'user',
      targetId: signupJson.user.id,
      details: `Provisioned ${parsed.data.role} account for ${emailLower} (status: ${initialStatus})`,
    });

    const created = await findAuthUserById(signupJson.user.id);
    res.status(201).json({ user: created ? sanitizeAuthUserRecord(created) : null });
  });

  adminRouter.put('/users/:id', requirePermission('users:manage'), async (req: AuthenticatedRequest, res) => {
    const target = await findAuthUserById(req.params.id);
    if (!target) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const targetRole = String(target.role || 'student') as UserRole;
    if ((targetRole === 'super_admin' || targetRole === 'principal') && req.authUser!.role !== 'super_admin') {
      res.status(403).json({ error: 'Only a Super Admin can modify a Super Admin or Principal account.' });
      return;
    }

    const schema = z.object({
      name: z.string().trim().min(2).max(120).optional(),
      role: z.enum(['super_admin', 'admin', 'editor', 'principal', 'teacher', 'student', 'guardian']).optional(),
      status: z.enum(['pending', 'active', 'rejected', 'inactive']).optional(),
      linkedEntityId: z.string().optional(),
      customPermissions: z.array(z.string()).optional(),
      newPassword: z.string().min(8).max(128).optional(),
      rejectionReason: z.string().trim().max(400).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid user update payload.' });
      return;
    }

    if (req.params.id === req.authUser!.userId && (parsed.data.role || parsed.data.status)) {
      res.status(403).json({ error: 'You cannot change your own role or approval status.' });
      return;
    }

    if (
      (parsed.data.role === 'super_admin' || parsed.data.role === 'principal') &&
      req.authUser!.role !== 'super_admin'
    ) {
      res.status(403).json({ error: 'Privilege escalation prevented: only Super Admin may assign Super Admin or Principal.' });
      return;
    }

    // Prevent locking out the last active Super Admin
    if (
      targetRole === 'super_admin' &&
      ((parsed.data.role && parsed.data.role !== 'super_admin') ||
        (parsed.data.status && parsed.data.status !== 'active'))
    ) {
      const superCount = await getAuthUserCountByRole('super_admin');
      if (superCount <= 1) {
        res.status(400).json({ error: 'Cannot demote or deactivate the only Super Admin account.' });
        return;
      }
    }

    const patch: Record<string, unknown> = {};
    if (parsed.data.name) patch.name = parsed.data.name;
    if (parsed.data.role) patch.role = parsed.data.role;
    if (parsed.data.status) {
      patch.status = parsed.data.status;
      patch.banned = parsed.data.status === 'inactive';
      if (parsed.data.status === 'active') {
        patch.approvedBy = req.authUser!.userId;
        patch.approvedAt = new Date().toISOString();
        patch.rejectionReason = undefined;
      } else if (parsed.data.status === 'rejected') {
        patch.rejectedBy = req.authUser!.userId;
        patch.rejectedAt = new Date().toISOString();
        if (parsed.data.rejectionReason) patch.rejectionReason = parsed.data.rejectionReason;
      }
    }
    if (parsed.data.linkedEntityId !== undefined) patch.linkedEntityId = parsed.data.linkedEntityId;
    if (parsed.data.customPermissions !== undefined) {
      patch.customPermissions = JSON.stringify(parsed.data.customPermissions);
    }

    await updateAuthUserFields(req.params.id, patch);

    if (parsed.data.newPassword) {
      const hashed = await hashPassword(parsed.data.newPassword);
      const { db } = getMongoContext();
      if (db) {
        await db.collection('accounts').updateOne(
          { userId: req.params.id, providerId: 'credential' },
          { $set: { password: hashed, updatedAt: new Date() } }
        );
      } else {
        const mem = getDevAuthDb();
        const acc = mem.account.find((a) => a.userId === req.params.id && a.providerId === 'credential');
        if (acc) {
          acc.password = hashed;
          acc.updatedAt = new Date();
          await persistDevStore();
        }
      }
    }

    await recordAuditLog({
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'UPDATE_USER_ACCOUNT',
      targetType: 'user',
      targetId: req.params.id,
      details: `Updated user ${target.email} (role: ${parsed.data.role || targetRole}, status: ${parsed.data.status || target.status})`,
    });

    const refreshed = await findAuthUserById(req.params.id);
    res.json({ user: refreshed ? sanitizeAuthUserRecord(refreshed) : null });
  });

  adminRouter.delete('/users/:id', requirePermission('users:manage'), async (req: AuthenticatedRequest, res) => {
    const target = await findAuthUserById(req.params.id);
    if (!target) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const role = String(target.role || 'student') as UserRole;
    if (role === 'super_admin') {
      res.status(403).json({ error: 'Super Admin accounts cannot be deleted.' });
      return;
    }
    if (req.params.id === req.authUser!.userId) {
      res.status(403).json({ error: 'You cannot delete your own account.' });
      return;
    }
    if (target.linkedEntityId) {
      await updateAuthUserFields(req.params.id, {
        status: 'inactive',
        banned: true,
      });
      await persistDevStore();
      await recordAuditLog({
        actorId: req.authUser!.userId,
        actorName: req.authUser!.name,
        actorRole: req.authUser!.role,
        action: 'DEACTIVATE_LINKED_USER',
        targetType: 'user',
        targetId: req.params.id,
        details: `Safely deactivated linked ${role} account ${target.email}`,
      });
      res.json({ ok: true, deactivated: true });
      return;
    }
    const { db } = getMongoContext();
    if (db) {
      await db.collection('sessions').deleteMany({ userId: req.params.id });
      await db.collection('accounts').deleteMany({ userId: req.params.id });
      await db.collection('users').deleteOne({ id: req.params.id });
    } else {
      const mem = getDevAuthDb();
      mem.session = mem.session.filter((row) => String(row.userId) !== req.params.id);
      mem.account = mem.account.filter((row) => String(row.userId) !== req.params.id);
      mem.user = mem.user.filter((row) => String(row.id) !== req.params.id);
      await persistDevStore();
    }
    await recordAuditLog({
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'DELETE_USER_ACCOUNT',
      targetType: 'user',
      targetId: req.params.id,
      details: `Deleted unlinked ${role} account ${target.email}`,
    });
    res.json({ ok: true, deleted: true });
  });

  adminRouter.put('/users/:id/approve', requirePermission('users:manage'), async (req: AuthenticatedRequest, res) => {
    const target = await findAuthUserById(req.params.id);
    if (!target) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (req.params.id === req.authUser!.userId) {
      res.status(403).json({ error: 'Self-approval is not permitted.' });
      return;
    }
    const targetRole = String(target.role || 'student') as UserRole;
    if ((targetRole === 'super_admin' || targetRole === 'principal') && req.authUser!.role !== 'super_admin') {
      res.status(403).json({ error: 'Only Super Admin may approve a Super Admin or Principal account.' });
      return;
    }

    const schema = z.object({
      role: z.enum(['admin', 'editor', 'principal', 'teacher', 'student', 'guardian']).optional(),
      linkedEntityId: z.string().trim().optional(),
      createStudentRecord: z.boolean().optional(),
      enrollClassId: z.string().trim().optional(),
    });
    const parsed = schema.safeParse(req.body || {});
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid approval payload.' });
      return;
    }

    const finalRole = parsed.data.role || targetRole;
    if (finalRole === 'principal' && req.authUser!.role !== 'super_admin') {
      res.status(403).json({ error: 'Only Super Admin may assign Principal role.' });
      return;
    }

    let linkedEntityId = parsed.data.linkedEntityId || (target.linkedEntityId ? String(target.linkedEntityId) : undefined);

    if (finalRole === 'student' && parsed.data.createStudentRecord && !linkedEntityId) {
      const targetClassId =
        parsed.data.enrollClassId ||
        ((target.registrationMeta as Record<string, unknown> | undefined)?.classId as string | undefined) ||
        'cls-ebt5';
      const cls = await dbCols.classes.findOne({ id: targetClassId });
      const sec = await dbCols.sections.findOne({ classId: targetClassId });
      const activeSess = (await dbCols.academicSessions.findOne({ isActive: true }))?.id || 'sess-2026';
      const stuCount = await dbCols.students.count();
      const classStus = await dbCols.students.findMany((s) => s.classId === targetClassId);
      const regMeta = (target.registrationMeta as Record<string, unknown> | undefined) || {};
      const newStudentId = `stu-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
      await dbCols.students.insertOne({
        id: newStudentId,
        studentCode: `MAEM-${new Date().getFullYear()}-${String(stuCount + 1).padStart(3, '0')}`,
        name: String(target.name || ''),
        nameBn: String(target.name || ''),
        gender: 'male',
        dateOfBirth: '2014-01-01',
        classId: cls?.id || targetClassId,
        sectionId: sec?.id || 'sec-ebt5-a',
        sessionId: activeSess,
        rollNumber: String(classStus.length + 1).padStart(2, '0'),
        guardianName: String(regMeta.guardianName || 'Guardian'),
        guardianPhone: String(regMeta.guardianPhone || regMeta.phone || '—'),
        address: String(regMeta.address || 'Fatikchhari, Chattogram'),
        admissionDate: new Date().toISOString().slice(0, 10),
        status: 'active',
      });
      linkedEntityId = newStudentId;
    }

    const now = new Date().toISOString();
    await updateAuthUserFields(req.params.id, {
      role: finalRole,
      status: 'active',
      banned: false,
      linkedEntityId,
      approvedBy: req.authUser!.userId,
      approvedAt: now,
      rejectionReason: '',
    });
    await persistDevStore();

    await recordAuditLog({
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'APPROVE_USER_ACCOUNT',
      targetType: 'user',
      targetId: req.params.id,
      details: `Approved ${finalRole} account for ${target.email}`,
    });

    const refreshed = await findAuthUserById(req.params.id);
    res.json({ user: refreshed ? sanitizeAuthUserRecord(refreshed) : null });
  });

  adminRouter.put('/users/:id/reject', requirePermission('users:manage'), async (req: AuthenticatedRequest, res) => {
    const target = await findAuthUserById(req.params.id);
    if (!target) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (req.params.id === req.authUser!.userId) {
      res.status(403).json({ error: 'Self-rejection is not permitted.' });
      return;
    }
    const targetRole = String(target.role || 'student') as UserRole;
    if ((targetRole === 'super_admin' || targetRole === 'principal') && req.authUser!.role !== 'super_admin') {
      res.status(403).json({ error: 'Only Super Admin may reject a Super Admin or Principal account.' });
      return;
    }

    const schema = z.object({
      reason: z.string().trim().max(400).optional().default('Application was not approved by administration.'),
    });
    const parsed = schema.safeParse(req.body || {});
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid rejection payload.' });
      return;
    }

    const now = new Date().toISOString();
    await updateAuthUserFields(req.params.id, {
      status: 'rejected',
      banned: false,
      rejectedBy: req.authUser!.userId,
      rejectedAt: now,
      rejectionReason: parsed.data.reason,
    });
    await persistDevStore();

    await recordAuditLog({
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'REJECT_USER_ACCOUNT',
      targetType: 'user',
      targetId: req.params.id,
      details: `Rejected ${targetRole} account for ${target.email} (${parsed.data.reason})`,
    });

    const refreshed = await findAuthUserById(req.params.id);
    res.json({ user: refreshed ? sanitizeAuthUserRecord(refreshed) : null });
  });

  // 12. Audit Logs
  adminRouter.get('/audit-logs', requirePermission('audit:read'), async (_req, res) => {
    const logs = await dbCols.auditLogs.findAll();
    res.json({
      auditLogs: logs.sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, 200),
    });
  });

  // 13. Academic & Admissions Management (Preserved & RBAC-Protected)
  const studentSchema = z.object({
    name: z.string().trim().min(2).max(120),
    nameBn: z.string().trim().min(1).max(120),
    gender: z.enum(['male', 'female']),
    dateOfBirth: z.string().trim().min(4).max(30),
    classId: z.string().trim().min(1),
    sectionId: z.string().trim().min(1),
    sessionId: z.string().trim().min(1),
    rollNumber: z.string().trim().min(1).max(20),
    registrationNumber: z.string().trim().max(40).optional(),
    guardianId: z.string().trim().optional(),
    guardianName: z.string().trim().min(2).max(120),
    guardianPhone: z.string().trim().min(6).max(30),
    address: z.string().trim().min(3).max(240),
    status: z.enum(['active', 'graduated', 'transferred', 'inactive']).optional().default('active'),
  });

  adminRouter.post('/students', requirePermission('academics:manage'), async (req: AuthenticatedRequest, res) => {
    const parsed = studentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid student fields.' });
      return;
    }
    const count = await dbCols.students.count();
    const id = `stu-${Date.now()}`;
    const record = {
      id,
      studentCode: `MAEM-${new Date().getFullYear()}-${String(count + 1).padStart(3, '0')}`,
      ...parsed.data,
      admissionDate: new Date().toISOString().slice(0, 10),
    };
    await dbCols.students.insertOne(record);
    if (parsed.data.guardianId) {
      const g = await dbCols.guardians.findOne({ id: parsed.data.guardianId });
      if (g && !g.studentIds.includes(id)) {
        await dbCols.guardians.updateById(g.id, { studentIds: [...g.studentIds, id] });
      }
    }
    await recordAuditLog({
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'CREATE_STUDENT',
      targetType: 'student',
      targetId: id,
      details: `Added student ${record.name} (${record.studentCode})`,
    });
    res.status(201).json({ student: record });
  });

  adminRouter.put('/students/:id', requirePermission('academics:manage'), async (req, res) => {
    const updated = await dbCols.students.updateById(req.params.id, req.body as Record<string, unknown>);
    if (!updated) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }
    res.json({ student: updated });
  });

  adminRouter.put('/students/:id/promote', requirePermission('academics:manage'), async (req: AuthenticatedRequest, res) => {
    const schema = z.object({
      classId: z.string().trim().min(1),
      sectionId: z.string().trim().optional(),
      sessionId: z.string().trim().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid promotion payload.' });
      return;
    }
    const student = await dbCols.students.findOne({ id: req.params.id });
    if (!student) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }
    const targetClass = await dbCols.classes.findOne({ id: parsed.data.classId });
    if (!targetClass) {
      res.status(404).json({ error: 'Target class not found.' });
      return;
    }
    const activeSession = await dbCols.academicSessions.findOne({ isActive: true });
    const updated = await dbCols.students.updateById(student.id, {
      classId: parsed.data.classId,
      sectionId: parsed.data.sectionId || student.sectionId,
      sessionId: parsed.data.sessionId || activeSession?.id || student.sessionId,
    });
    await recordAuditLog({
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'PROMOTE_STUDENT',
      targetType: 'student',
      targetId: student.id,
      details: `Promoted ${student.name} from ${student.classId} to ${parsed.data.classId}`,
    });
    res.json({ student: updated });
  });

  adminRouter.delete('/students/:id', requirePermission('academics:manage'), async (req, res) => {
    const [marks, attendance] = await Promise.all([
      dbCols.marks.findMany((mark) => mark.studentId === req.params.id),
      dbCols.attendance.findMany((record) => record.studentId === req.params.id),
    ]);
    if (marks.length || attendance.length) {
      const updated = await dbCols.students.updateById(req.params.id, { status: 'inactive' });
      if (!updated) {
        res.status(404).json({ error: 'Student not found.' });
        return;
      }
      res.json({ ok: true, deactivated: true });
      return;
    }
    const deleted = await dbCols.students.deleteById(req.params.id);
    if (!deleted) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }
    res.json({ ok: true });
  });

  adminRouter.post('/guardians', requirePermission('academics:manage'), async (req, res) => {
    const b = req.body as Record<string, unknown>;
    const record = {
      id: `grd-${Date.now()}`,
      name: String(b.name || ''),
      nameBn: String(b.nameBn || ''),
      relation: String(b.relation || 'Father'),
      phone: String(b.phone || ''),
      email: String(b.email || ''),
      address: String(b.address || ''),
      studentIds: Array.isArray(b.studentIds) ? (b.studentIds as string[]) : [],
      status: 'active' as const,
    };
    await dbCols.guardians.insertOne(record);
    res.status(201).json({ guardian: record });
  });

  adminRouter.put('/guardians/:id', requirePermission('academics:manage'), async (req, res) => {
    const updated = await dbCols.guardians.updateById(req.params.id, req.body as Record<string, unknown>);
    if (!updated) {
      res.status(404).json({ error: 'Guardian not found.' });
      return;
    }
    res.json({ guardian: updated });
  });

  adminRouter.delete('/guardians/:id', requirePermission('academics:manage'), async (req, res) => {
    const guardian = await dbCols.guardians.findOne({ id: req.params.id });
    if (!guardian) {
      res.status(404).json({ error: 'Guardian not found.' });
      return;
    }
    if (guardian.studentIds.length > 0) {
      await dbCols.guardians.updateById(guardian.id, { status: 'inactive' });
      res.json({ ok: true, deactivated: true });
      return;
    }
    await dbCols.guardians.deleteById(guardian.id);
    res.json({ ok: true });
  });

  adminRouter.post('/classes', requirePermission('academics:manage'), async (req, res) => {
    const b = req.body as Record<string, unknown>;
    const count = await dbCols.classes.count();
    const cls = {
      id: `cls-${Date.now()}`,
      name: String(b.name || ''),
      nameBn: String(b.nameBn || ''),
      nameAr: typeof b.nameAr === 'string' ? b.nameAr : undefined,
      level: String(b.level || 'Day Shift'),
      shift: b.shift === 'morning' ? ('morning' as const) : ('day' as const),
      order: count + 1,
      active: b.active !== false,
      classTeacherId: typeof b.classTeacherId === 'string' ? b.classTeacherId : undefined,
      academicSessionId: typeof b.academicSessionId === 'string' ? b.academicSessionId : undefined,
    };
    await dbCols.classes.insertOne(cls);
    await dbCols.sections.insertOne({
      id: `sec-${Date.now()}`,
      classId: cls.id,
      name: 'Section A',
      capacity: 40,
    });
    res.status(201).json({ classItem: cls });
  });

  adminRouter.put('/classes/:id', requirePermission('academics:manage'), async (req, res) => {
    const updated = await dbCols.classes.updateById(req.params.id, req.body as Record<string, unknown>);
    if (!updated) {
      res.status(404).json({ error: 'Class not found.' });
      return;
    }
    res.json({ classItem: updated });
  });

  adminRouter.delete('/classes/:id', requirePermission('academics:manage'), async (req, res) => {
    const students = await dbCols.students.findMany((student) => student.classId === req.params.id);
    if (students.length > 0) {
      res.status(409).json({ error: 'This class has enrolled students. Promote or transfer them before deletion.' });
      return;
    }
    const deleted = await dbCols.classes.deleteById(req.params.id);
    if (!deleted) {
      res.status(404).json({ error: 'Class not found.' });
      return;
    }
    res.json({ ok: true });
  });

  adminRouter.post('/sections', requirePermission('academics:manage'), async (req, res) => {
    const b = req.body as Record<string, unknown>;
    const section = {
      id: `sec-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      classId: String(b.classId || ''),
      name: String(b.name || 'Section A'),
      capacity: Number(b.capacity || 40),
    };
    await dbCols.sections.insertOne(section);
    res.status(201).json({ section });
  });

  adminRouter.put('/sections/:id', requirePermission('academics:manage'), async (req, res) => {
    const updated = await dbCols.sections.updateById(req.params.id, req.body as Record<string, unknown>);
    if (!updated) {
      res.status(404).json({ error: 'Section not found.' });
      return;
    }
    res.json({ section: updated });
  });

  adminRouter.delete('/sections/:id', requirePermission('academics:manage'), async (req, res) => {
    const students = await dbCols.students.findMany((student) => student.sectionId === req.params.id);
    if (students.length > 0) {
      res.status(409).json({ error: 'This section has enrolled students.' });
      return;
    }
    await dbCols.sections.deleteById(req.params.id);
    res.json({ ok: true });
  });

  adminRouter.post('/subjects', requirePermission('academics:manage'), async (req, res) => {
    const b = req.body as Record<string, unknown>;
    const sub = {
      id: `sub-${Date.now()}`,
      code: String(b.code || ''),
      name: String(b.name || ''),
      nameBn: String(b.nameBn || ''),
      nameAr: typeof b.nameAr === 'string' ? b.nameAr : undefined,
      classId: String(b.classId || ''),
      teacherId: typeof b.teacherId === 'string' ? b.teacherId : undefined,
      fullMarks: Number(b.fullMarks || 100),
      passMarks: Number(b.passMarks || 33),
      type: b.type === 'optional' ? ('optional' as const) : ('compulsory' as const),
      active: b.active !== false,
    };
    await dbCols.subjects.insertOne(sub);
    res.status(201).json({ subject: sub });
  });

  adminRouter.put('/subjects/:id', requirePermission('academics:manage'), async (req, res) => {
    const updated = await dbCols.subjects.updateById(req.params.id, req.body as Record<string, unknown>);
    if (!updated) {
      res.status(404).json({ error: 'Subject not found.' });
      return;
    }
    res.json({ subject: updated });
  });

  adminRouter.delete('/subjects/:id', requirePermission('academics:manage'), async (req, res) => {
    const linkedMarks = await dbCols.marks.findMany((mark) => mark.subjectId === req.params.id);
    if (linkedMarks.length > 0) {
      const updated = await dbCols.subjects.updateById(req.params.id, { active: false });
      if (!updated) {
        res.status(404).json({ error: 'Subject not found.' });
        return;
      }
      res.json({ ok: true, deactivated: true });
      return;
    }
    const deleted = await dbCols.subjects.deleteById(req.params.id);
    if (!deleted) {
      res.status(404).json({ error: 'Subject not found.' });
      return;
    }
    res.json({ ok: true });
  });

  adminRouter.post('/sessions', requirePermission('academics:manage'), async (req, res) => {
    const b = req.body as Record<string, unknown>;
    const item = {
      id: `sess-${Date.now()}`,
      name: String(b.name || ''),
      year: String(b.year || ''),
      startDate: String(b.startDate || ''),
      endDate: String(b.endDate || ''),
      isActive: false,
    };
    await dbCols.academicSessions.insertOne(item);
    res.status(201).json({ session: item });
  });

  adminRouter.put('/sessions/:id/activate', requirePermission('academics:manage'), async (req, res) => {
    const sessions = await dbCols.academicSessions.findAll();
    const target = sessions.find((s) => s.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Session not found.' });
      return;
    }
    for (const s of sessions) {
      await dbCols.academicSessions.updateById(s.id, { isActive: s.id === req.params.id });
    }
    res.json({ ok: true });
  });

  const gradingPolicySchema = z.object({
    name: z.string().trim().min(2).max(120),
    nameBn: z.string().trim().max(120).optional().default(''),
    classIds: z.array(z.string().trim().min(1)).optional().default([]),
    examTypes: z.array(z.string().trim().min(1)).optional().default([]),
    passPercent: z.number().min(0).max(100).default(33),
    active: z.boolean().optional().default(true),
    rules: z.array(z.object({
      minPercent: z.number().min(0).max(100),
      maxPercent: z.number().min(0).max(100),
      grade: z.string().trim().min(1).max(20),
      gpa: z.number().min(0).max(10),
    })).min(1),
  });

  adminRouter.post('/assignments', requirePermission('academics:manage'), async (req: AuthenticatedRequest, res) => {
    const b = req.body as Record<string, unknown>;
    const record = {
      id: `asg-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      title: (b.title as BilingualText) || { bn: String(b.titleBn || ''), en: String(b.titleEn || '') },
      description: (b.description as BilingualText) || { bn: String(b.descriptionBn || ''), en: String(b.descriptionEn || '') },
      classId: String(b.classId || ''),
      subjectId: String(b.subjectId || ''),
      teacherId: String(b.teacherId || req.authUser!.userId),
      dueDate: String(b.dueDate || ''),
      sessionId: typeof b.sessionId === 'string' ? b.sessionId : undefined,
      sectionId: typeof b.sectionId === 'string' ? b.sectionId : undefined,
      instructions: (b.instructions as BilingualText) || undefined,
      attachmentUrl: typeof b.attachmentUrl === 'string' ? b.attachmentUrl : undefined,
      submissions: [],
      status: b.status === 'closed' ? ('closed' as const) : b.status === 'draft' ? ('draft' as const) : ('published' as const),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await dbCols.assignments.insertOne(record);
    res.status(201).json({ assignment: record });
  });
  adminRouter.put('/assignments/:id', requirePermission('academics:manage'), async (req, res) => {
    const updated = await dbCols.assignments.updateById(req.params.id, { ...(req.body as Record<string, unknown>), updatedAt: new Date().toISOString() });
    if (!updated) return void res.status(404).json({ error: 'Assignment not found.' });
    res.json({ assignment: updated });
  });
  adminRouter.delete('/assignments/:id', requirePermission('academics:manage'), async (req, res) => {
    const deleted = await dbCols.assignments.deleteById(req.params.id);
    res.json({ ok: deleted });
  });

  adminRouter.post('/fees', requirePermission('academics:manage'), async (req, res) => {
    const b = req.body as Record<string, unknown>;
    const amount = Number(b.amount || 0);
    const paidAmount = Number(b.paidAmount || 0);
    const record = {
      id: `fee-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      studentId: String(b.studentId || ''),
      category: (b.category as BilingualText) || { bn: String(b.categoryBn || 'বেতন'), en: String(b.categoryEn || 'Tuition') },
      amount,
      paidAmount,
      dueDate: String(b.dueDate || ''),
      status: paidAmount >= amount && amount > 0 ? ('paid' as const) : paidAmount > 0 ? ('partial' as const) : ('due' as const),
      note: typeof b.note === 'string' ? b.note : undefined,
      updatedAt: new Date().toISOString(),
    };
    await dbCols.fees.insertOne(record);
    res.status(201).json({ fee: record });
  });
  adminRouter.put('/fees/:id', requirePermission('academics:manage'), async (req, res) => {
    const updated = await dbCols.fees.updateById(req.params.id, { ...(req.body as Record<string, unknown>), updatedAt: new Date().toISOString() });
    if (!updated) return void res.status(404).json({ error: 'Fee record not found.' });
    res.json({ fee: updated });
  });
  adminRouter.post('/fees/:id/payments', requirePermission('academics:manage'), async (req, res) => {
    const schema = z.object({
      amount: z.number().positive().max(1_000_000),
      method: z.string().trim().min(1).max(60),
      note: z.string().trim().max(300).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return void res.status(400).json({ error: 'Invalid payment entry.' });
    const fee = await dbCols.fees.findOne({ id: req.params.id });
    if (!fee) return void res.status(404).json({ error: 'Fee record not found.' });
    const paidAmount = Math.min(fee.amount, (fee.paidAmount || 0) + parsed.data.amount);
    const paymentHistory = [...(fee.paymentHistory || []), {
      id: `pay-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      amount: parsed.data.amount,
      method: parsed.data.method,
      note: parsed.data.note,
      paidAt: new Date().toISOString(),
    }];
    const status = paidAmount >= fee.amount ? 'paid' : paidAmount > 0 ? 'partial' : 'due';
    const updated = await dbCols.fees.updateById(fee.id, { paidAmount, paymentHistory, status, updatedAt: new Date().toISOString() });
    res.json({ fee: updated });
  });
  adminRouter.delete('/fees/:id', requirePermission('academics:manage'), async (req, res) => {
    await dbCols.fees.deleteById(req.params.id);
    res.json({ ok: true });
  });

  adminRouter.post('/leaves', requirePermission('academics:manage'), async (req: AuthenticatedRequest, res) => {
    const b = req.body as Record<string, unknown>;
    const record = {
      id: `leave-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      requesterId: String(b.requesterId || req.authUser!.userId),
      requesterRole: b.requesterRole === 'teacher' ? ('teacher' as const) : ('student' as const),
      requesterName: typeof b.requesterName === 'string' ? b.requesterName : undefined,
      leaveType: (b.leaveType as BilingualText) || undefined,
      reason: (b.reason as BilingualText) || { bn: String(b.reasonBn || ''), en: String(b.reasonEn || '') },
      startDate: String(b.startDate || ''),
      endDate: String(b.endDate || ''),
      status: 'pending' as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await dbCols.leaves.insertOne(record);
    res.status(201).json({ leave: record });
  });
  adminRouter.put('/leaves/:id', requirePermission('academics:manage'), async (req, res) => {
    const b = req.body as Record<string, unknown>;
    const status = b.status === 'approved' || b.status === 'rejected' ? b.status : 'pending';
    const updated = await dbCols.leaves.updateById(req.params.id, { status, reviewNote: String(b.reviewNote || ''), updatedAt: new Date().toISOString() });
    if (!updated) return void res.status(404).json({ error: 'Leave request not found.' });
    res.json({ leave: updated });
  });
  adminRouter.delete('/leaves/:id', requirePermission('academics:manage'), async (req, res) => {
    await dbCols.leaves.deleteById(req.params.id);
    res.json({ ok: true });
  });

  adminRouter.post('/communications', requirePermission('cms:institutional'), async (req, res) => {
    const b = req.body as Record<string, unknown>;
    const record = {
      id: `msg-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      title: (b.title as BilingualText) || { bn: String(b.titleBn || ''), en: String(b.titleEn || '') },
      body: (b.body as BilingualText) || { bn: String(b.bodyBn || ''), en: String(b.bodyEn || '') },
      audience: (b.audience as 'all' | 'students' | 'teachers' | 'guardians' | 'principal') || 'all',
      recipientIds: Array.isArray(b.recipientIds) ? (b.recipientIds as string[]) : [],
      senderId: req.authUser?.userId,
      readBy: [],
      status: b.status === 'draft' ? ('draft' as const) : ('published' as const),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await dbCols.communications.insertOne(record);
    res.status(201).json({ communication: record });
  });
  adminRouter.put('/communications/:id', requirePermission('cms:institutional'), async (req, res) => {
    const updated = await dbCols.communications.updateById(req.params.id, { ...(req.body as Record<string, unknown>), updatedAt: new Date().toISOString() });
    if (!updated) return void res.status(404).json({ error: 'Communication not found.' });
    res.json({ communication: updated });
  });
  adminRouter.delete('/communications/:id', requirePermission('cms:institutional'), async (req, res) => {
    await dbCols.communications.deleteById(req.params.id);
    res.json({ ok: true });
  });

  adminRouter.post('/grading-policies', requirePermission('academics:manage'), async (req: AuthenticatedRequest, res) => {
    const parsed = gradingPolicySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid grading policy.' });
      return;
    }
    const policy = {
      id: `grade-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      ...parsed.data,
      updatedAt: new Date().toISOString(),
    };
    await dbCols.gradingPolicies.insertOne(policy);
    await recordAuditLog({
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'CREATE_GRADING_POLICY',
      targetType: 'grading_policy',
      targetId: policy.id,
      details: `Created grading policy ${policy.name}`,
    });
    res.status(201).json({ policy });
  });

  adminRouter.put('/grading-policies/:id', requirePermission('academics:manage'), async (req, res) => {
    const parsed = gradingPolicySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid grading policy.' });
      return;
    }
    const updated = await dbCols.gradingPolicies.updateById(req.params.id, {
      ...parsed.data,
      updatedAt: new Date().toISOString(),
    });
    if (!updated) {
      res.status(404).json({ error: 'Grading policy not found.' });
      return;
    }
    res.json({ policy: updated });
  });

  adminRouter.delete('/grading-policies/:id', requirePermission('academics:manage'), async (req, res) => {
    const deleted = await dbCols.gradingPolicies.deleteById(req.params.id);
    if (!deleted) {
      res.status(404).json({ error: 'Grading policy not found.' });
      return;
    }
    res.json({ ok: true });
  });

  adminRouter.put('/sessions/:id', requirePermission('academics:manage'), async (req, res) => {
    const updated = await dbCols.academicSessions.updateById(req.params.id, req.body as Record<string, unknown>);
    if (!updated) {
      res.status(404).json({ error: 'Academic session not found.' });
      return;
    }
    res.json({ session: updated });
  });

  adminRouter.delete('/sessions/:id', requirePermission('academics:manage'), async (req, res) => {
    const session = await dbCols.academicSessions.findOne({ id: req.params.id });
    if (!session) {
      res.status(404).json({ error: 'Academic session not found.' });
      return;
    }
    const linkedStudents = await dbCols.students.findMany((student) => student.sessionId === session.id);
    if (linkedStudents.length > 0) {
      res.status(409).json({ error: 'This academic session has linked student records.' });
      return;
    }
    await dbCols.academicSessions.deleteById(session.id);
    res.json({ ok: true });
  });

  const attendanceBulkSchema = z.object({
    date: z.string().trim().min(8).max(20),
    classId: z.string().trim().min(1),
    sectionId: z.string().trim().min(1),
    records: z.array(
      z.object({
        studentId: z.string().trim().min(1),
        status: z.enum(['present', 'absent', 'late', 'leave']),
        remarks: z.string().trim().max(200).optional(),
      })
    ),
  });

  adminRouter.post('/attendance', requirePermission('academics:manage'), async (req: AuthenticatedRequest, res) => {
    const parsed = attendanceBulkSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid attendance submission.' });
      return;
    }
    const activeSess = (await dbCols.academicSessions.findOne({ isActive: true }))?.id || 'sess-2026';
    const allAtt = await dbCols.attendance.findAll();
    const now = new Date().toISOString();
    for (const row of parsed.data.records) {
      const existing = allAtt.find(
        (a) => a.date === parsed.data.date && a.classId === parsed.data.classId && a.studentId === row.studentId
      );
      if (existing) {
        await dbCols.attendance.updateById(existing.id, {
          status: row.status,
          remarks: row.remarks,
          recordedBy: req.authUser!.userId,
          updatedAt: now,
        });
      } else {
        await dbCols.attendance.insertOne({
          id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          date: parsed.data.date,
          sessionId: activeSess,
          classId: parsed.data.classId,
          sectionId: parsed.data.sectionId,
          studentId: row.studentId,
          status: row.status,
          remarks: row.remarks,
          recordedBy: req.authUser!.userId,
          updatedAt: now,
        });
      }
    }
    res.json({ ok: true });
  });

  adminRouter.post('/exams', requirePermission('academics:manage'), async (req, res) => {
    const b = req.body as Record<string, unknown>;
    const activeSess = (await dbCols.academicSessions.findOne({ isActive: true }))?.id || 'sess-2026';
    const exam = {
      id: `exam-${Date.now()}`,
      title: String(b.title || ''),
      titleBn: String(b.titleBn || ''),
      titleAr: typeof b.titleAr === 'string' ? b.titleAr : undefined,
      description: typeof b.description === 'string' ? b.description : '',
      descriptionBn: typeof b.descriptionBn === 'string' ? b.descriptionBn : '',
      descriptionAr: typeof b.descriptionAr === 'string' ? b.descriptionAr : undefined,
      examType: String(b.examType || 'Final Examination'),
      sessionId: activeSess,
      classId: String(b.classId || ''),
      examDate: String(b.examDate || ''),
      endDate: typeof b.endDate === 'string' ? b.endDate : undefined,
      instructions: b.instructions && typeof b.instructions === 'object'
        ? (b.instructions as BilingualText)
        : undefined,
      noticeUrl: typeof b.noticeUrl === 'string' ? b.noticeUrl : undefined,
      routine: Array.isArray(b.routine) ? b.routine : [],
      status: ((b.status as ExaminationRecord['status']) || 'draft') as ExaminationRecord['status'],
    };
    await dbCols.examinations.insertOne(exam);
    res.status(201).json({ examination: exam });
  });

  adminRouter.put('/exams/:id/status', requirePermission('academics:manage'), async (req, res) => {
    const status = (req.body as { status?: ExaminationRecord['status'] }).status;
    const allowed: ExaminationRecord['status'][] = ['draft', 'scheduled', 'ongoing', 'completed', 'result_pending', 'published', 'archived', 'upcoming'];
    if (!status || !allowed.includes(status)) {
      res.status(400).json({ error: 'Invalid status.' });
      return;
    }
    const update: Record<string, unknown> = { status };
    if (status === 'published') {
      update.publicationAt = new Date().toISOString();
    }
    const exam = await dbCols.examinations.updateById(req.params.id, update);
    if (!exam) {
      res.status(404).json({ error: 'Examination not found.' });
      return;
    }
    res.json({ ok: true });
  });

  adminRouter.put('/exams/:id', requirePermission('academics:manage'), async (req, res) => {
    const updated = await dbCols.examinations.updateById(req.params.id, req.body as Record<string, unknown>);
    if (!updated) {
      res.status(404).json({ error: 'Examination not found.' });
      return;
    }
    res.json({ examination: updated });
  });

  adminRouter.delete('/exams/:id', requirePermission('academics:manage'), async (req, res) => {
    const exam = await dbCols.examinations.findOne({ id: req.params.id });
    if (!exam) {
      res.status(404).json({ error: 'Examination not found.' });
      return;
    }
    const linkedMarks = await dbCols.marks.findMany((mark) => mark.examId === exam.id);
    if (linkedMarks.some((mark) => mark.status === 'published')) {
      res.status(409).json({ error: 'Published examination results cannot be deleted.' });
      return;
    }
    await dbCols.examinations.deleteById(exam.id);
    for (const mark of linkedMarks) await dbCols.marks.deleteById(mark.id);
    res.json({ ok: true });
  });

  adminRouter.put('/exams/:id/publish-results', requirePermission('academics:manage'), async (req: AuthenticatedRequest, res) => {
    const exam = await dbCols.examinations.findOne({ id: req.params.id });
    if (!exam) {
      res.status(404).json({ error: 'Examination not found.' });
      return;
    }
    const now = new Date().toISOString();
    const marks = await dbCols.marks.findMany((mark) => mark.examId === exam.id);
    for (const mark of marks) {
      await dbCols.marks.updateById(mark.id, {
        status: 'published',
        publishedAt: now,
        updatedAt: now,
      });
    }
    await dbCols.examinations.updateById(exam.id, {
      status: 'published',
      publicationAt: now,
    });
    await recordAuditLog({
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'PUBLISH_EXAMINATION_RESULTS',
      targetType: 'examination',
      targetId: exam.id,
      details: `Published results for examination ${exam.title}`,
    });
    res.json({ ok: true, publishedMarks: marks.length });
  });

  const marksBulkSchema = z.object({
    examId: z.string().trim().min(1),
    subjectId: z.string().trim().min(1),
    status: z.enum(['draft', 'submitted']).optional().default('draft'),
    entries: z.array(
      z.object({
        studentId: z.string().trim().min(1),
        obtainedMarks: z.number().min(0).max(200),
        absent: z.boolean().optional(),
        remarks: z.string().trim().max(300).optional(),
      })
    ),
  });

  adminRouter.post('/marks', requirePermission('academics:manage'), async (req: AuthenticatedRequest, res) => {
    const parsed = marksBulkSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid marks payload.' });
      return;
    }
    const subject = await dbCols.subjects.findOne({ id: parsed.data.subjectId });
    const exam = await dbCols.examinations.findOne({ id: parsed.data.examId });
    const fullMarks = subject?.fullMarks || 100;
    if (!subject || !exam) {
      res.status(404).json({ error: 'Examination or subject not found.' });
      return;
    }
    if (exam.status === 'published') {
      res.status(409).json({ error: 'Published marks require an authorized correction workflow.' });
      return;
    }
    const allMarks = await dbCols.marks.findAll();
    const now = new Date().toISOString();
    for (const entry of parsed.data.entries) {
      const clamped = entry.absent ? 0 : Math.min(entry.obtainedMarks, fullMarks);
      const { grade, gpa } = await calculateConfiguredGrade(clamped, fullMarks, exam.classId, exam.examType);
      const existing = allMarks.find(
        (m) => m.examId === parsed.data.examId && m.subjectId === parsed.data.subjectId && m.studentId === entry.studentId
      );
      if (existing) {
        await dbCols.marks.updateById(existing.id, {
          obtainedMarks: clamped,
          fullMarks,
          grade: entry.absent ? 'Absent' : grade,
          gpa: entry.absent ? 0 : gpa,
          absent: Boolean(entry.absent),
          remarks: entry.remarks,
          status: parsed.data.status,
          enteredBy: req.authUser!.userId,
          updatedAt: now,
        });
      } else {
        await dbCols.marks.insertOne({
          id: `mrk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          examId: parsed.data.examId,
          subjectId: parsed.data.subjectId,
          studentId: entry.studentId,
          obtainedMarks: clamped,
          fullMarks,
          grade: entry.absent ? 'Absent' : grade,
          gpa: entry.absent ? 0 : gpa,
          absent: Boolean(entry.absent),
          remarks: entry.remarks,
          status: parsed.data.status,
          enteredBy: req.authUser!.userId,
          updatedAt: now,
        });
      }
    }
    res.json({ ok: true });
  });

  adminRouter.put('/admissions/:id', requirePermission('admissions:manage'), async (req: AuthenticatedRequest, res) => {
    const schema = z.object({
      status: z.enum(['pending', 'under_review', 'approved', 'rejected']),
      reviewNotes: z.string().trim().max(500).optional(),
      enrollClassId: z.string().trim().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid admission review payload.' });
      return;
    }
    const adm = await dbCols.admissions.findOne({ id: req.params.id });
    if (!adm) {
      res.status(404).json({ error: 'Admission application not found.' });
      return;
    }
    const updatedAdm = await dbCols.admissions.updateById(adm.id, {
      status: parsed.data.status,
      reviewNotes: parsed.data.reviewNotes !== undefined ? parsed.data.reviewNotes : adm.reviewNotes,
      updatedAt: new Date().toISOString(),
    });

    let enrolledStudent = null;
    if (parsed.data.status === 'approved' && parsed.data.enrollClassId) {
      const cls = await dbCols.classes.findOne({ id: parsed.data.enrollClassId });
      const sec = await dbCols.sections.findOne({ classId: parsed.data.enrollClassId });
      const activeSess = (await dbCols.academicSessions.findOne({ isActive: true }))?.id || 'sess-2026';
      if (cls) {
        const stuCount = await dbCols.students.count();
        const classStus = await dbCols.students.findMany((s) => s.classId === cls.id);
        enrolledStudent = {
          id: `stu-${Date.now()}`,
          studentCode: `MAEM-${new Date().getFullYear()}-${String(stuCount + 1).padStart(3, '0')}`,
          name: adm.applicantName,
          nameBn: adm.applicantNameBn || adm.applicantName,
          gender: adm.gender,
          dateOfBirth: adm.dateOfBirth,
          classId: cls.id,
          sectionId: sec?.id || 'sec-ebt5-a',
          sessionId: activeSess,
          rollNumber: String(classStus.length + 1).padStart(2, '0'),
          guardianName: adm.guardianName,
          guardianPhone: adm.guardianPhone,
          address: adm.address,
          admissionDate: new Date().toISOString().slice(0, 10),
          status: 'active' as const,
        };
        await dbCols.students.insertOne(enrolledStudent);
      }
    }

    await recordAuditLog({
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'REVIEW_ADMISSION',
      targetType: 'admission',
      targetId: adm.id,
      details: `Updated application ${adm.trackingId} to ${parsed.data.status}`,
    });

    res.json({ admission: updatedAdm, enrolledStudent });
  });

  adminRouter.put('/inquiries/:id', requirePermission('admissions:manage'), async (req, res) => {
    const status = (req.body as { status?: 'new' | 'reviewed' }).status === 'reviewed' ? 'reviewed' : 'new';
    const updated = await dbCols.inquiries.updateById(req.params.id, { status });
    res.json({ inquiry: updated });
  });

  router.use('/admin', adminRouter);

  // ---------------- TEACHER PORTAL ROUTES ----------------
  const teacherRouter = express.Router();
  teacherRouter.use(requireSession, requireRoles(['teacher', 'admin', 'super_admin']));

  teacherRouter.get('/dashboard', async (req: AuthenticatedRequest, res) => {
    const [teachers, classes, sections, subjects, students, attendance, examinations, marks, notices] =
      await Promise.all([
        dbCols.teachers.findAll(),
        dbCols.classes.findAll(),
        dbCols.sections.findAll(),
        dbCols.subjects.findAll(),
        dbCols.students.findAll(),
        dbCols.attendance.findAll(),
        dbCols.examinations.findAll(),
        dbCols.marks.findAll(),
        dbCols.announcements.findAll(),
      ]);

    const teacher =
      teachers.find((t) => t.id === req.authUser?.linkedEntityId);

    const isAdminViewer = ['admin', 'super_admin'].includes(req.authUser!.role);
    if (!teacher && !isAdminViewer) {
      res.status(404).json({ error: 'Teacher profile is not linked to this account yet.' });
      return;
    }
    const assignedClassIds = teacher ? teacher.assignedClassIds : classes.map((c) => c.id);
    const assignedSubjectIds = teacher ? teacher.assignedSubjectIds : subjects.map((s) => s.id);

    res.json({
      teacher,
      classes: classes.filter((c) => assignedClassIds.includes(c.id)),
      sections: sections.filter((sec) => assignedClassIds.includes(sec.classId)),
      subjects: subjects.filter((s) => assignedSubjectIds.includes(s.id)),
      students: students.filter((s) => assignedClassIds.includes(s.classId) && s.status === 'active'),
      attendance: attendance.filter((a) => assignedClassIds.includes(a.classId)),
      examinations: examinations.filter((e) => assignedClassIds.includes(e.classId)),
      marks: marks.filter((m) => assignedSubjectIds.includes(m.subjectId)),
      notices: notices.filter((n) => isPubliclyVisible(n.status, n.scheduledAt)),
    });
  });

  teacherRouter.post('/exams', async (req: AuthenticatedRequest, res) => {
    const schema = z.object({
      title: z.string().trim().min(2).max(160),
      titleBn: z.string().trim().min(2).max(160),
      titleAr: z.string().trim().max(160).optional(),
      examType: z.string().trim().min(2).max(80),
      classId: z.string().trim().min(1),
      examDate: z.string().trim().min(8).max(20),
      endDate: z.string().trim().max(20).optional(),
      routine: z.array(z.unknown()).optional().default([]),
      instructions: z.unknown().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid examination payload.' });
      return;
    }
    if (req.authUser?.role === 'teacher') {
      const teachers = await dbCols.teachers.findAll();
      const teacher =
        teachers.find((item) => item.id === req.authUser?.linkedEntityId);
      if (!teacher || !teacher.assignedClassIds.includes(parsed.data.classId)) {
        res.status(403).json({ error: 'You are not assigned to this class.' });
        return;
      }
    }
    const activeSession = await dbCols.academicSessions.findOne({ isActive: true });
    const exam = {
      id: `exam-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      title: parsed.data.title,
      titleBn: parsed.data.titleBn,
      titleAr: parsed.data.titleAr,
      examType: parsed.data.examType,
      sessionId: activeSession?.id || 'sess-2026',
      classId: parsed.data.classId,
      examDate: parsed.data.examDate,
      endDate: parsed.data.endDate,
      routine: parsed.data.routine as ExaminationRecord['routine'],
      instructions: parsed.data.instructions && typeof parsed.data.instructions === 'object'
        ? (parsed.data.instructions as BilingualText)
        : undefined,
      status: 'draft' as const,
    };
    await dbCols.examinations.insertOne(exam);
    res.status(201).json({ examination: exam });
  });

  teacherRouter.post('/attendance', async (req: AuthenticatedRequest, res) => {
    const parsed = attendanceBulkSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid attendance payload.' });
      return;
    }
    if (req.authUser?.role === 'teacher') {
      const teachers = await dbCols.teachers.findAll();
      const teacher =
        teachers.find((t) => t.id === req.authUser?.linkedEntityId);
      if (!teacher || !teacher.assignedClassIds.includes(parsed.data.classId)) {
        res.status(403).json({ error: 'You are not assigned to this class.' });
        return;
      }
    }
    const activeSess = (await dbCols.academicSessions.findOne({ isActive: true }))?.id || 'sess-2026';
    const allAtt = await dbCols.attendance.findAll();
    const now = new Date().toISOString();
    for (const row of parsed.data.records) {
      const existing = allAtt.find(
        (a) => a.date === parsed.data.date && a.classId === parsed.data.classId && a.studentId === row.studentId
      );
      if (existing) {
        await dbCols.attendance.updateById(existing.id, {
          status: row.status,
          remarks: row.remarks,
          recordedBy: req.authUser!.userId,
          updatedAt: now,
        });
      } else {
        await dbCols.attendance.insertOne({
          id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          date: parsed.data.date,
          sessionId: activeSess,
          classId: parsed.data.classId,
          sectionId: parsed.data.sectionId,
          studentId: row.studentId,
          status: row.status,
          remarks: row.remarks,
          recordedBy: req.authUser!.userId,
          updatedAt: now,
        });
      }
    }
    res.json({ ok: true });
  });

  teacherRouter.post('/marks', async (req: AuthenticatedRequest, res) => {
    const parsed = marksBulkSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid marks payload.' });
      return;
    }
    if (req.authUser?.role === 'teacher') {
      const teachers = await dbCols.teachers.findAll();
      const teacher =
        teachers.find((t) => t.id === req.authUser?.linkedEntityId) ||
        teachers.find((t) => t.id === req.authUser?.linkedEntityId);
      if (!teacher || !teacher.assignedSubjectIds.includes(parsed.data.subjectId)) {
        res.status(403).json({ error: 'You are not assigned to this subject.' });
        return;
      }
    }
    const subject = await dbCols.subjects.findOne({ id: parsed.data.subjectId });
    const exam = await dbCols.examinations.findOne({ id: parsed.data.examId });
    if (!subject || !exam) {
      res.status(404).json({ error: 'Examination or subject not found.' });
      return;
    }
    if (req.authUser?.role === 'teacher') {
      const teachers = await dbCols.teachers.findAll();
      const teacher =
        teachers.find((t) => t.id === req.authUser?.linkedEntityId) ||
        teachers.find((t) => t.id === req.authUser?.linkedEntityId);
      if (!teacher || !teacher.assignedClassIds.includes(exam.classId)) {
        res.status(403).json({ error: 'You are not assigned to this examination class.' });
        return;
      }
    }
    if (exam.status === 'published') {
      res.status(409).json({ error: 'Published marks require an authorized correction workflow.' });
      return;
    }
    const fullMarks = subject?.fullMarks || 100;
    const allMarks = await dbCols.marks.findAll();
    const now = new Date().toISOString();
    for (const entry of parsed.data.entries) {
      const clamped = entry.absent ? 0 : Math.min(entry.obtainedMarks, fullMarks);
      const { grade, gpa } = await calculateConfiguredGrade(clamped, fullMarks, exam.classId, exam.examType);
      const existing = allMarks.find(
        (m) => m.examId === parsed.data.examId && m.subjectId === parsed.data.subjectId && m.studentId === entry.studentId
      );
      if (existing) {
        await dbCols.marks.updateById(existing.id, {
          obtainedMarks: clamped,
          fullMarks,
          grade: entry.absent ? 'Absent' : grade,
          gpa: entry.absent ? 0 : gpa,
          absent: Boolean(entry.absent),
          remarks: entry.remarks,
          status: parsed.data.status,
          enteredBy: req.authUser!.userId,
          updatedAt: now,
        });
      } else {
        await dbCols.marks.insertOne({
          id: `mrk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          examId: parsed.data.examId,
          subjectId: parsed.data.subjectId,
          studentId: entry.studentId,
          obtainedMarks: clamped,
          fullMarks,
          grade: entry.absent ? 'Absent' : grade,
          gpa: entry.absent ? 0 : gpa,
          absent: Boolean(entry.absent),
          remarks: entry.remarks,
          status: parsed.data.status,
          enteredBy: req.authUser!.userId,
          updatedAt: now,
        });
      }
    }
    res.json({ ok: true });
  });

  teacherRouter.put('/profile', async (req: AuthenticatedRequest, res) => {
    const schema = z.object({
      phone: z.string().trim().max(40).optional(),
      qualifications: z.string().trim().max(240).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid profile update payload.' });
      return;
    }
    const teachers = await dbCols.teachers.findAll();
    const teacher =
      teachers.find((t) => t.id === req.authUser?.linkedEntityId) ||
      teachers.find((t) => t.id === req.authUser?.linkedEntityId);
    if (!teacher) {
      res.status(404).json({ error: 'Teacher profile not found.' });
      return;
    }
    const updated = await dbCols.teachers.updateById(teacher.id, {
      phone: parsed.data.phone ? { bn: parsed.data.phone, en: parsed.data.phone } : teacher.phone,
      qualifications: parsed.data.qualifications
        ? { bn: parsed.data.qualifications, en: parsed.data.qualifications }
        : teacher.qualifications,
      updatedAt: new Date().toISOString(),
    });
    res.json({ teacher: updated });
  });

  router.use('/teacher', teacherRouter);

  // ---------------- STUDENT PORTAL ROUTES ----------------
  const studentRouter = express.Router();
  studentRouter.use(requireSession, requireRoles(['student']));

  studentRouter.get('/dashboard', async (req: AuthenticatedRequest, res) => {
    const student = await dbCols.students.findOne({ id: req.authUser?.linkedEntityId || '' });
    if (!student) {
      res.status(404).json({ error: 'Student profile is not linked to this account yet.' });
      return;
    }
    const [classItem, section, subjects, attendance, examinations, marks, notices, programs, assignments, fees, leaves, communications] =
      await Promise.all([
        dbCols.classes.findOne({ id: student.classId }),
        dbCols.sections.findOne({ id: student.sectionId }),
        dbCols.subjects.findMany((s) => s.classId === student.classId),
        dbCols.attendance.findMany((a) => a.studentId === student.id),
        dbCols.examinations.findMany((e) => e.classId === student.classId),
        dbCols.marks.findMany((m) => m.studentId === student.id),
        dbCols.announcements.findAll(),
        dbCols.programs.findAll(),
        dbCols.assignments.findAll(),
        dbCols.fees.findMany((fee) => fee.studentId === student.id),
        dbCols.leaves.findMany((leave) => leave.requesterId === req.authUser?.linkedEntityId),
        dbCols.communications.findAll(),
      ]);
    const publishedExamIds = new Set(examinations.filter((e) => e.status === 'published').map((e) => e.id));
    res.json({
      student,
      classItem,
      section,
      subjects,
      attendance: attendance.sort((a, b) => b.date.localeCompare(a.date)),
      examinations: examinations
        .filter((exam) => ['scheduled', 'ongoing', 'completed', 'published'].includes(exam.status)),
      marks: marks.filter((m) => publishedExamIds.has(m.examId)),
      notices: notices.filter((n) => isPubliclyVisible(n.status, n.scheduledAt)),
      programs: programs.filter((p) => p.isPublished),
      assignments: assignments.filter((assignment) => assignment.classId === student.classId && assignment.status !== 'draft'),
      fees,
      leaves,
      communications: communications.filter((item) => item.status === 'published' && (item.audience === 'all' || item.audience === 'students')),
    });
  });

  studentRouter.put('/profile', async (req: AuthenticatedRequest, res) => {
    const schema = z.object({
      address: z.string().trim().min(3).max(240).optional(),
      guardianPhone: z.string().trim().min(6).max(30).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid contact update.' });
      return;
    }
    const student = await dbCols.students.findOne({ id: req.authUser?.linkedEntityId || '' });
    if (!student) {
      res.status(404).json({ error: 'Student profile not found.' });
      return;
    }
    const updated = await dbCols.students.updateById(student.id, {
      address: parsed.data.address ?? student.address,
      guardianPhone: parsed.data.guardianPhone ?? student.guardianPhone,
    });
    res.json({ student: updated });
  });

  router.use('/student', studentRouter);

  // ---------------- PRINCIPAL PORTAL ROUTES ----------------
  const principalRouter = express.Router();
  principalRouter.use(requireSession, requireRoles(['principal', 'super_admin']));

  principalRouter.get('/dashboard', async (_req: AuthenticatedRequest, res) => {
    const [
      teachers,
      students,
      classes,
      sections,
      subjects,
      academicSessions,
      examinations,
      attendance,
      marks,
      admissions,
      notices,
      events,
      institutionalProfiles,
      managementMembers,
    ] = await Promise.all([
      dbCols.teachers.findAll(),
      dbCols.students.findAll(),
      dbCols.classes.findAll(),
      dbCols.sections.findAll(),
      dbCols.subjects.findAll(),
      dbCols.academicSessions.findAll(),
      dbCols.examinations.findAll(),
      dbCols.attendance.findAll(),
      dbCols.marks.findAll(),
      dbCols.admissions.findAll(),
      dbCols.announcements.findAll(),
      dbCols.events.findAll(),
      dbCols.institutionalProfiles.findAll(),
      dbCols.managementMembers.findAll(),
    ]);

    res.json({
      teachers: teachers.sort((a, b) => a.order - b.order),
      students,
      classes: classes.sort((a, b) => a.order - b.order),
      sections,
      subjects,
      academicSessions,
      examinations,
      attendance,
      marks,
      admissions,
      notices: notices.filter((n) => isPubliclyVisible(n.status, n.scheduledAt)),
      events: events.filter((e) => isPubliclyVisible(e.status)),
      institutionalProfiles,
      managementMembers: managementMembers.sort((a, b) => a.order - b.order),
    });
  });

  principalRouter.put('/exams/:id/review', async (req: AuthenticatedRequest, res) => {
    const schema = z.object({
      status: z.enum(['approved', 'rejected']),
      reviewNote: z.string().trim().max(500).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid result review payload.' });
      return;
    }
    const exam = await dbCols.examinations.findOne({ id: req.params.id });
    if (!exam) {
      res.status(404).json({ error: 'Examination not found.' });
      return;
    }
    if (exam.status === 'published') {
      res.status(409).json({ error: 'Published results cannot be reviewed through this workflow.' });
      return;
    }
    const now = new Date().toISOString();
    const marks = await dbCols.marks.findMany((mark) => mark.examId === exam.id);
    for (const mark of marks) {
      await dbCols.marks.updateById(mark.id, {
        status: parsed.data.status,
        reviewNote: parsed.data.reviewNote,
        reviewedBy: req.authUser!.userId,
        reviewedAt: now,
        updatedAt: now,
      });
    }
    await dbCols.examinations.updateById(exam.id, {
      status: parsed.data.status === 'approved' ? 'result_pending' : 'completed',
    });
    await recordAuditLog({
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: parsed.data.status === 'approved' ? 'APPROVE_EXAMINATION_RESULTS' : 'REJECT_EXAMINATION_RESULTS',
      targetType: 'examination',
      targetId: exam.id,
      details: `Principal ${parsed.data.status} marks for ${exam.title}${parsed.data.reviewNote ? `: ${parsed.data.reviewNote}` : ''}`,
    });
    res.json({ ok: true, reviewedMarks: marks.length });
  });

  principalRouter.put('/exams/:id/publish-results', async (req: AuthenticatedRequest, res) => {
    const exam = await dbCols.examinations.findOne({ id: req.params.id });
    if (!exam) {
      res.status(404).json({ error: 'Examination not found.' });
      return;
    }
    const marks = await dbCols.marks.findMany((mark) => mark.examId === exam.id);
    if (marks.length === 0) {
      res.status(409).json({ error: 'No marks are available for publication.' });
      return;
    }
    const unapproved = marks.filter((mark) => mark.status !== 'approved');
    if (unapproved.length > 0) {
      res.status(409).json({ error: 'All marks must be approved before publication.' });
      return;
    }
    const now = new Date().toISOString();
    for (const mark of marks) {
      await dbCols.marks.updateById(mark.id, { status: 'published', publishedAt: now, updatedAt: now });
    }
    await dbCols.examinations.updateById(exam.id, { status: 'published', publicationAt: now });
    await recordAuditLog({
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'PUBLISH_EXAMINATION_RESULTS',
      targetType: 'examination',
      targetId: exam.id,
      details: `Principal published approved results for ${exam.title}`,
    });
    res.json({ ok: true, publishedMarks: marks.length });
  });

  principalRouter.put('/admissions/:id', async (req: AuthenticatedRequest, res) => {
    const schema = z.object({
      status: z.enum(['pending', 'under_review', 'approved', 'rejected']),
      reviewNotes: z.string().trim().max(500).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid admission review payload.' });
      return;
    }
    const adm = await dbCols.admissions.findOne({ id: req.params.id });
    if (!adm) {
      res.status(404).json({ error: 'Admission application not found.' });
      return;
    }
    const updatedAdm = await dbCols.admissions.updateById(adm.id, {
      status: parsed.data.status,
      reviewNotes: parsed.data.reviewNotes !== undefined ? parsed.data.reviewNotes : adm.reviewNotes,
      updatedAt: new Date().toISOString(),
    });
    await recordAuditLog({
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'PRINCIPAL_REVIEW_ADMISSION',
      targetType: 'admission',
      targetId: adm.id,
      details: `Principal updated admission ${adm.trackingId} to ${parsed.data.status}`,
    });
    res.json({ admission: updatedAdm });
  });

  router.use('/principal', principalRouter);

  // ---------------- GUARDIAN PORTAL ROUTES ----------------
  const guardianRouter = express.Router();
  guardianRouter.use(requireSession, requireRoles(['guardian']));

  guardianRouter.get('/dashboard', async (req: AuthenticatedRequest, res) => {
    const guardians = await dbCols.guardians.findAll();
    const guardian = guardians.find((g) => g.id === req.authUser?.linkedEntityId);
    if (!guardian) {
      res.status(404).json({ error: 'Guardian profile is not linked to this account yet.' });
      return;
    }
    const [students, classes, attendance, marks, subjects, examinations, notices, assignments, fees, communications] = await Promise.all([
      dbCols.students.findAll(),
      dbCols.classes.findAll(),
      dbCols.attendance.findAll(),
      dbCols.marks.findAll(),
      dbCols.subjects.findAll(),
      dbCols.examinations.findAll(),
      dbCols.announcements.findAll(),
      dbCols.assignments.findAll(),
      dbCols.fees.findAll(),
      dbCols.communications.findAll(),
    ]);
    const allowedIds = new Set(guardian.studentIds);
    const linkedStudents = students.filter((s) => allowedIds.has(s.id));
    const publishedExamIds = new Set(examinations.filter((e) => e.status === 'published').map((e) => e.id));
    const details = linkedStudents.map((stu) => ({
      student: stu,
      classItem: classes.find((c) => c.id === stu.classId),
      attendance: attendance.filter((a) => a.studentId === stu.id).sort((a, b) => b.date.localeCompare(a.date)),
      marks: marks.filter((m) => m.studentId === stu.id && publishedExamIds.has(m.examId)),
      subjects: subjects.filter((s) => s.classId === stu.classId),
      examinations: examinations.filter((e) => e.classId === stu.classId),
    }));
    res.json({
      guardian,
      linkedStudents: details,
      notices: notices.filter((n) => isPubliclyVisible(n.status, n.scheduledAt)),
      assignments: assignments.filter((item) => linkedStudents.some((student) => student.classId === item.classId) && item.status !== 'draft'),
      fees: fees.filter((fee) => allowedIds.has(fee.studentId)),
      communications: communications.filter((item) => item.status === 'published' && (item.audience === 'all' || item.audience === 'guardians')),
    });
  });

  router.use('/guardian', guardianRouter);

  return router;
}

export function registerSeoRoutes(app: express.Application, basePath = '') {
  app.get(`${basePath}/robots.txt`, (req: Request, res: Response) => {
    const baseUrl = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
    const lines = [
      'User-agent: *',
      'Allow: /',
      'Disallow: /portal',
      'Disallow: /api/',
      baseUrl ? `Sitemap: ${baseUrl}/sitemap.xml` : '',
    ]
      .filter(Boolean)
      .join('\n');
    res.type('text/plain').send(lines);
  });

  app.get(`${basePath}/sitemap.xml`, async (req: Request, res: Response) => {
    const [pages, news, events] = await Promise.all([
      dbCols.pages.findAll(),
      dbCols.news.findAll(),
      dbCols.events.findAll(),
    ]);
    const origin = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
    const staticPaths = [
      '',
      '/about',
      '/about/history',
      '/about/central-board',
      '/about/managing-committee',
      '/about/management',
      '/about/founder',
      '/about/president',
      '/about/head-of-institution',
      '/academics',
      '/academics/programs',
      '/academics/teachers',
      '/academics/marks-distribution',
      '/academics/rules',
      '/admissions',
      '/admissions/rules',
      '/admissions/apply',
      '/campus-life',
      '/campus-life/guardian-guidelines',
      '/campus-life/student-instructions',
      '/campus-life/classroom-discipline',
      '/campus-life/parent-guidance',
      '/notices',
      '/events',
      '/news',
      '/gallery',
      '/downloads',
      '/contact',
      '/privacy-policy',
    ];
    const customSlugs = pages
      .filter((p) => p.pageKind === 'custom' && isPubliclyVisible(p.status, p.scheduledAt))
      .map((p) => `/${p.slug}`);

    const xmlEntries: string[] = [];
    for (const p of [...staticPaths, ...customSlugs]) {
      const alternates = (['bn', 'en', 'ar'] as const)
        .map(
          (alt) =>
            `    <xhtml:link rel="alternate" hreflang="${alt}" href="${origin}/${alt}${p}" />`
        )
        .join('\n');
      const xDefault = `    <xhtml:link rel="alternate" hreflang="x-default" href="${origin}/bn${p}" />`;
      for (const locale of ['bn', 'en', 'ar'] as const) {
        xmlEntries.push(
          `  <url>\n    <loc>${origin}/${locale}${p}</loc>\n${alternates}\n${xDefault}\n  </url>`
        );
      }
    }
    for (const n of news.filter((item) => isPubliclyVisible(item.status))) {
      for (const locale of ['bn', 'en', 'ar'] as const) {
        xmlEntries.push(`  <url>\n    <loc>${origin}/${locale}/news/${n.slug}</loc>\n  </url>`);
      }
    }
    for (const e of events.filter((item) => isPubliclyVisible(item.status))) {
      for (const locale of ['bn', 'en', 'ar'] as const) {
        xmlEntries.push(`  <url>\n    <loc>${origin}/${locale}/events/${e.slug}</loc>\n  </url>`);
      }
    }
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${xmlEntries.join('\n')}\n</urlset>`;
    res.type('application/xml').send(xml);
  });
}

