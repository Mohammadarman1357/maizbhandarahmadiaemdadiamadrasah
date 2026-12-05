
import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { MongoClient, ObjectId, type Db, type Document } from 'mongodb';

import type {
  AcademicSessionRecord,
  AdmissionApplication,
  AnnouncementNotice,
  AttendanceRecord,
  AuditLogRecord,
  BootstrapLockRecord,
  AssignmentRecord,
  FeeRecord,
  LeaveRecord,
  CommunicationRecord,
  ClassRecord,
  CmsPage,
  ContactInquiry,
  DocumentRecord,
  EventRecord,
  ExaminationRecord,
  GalleryPhotoRecord,
  GuardianRecord,
  GradingPolicyRecord,
  InstitutionalProfileModule,
  ManagementMember,
  MarkRecord,
  MediaAsset,
  NavItemNode,
  NewsArticleRecord,
  ProgramItem,
  RevisionSnapshot,
  RoleDefinition,
  SectionRecord,
  SiteSettings,
  StoredBinaryFile,
  StudentRecord,
  SubjectRecord,
  TeacherRecord,
  ThemeSettings,
  UserRole,
  VerificationIssue,
} from './types.ts';

const DEV_DATA_DIR = path.resolve(process.cwd(), 'data');
const DEV_STORE_FILE = path.join(DEV_DATA_DIR, 'dev-modular-store.json');

const DEFAULT_DATABASE_NAME = 'emdadiamadrasahdb';

export interface DevAuthMemoryDB {
  user: Record<string, unknown>[];
  session: Record<string, unknown>[];
  account: Record<string, unknown>[];
  verification: Record<string, unknown>[];
  [key: string]: Record<string, unknown>[];
}

export interface ModularCollectionsData {
  roles: RoleDefinition[];
  site_settings: SiteSettings[];
  themes: ThemeSettings[];
  pages: CmsPage[];
  navigation: NavItemNode[];
  media: MediaAsset[];
  documents: DocumentRecord[];
  binary_files: StoredBinaryFile[];
  institutional_profiles: InstitutionalProfileModule[];
  management_members: ManagementMember[];
  teachers: TeacherRecord[];
  announcements: AnnouncementNotice[];
  events: EventRecord[];
  news: NewsArticleRecord[];
  gallery: GalleryPhotoRecord[];
  verification_items: VerificationIssue[];
  revisions: RevisionSnapshot[];
  audit_logs: AuditLogRecord[];
  bootstrap_locks: BootstrapLockRecord[];
  students: StudentRecord[];
  guardians: GuardianRecord[];
  academic_sessions: AcademicSessionRecord[];
  classes: ClassRecord[];
  sections: SectionRecord[];
  subjects: SubjectRecord[];
  attendance: AttendanceRecord[];
  examinations: ExaminationRecord[];
  marks: MarkRecord[];
  grading_policies: GradingPolicyRecord[];
  assignments: AssignmentRecord[];
  fees: FeeRecord[];
  leaves: LeaveRecord[];
  communications: CommunicationRecord[];
  admissions: AdmissionApplication[];
  programs: ProgramItem[];
  inquiries: ContactInquiry[];
}

let mongoClient: MongoClient | null = null;
let mongoDb: Db | null = null;
let initialized = false;
let initPromise: Promise<void> | null = null;
let writeQueue: Promise<void> = Promise.resolve();

const devAuthDb: DevAuthMemoryDB = {
  user: [],
  session: [],
  account: [],
  verification: [],
};

let devStore: ModularCollectionsData | null = null;

export function isProductionMode(): boolean {
  return process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';
}

export function getPersistenceMode(): 'mongodb' | 'dev-local' {
  return mongoDb ? 'mongodb' : 'dev-local';
}

export function getMongoContext(): {
  client: MongoClient | null;
  db: Db | null;
} {
  return { client: mongoClient, db: mongoDb };
}

export function getDevAuthDb(): DevAuthMemoryDB {
  return devAuthDb;
}

/**
 * Converts MongoDB documents into application records.
 * Existing application IDs are preserved.
 * If a document has no application ID, its MongoDB _id is used.
 */
function normalizeMongoDocument<T extends { id?: string }>(doc: Document): T {
  const { _id, ...rest } = doc;

  return {
    ...rest,
    id:
      typeof rest.id === 'string' && rest.id.length > 0
        ? rest.id
        : _id
          ? String(_id)
          : undefined,
  } as T;
}

/**
 * Matches records by application id or MongoDB _id.
 */
function buildRecordIdFilter(id: string): Document {
  const filters: Document[] = [
    { id },
    { _id: id },
  ];

  if (ObjectId.isValid(id)) {
    filters.push({ _id: new ObjectId(id) });
  }

  return { $or: filters };
}

async function saveDevStateToDisk(): Promise<void> {
  if (mongoDb || isProductionMode()) return;

  await fs.mkdir(DEV_DATA_DIR, { recursive: true });

  const tempFile = `${DEV_STORE_FILE}.${process.pid}.tmp`;

  const payload = {
    auth: devAuthDb,
    collections: devStore,
  };

  await fs.writeFile(tempFile, JSON.stringify(payload, null, 2), 'utf8');
  await fs.rename(tempFile, DEV_STORE_FILE);
}

export async function persistDevStore(): Promise<void> {
  if (mongoDb || isProductionMode()) return;

  const next = writeQueue.then(() => saveDevStateToDisk());

  writeQueue = next.catch(() => {});

  await next;
}

async function loadDevStateFromDisk(): Promise<void> {
  await fs.mkdir(DEV_DATA_DIR, { recursive: true });

  try {
    const raw = await fs.readFile(DEV_STORE_FILE, 'utf8');

    const parsed = JSON.parse(raw) as {
      auth?: Partial<DevAuthMemoryDB>;
      collections?: Partial<ModularCollectionsData>;
    };

    if (parsed.auth) {
      devAuthDb.user = Array.isArray(parsed.auth.user) ? parsed.auth.user : [];
      devAuthDb.session = Array.isArray(parsed.auth.session) ? parsed.auth.session : [];
      devAuthDb.account = Array.isArray(parsed.auth.account) ? parsed.auth.account : [];
      devAuthDb.verification = Array.isArray(parsed.auth.verification)
        ? parsed.auth.verification
        : [];
    }

    if (parsed.collections) {
      devStore = {
        ...createEmptyCollectionsData(),
        ...parsed.collections,
      };
    }
  } catch {
    // A fresh local development store will be created.
  }

  if (!devStore) {
    devStore = createEmptyCollectionsData();
  }
}

function createEmptyCollectionsData(): ModularCollectionsData {
  return {
    roles: [],
    site_settings: [],
    themes: [],
    pages: [],
    navigation: [],
    media: [],
    documents: [],
    binary_files: [],
    institutional_profiles: [],
    management_members: [],
    teachers: [],
    announcements: [],
    events: [],
    news: [],
    gallery: [],
    verification_items: [],
    revisions: [],
    audit_logs: [],
    bootstrap_locks: [],
    students: [],
    guardians: [],
    academic_sessions: [],
    classes: [],
    sections: [],
    subjects: [],
    attendance: [],
    examinations: [],
    marks: [],
    grading_policies: [],
    assignments: [],
    fees: [],
    leaves: [],
    communications: [],
    admissions: [],
    programs: [],
    inquiries: [],
  };
}

async function ensureMongoIndexes(db: Db): Promise<void> {
  await Promise.all([
    db.collection('users').createIndex({ email: 1 }, { unique: true }),
    db.collection('users').createIndex({ role: 1 }),
    db.collection('bootstrap_locks').createIndex({ lockKey: 1 }, { unique: true }),
    db.collection('roles').createIndex({ role: 1 }, { unique: true }),
    db.collection('pages').createIndex({ slug: 1 }, { unique: true }),
    db.collection('pages').createIndex({ status: 1, pageKind: 1 }),
    db.collection('institutional_profiles').createIndex({ key: 1 }, { unique: true }),
    db.collection('management_members').createIndex({ boardType: 1, order: 1 }),
    db.collection('teachers').createIndex({ order: 1 }),
    db.collection('navigation').createIndex({ location: 1, order: 1 }),
    db.collection('media').createIndex({ folder: 1, category: 1, createdAt: -1 }),
    db.collection('documents').createIndex({ category: 1, order: 1 }),
    db.collection('announcements').createIndex({
      status: 1,
      isPinned: -1,
      publishedAt: -1,
    }),
    db.collection('events').createIndex({ slug: 1 }, { unique: true }),
    db.collection('news').createIndex({ slug: 1 }, { unique: true }),
    db.collection('gallery').createIndex({ category: 1, order: 1 }),
    db.collection('verification_items').createIndex({ status: 1, issueCode: 1 }),
    db.collection('revisions').createIndex({
      entityType: 1,
      entityId: 1,
      createdAt: -1,
    }),
    db.collection('audit_logs').createIndex({ timestamp: -1 }),
    db.collection('admissions').createIndex({ trackingId: 1 }, { unique: true }),
    db.collection('students').createIndex({ studentCode: 1 }, { unique: true }),
  ]);
}

/**
 * Initializes MongoDB once per server instance.
 * Production/serverless never falls back to the local JSON database.
 */
export async function initializeDatabase(): Promise<void> {
  if (initialized && mongoDb) return;
  if (initialized && !isProductionMode()) return;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const uri = process.env.MONGODB_URI?.trim();
    const dbName =
      process.env.MONGODB_DB_NAME?.trim() || DEFAULT_DATABASE_NAME;

    if (isProductionMode() && !uri) {
      throw new Error(
        'FATAL: MONGODB_URI is required in production. MongoDB connection cannot be skipped.',
      );
    }

    if (uri) {
      const client = new MongoClient(uri, {
        serverSelectionTimeoutMS: 15000,
        connectTimeoutMS: 15000,
        maxPoolSize: 10,
      });

      try {
        await client.connect();

        const database = client.db(dbName);

        await database.command({ ping: 1 });
        await ensureMongoIndexes(database);

        mongoClient = client;
        mongoDb = database;
        initialized = true;

        console.info(`[Database] Connected successfully to MongoDB database: ${dbName}`);

        return;
      } catch (error) {
        await client.close().catch(() => {});

        mongoClient = null;
        mongoDb = null;

        console.error('[Database] MongoDB initialization failed:', error);

        throw error;
      }
    }

    if (isProductionMode()) {
      throw new Error(
        'FATAL: MongoDB is unavailable in production. Local persistence is disabled.',
      );
    }

    await loadDevStateFromDisk();

    initialized = true;

    console.info('[Database] Using local development JSON store.');
  })();

  try {
    await initPromise;
  } catch (error) {
    initialized = false;
    initPromise = null;
    throw error;
  }
}

export type CollectionName = keyof ModularCollectionsData;

export class CollectionRepository<T extends { id?: string }> {
  constructor(private readonly name: CollectionName) {}

  async findAll(): Promise<T[]> {
    await initializeDatabase();

    if (mongoDb) {
      const docs = await mongoDb
        .collection<Document>(this.name)
        .find({})
        .toArray();

      return docs.map((doc) => normalizeMongoDocument<T>(doc));
    }

    return [...((devStore![this.name] as unknown as T[]) || [])];
  }

  async findMany(filter: (item: T) => boolean): Promise<T[]> {
    const all = await this.findAll();
    return all.filter(filter);
  }

  async findOne(
    predicate: Partial<T> | ((item: T) => boolean),
  ): Promise<T | null> {
    await initializeDatabase();

    if (mongoDb && typeof predicate !== 'function') {
      const doc = await mongoDb
        .collection<Document>(this.name)
        .findOne(predicate as Document);

      return doc ? normalizeMongoDocument<T>(doc) : null;
    }

    const all = await this.findAll();

    if (typeof predicate === 'function') {
      return all.find(predicate) ?? null;
    }

    const entries = Object.entries(predicate as Record<string, unknown>);

    return (
      all.find((item) =>
        entries.every(
          ([key, value]) =>
            (item as Record<string, unknown>)[key] === value,
        ),
      ) ?? null
    );
  }

  async count(predicate?: (item: T) => boolean): Promise<number> {
    await initializeDatabase();

    if (mongoDb && !predicate) {
      return mongoDb.collection(this.name).countDocuments();
    }

    const all = await this.findAll();

    return predicate ? all.filter(predicate).length : all.length;
  }

  async insertOne(doc: T): Promise<T> {
    await initializeDatabase();

    if (mongoDb) {
      await mongoDb
        .collection<Document>(this.name)
        .insertOne({ ...doc } as Document);

      return doc;
    }

    (devStore![this.name] as unknown as T[]).push(doc);

    await persistDevStore();

    return doc;
  }

  async upsertByKey<K extends keyof T>(
    keyField: K,
    doc: T,
  ): Promise<T> {
    await initializeDatabase();

    const keyValue = doc[keyField];

    if (mongoDb) {
      await mongoDb
        .collection<Document>(this.name)
        .updateOne(
          { [keyField as string]: keyValue } as Document,
          { $set: { ...doc } as Document },
          { upsert: true },
        );

      return doc;
    }

    const list = devStore![this.name] as unknown as T[];

    const index = list.findIndex(
      (item) => item[keyField] === keyValue,
    );

    if (index >= 0) {
      list[index] = doc;
    } else {
      list.push(doc);
    }

    await persistDevStore();

    return doc;
  }

  async updateById(id: string, patch: Partial<T>): Promise<T | null> {
    await initializeDatabase();

    if (mongoDb) {
      const updated = await mongoDb
        .collection<Document>(this.name)
        .findOneAndUpdate(
          buildRecordIdFilter(id),
          { $set: { ...patch } as Document },
          { returnDocument: 'after' },
        );

      return updated ? normalizeMongoDocument<T>(updated) : null;
    }

    const list = devStore![this.name] as unknown as T[];

    const index = list.findIndex((item) => item.id === id);

    if (index === -1) return null;

    list[index] = {
      ...list[index],
      ...patch,
    };

    await persistDevStore();

    return list[index];
  }

  async deleteById(id: string): Promise<boolean> {
    await initializeDatabase();

    if (mongoDb) {
      const result = await mongoDb
        .collection<Document>(this.name)
        .deleteOne(buildRecordIdFilter(id));

      return result.deletedCount > 0;
    }

    const list = devStore![this.name] as unknown as T[];

    const filtered = list.filter((item) => item.id !== id);
    const deleted = filtered.length !== list.length;

    if (deleted) {
      (devStore![this.name] as unknown as T[]) = filtered;
      await persistDevStore();
    }

    return deleted;
  }

  async seedIfEmpty(items: T[]): Promise<void> {
    await initializeDatabase();

    const existingCount = await this.count();

    if (existingCount > 0 || items.length === 0) return;

    if (mongoDb) {
      await mongoDb
        .collection<Document>(this.name)
        .insertMany(items.map((item) => ({ ...item }) as Document));

      return;
    }

    (devStore![this.name] as unknown as T[]) = [...items];

    await persistDevStore();
  }
}

export const dbCols = {
  roles: new CollectionRepository<RoleDefinition>('roles'),
  siteSettings: new CollectionRepository<SiteSettings>('site_settings'),
  themes: new CollectionRepository<ThemeSettings>('themes'),
  pages: new CollectionRepository<CmsPage>('pages'),
  navigation: new CollectionRepository<NavItemNode>('navigation'),
  media: new CollectionRepository<MediaAsset>('media'),
  documents: new CollectionRepository<DocumentRecord>('documents'),
  binaryFiles: new CollectionRepository<StoredBinaryFile>('binary_files'),
  institutionalProfiles: new CollectionRepository<InstitutionalProfileModule>(
    'institutional_profiles',
  ),
  managementMembers: new CollectionRepository<ManagementMember>(
    'management_members',
  ),
  teachers: new CollectionRepository<TeacherRecord>('teachers'),
  announcements: new CollectionRepository<AnnouncementNotice>('announcements'),
  events: new CollectionRepository<EventRecord>('events'),
  news: new CollectionRepository<NewsArticleRecord>('news'),
  gallery: new CollectionRepository<GalleryPhotoRecord>('gallery'),
  verificationItems: new CollectionRepository<VerificationIssue>(
    'verification_items',
  ),
  revisions: new CollectionRepository<RevisionSnapshot>('revisions'),
  auditLogs: new CollectionRepository<AuditLogRecord>('audit_logs'),
  bootstrapLocks: new CollectionRepository<BootstrapLockRecord>(
    'bootstrap_locks',
  ),
  students: new CollectionRepository<StudentRecord>('students'),
  guardians: new CollectionRepository<GuardianRecord>('guardians'),
  academicSessions: new CollectionRepository<AcademicSessionRecord>(
    'academic_sessions',
  ),
  classes: new CollectionRepository<ClassRecord>('classes'),
  sections: new CollectionRepository<SectionRecord>('sections'),
  subjects: new CollectionRepository<SubjectRecord>('subjects'),
  attendance: new CollectionRepository<AttendanceRecord>('attendance'),
  examinations: new CollectionRepository<ExaminationRecord>('examinations'),
  marks: new CollectionRepository<MarkRecord>('marks'),
  gradingPolicies: new CollectionRepository<GradingPolicyRecord>(
    'grading_policies',
  ),
  assignments: new CollectionRepository<AssignmentRecord>('assignments'),
  fees: new CollectionRepository<FeeRecord>('fees'),
  leaves: new CollectionRepository<LeaveRecord>('leaves'),
  communications: new CollectionRepository<CommunicationRecord>(
    'communications',
  ),
  admissions: new CollectionRepository<AdmissionApplication>('admissions'),
  programs: new CollectionRepository<ProgramItem>('programs'),
  inquiries: new CollectionRepository<ContactInquiry>('inquiries'),
};

export async function claimBootstrapLockAtomic(
  email: string,
): Promise<void> {
  await initializeDatabase();

  const lockDoc: BootstrapLockRecord = {
    lockKey: 'initial_super_admin',
    claimedByEmail: email.toLowerCase(),
    claimedAt: new Date().toISOString(),
  };

  if (mongoDb) {
    try {
      await mongoDb
        .collection<Document>('bootstrap_locks')
        .insertOne({ ...lockDoc });

      return;
    } catch (error: unknown) {
      const code =
        typeof error === 'object' &&
        error !== null &&
        'code' in error
          ? (error as { code?: number }).code
          : undefined;

      if (code === 11000) {
        throw new Error('SUPER_ADMIN_ALREADY_CLAIMED');
      }

      throw error;
    }
  }

  const locks = devStore!.bootstrap_locks;

  if (
    locks.some(
      (lock) => lock.lockKey === 'initial_super_admin',
    )
  ) {
    throw new Error('SUPER_ADMIN_ALREADY_CLAIMED');
  }

  locks.push(lockDoc);

  await persistDevStore();
}

export async function releaseBootstrapLockOnFailure(
  email: string,
): Promise<void> {
  await initializeDatabase();

  if (mongoDb) {
    await mongoDb.collection('bootstrap_locks').deleteOne({
      lockKey: 'initial_super_admin',
      claimedByEmail: email.toLowerCase(),
    });

    return;
  }

  devStore!.bootstrap_locks = devStore!.bootstrap_locks.filter(
    (lock) =>
      !(
        lock.lockKey === 'initial_super_admin' &&
        lock.claimedByEmail === email.toLowerCase()
      ),
  );

  await persistDevStore();
}

export async function recordAuditLog(entry: {
  actorId: string;
  actorName: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId?: string;
  details: string;
}): Promise<void> {
  const record: AuditLogRecord = {
    id: `aud-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    ...entry,
    timestamp: new Date().toISOString(),
  };

  await dbCols.auditLogs.insertOne(record);
}

export async function createRevisionSnapshot(entry: {
  entityType: RevisionSnapshot['entityType'];
  entityId: string;
  summary: string;
  snapshot: unknown;
  createdBy: string;
  createdByName: string;
}): Promise<RevisionSnapshot> {
  const revision: RevisionSnapshot = {
    id: `rev-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    ...entry,
    createdAt: new Date().toISOString(),
  };

  await dbCols.revisions.insertOne(revision);

  return revision;
}

export function calculateBangladeshGrade(
  obtained: number,
  full: number,
): { grade: string; gpa: number } {
  const percentage = full > 0 ? (obtained / full) * 100 : 0;

  if (percentage >= 80) return { grade: 'A+', gpa: 5.0 };
  if (percentage >= 70) return { grade: 'A', gpa: 4.0 };
  if (percentage >= 60) return { grade: 'A-', gpa: 3.5 };
  if (percentage >= 50) return { grade: 'B', gpa: 3.0 };
  if (percentage >= 40) return { grade: 'C', gpa: 2.0 };
  if (percentage >= 33) return { grade: 'D', gpa: 1.0 };

  return { grade: 'F', gpa: 0.0 };
}

export async function getAuthUserCountByRole(
  role: UserRole,
): Promise<number> {
  await initializeDatabase();

  if (mongoDb) {
    return mongoDb.collection('users').countDocuments({ role });
  }

  return devAuthDb.user.filter((user) => user.role === role).length;
}

export async function listAllAuthUsers(): Promise<Record<string, unknown>[]> {
  await initializeDatabase();

  if (mongoDb) {
    const docs = await mongoDb
      .collection<Document>('users')
      .find({})
      .toArray();

    return docs.map((doc) => {
      const { _id, ...rest } = doc;

      return {
        ...rest,
        id:
          typeof rest.id === 'string' && rest.id.length > 0
            ? rest.id
            : String(_id),
      };
    });
  }

  return [...devAuthDb.user];
}

function buildUserIdFilter(userId: string): Document {
  return buildRecordIdFilter(userId);
}

export async function findAuthUserById(
  userId: string,
): Promise<Record<string, unknown> | null> {
  await initializeDatabase();

  if (mongoDb) {
    const doc = await mongoDb
      .collection<Document>('users')
      .findOne(buildUserIdFilter(userId));

    if (!doc) return null;

    const { _id, ...rest } = doc;

    return {
      ...rest,
      id:
        typeof rest.id === 'string' && rest.id.length > 0
          ? rest.id
          : String(_id),
    };
  }

  return devAuthDb.user.find((user) => user.id === userId) ?? null;
}

export async function findAuthUserByEmail(
  email: string,
): Promise<Record<string, unknown> | null> {
  await initializeDatabase();

  const normalizedEmail = email.trim().toLowerCase();

  if (mongoDb) {
    const doc = await mongoDb
      .collection<Document>('users')
      .findOne({ email: normalizedEmail });

    if (!doc) return null;

    const { _id, ...rest } = doc;

    return {
      ...rest,
      id:
        typeof rest.id === 'string' && rest.id.length > 0
          ? rest.id
          : String(_id),
    };
  }

  return (
    devAuthDb.user.find(
      (user) =>
        String(user.email || '').toLowerCase() === normalizedEmail,
    ) ?? null
  );
}

export async function updateAuthUserFields(
  userId: string,
  patch: Record<string, unknown>,
): Promise<void> {
  await initializeDatabase();

  if (mongoDb) {
    await mongoDb
      .collection<Document>('users')
      .updateOne(
        buildUserIdFilter(userId),
        {
          $set: {
            ...patch,
            updatedAt: new Date(),
          },
        },
      );

    return;
  }

  const index = devAuthDb.user.findIndex(
    (user) => user.id === userId,
  );

  if (index >= 0) {
    devAuthDb.user[index] = {
      ...devAuthDb.user[index],
      ...patch,
      updatedAt: new Date(),
    };

    await persistDevStore();
  }
}
