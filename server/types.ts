export type Locale = 'bn' | 'en' | 'ar';

export interface BilingualText {
  bn: string;
  en: string;
  ar?: string;
  arVerified?: boolean;
}

export type LocalizedText = BilingualText;

export type UserRole =
  | 'super_admin'
  | 'admin'
  | 'editor'
  | 'principal'
  | 'teacher'
  | 'student'
  | 'guardian';

export type AccountStatus = 'pending' | 'active' | 'rejected' | 'inactive';

export type PermissionKey =
  | '*'
  | 'cms:identity'
  | 'cms:theme'
  | 'cms:pages'
  | 'cms:publish'
  | 'cms:navigation'
  | 'cms:media'
  | 'cms:institutional'
  | 'cms:verification'
  | 'users:manage'
  | 'roles:manage'
  | 'audit:read'
  | 'academics:manage'
  | 'admissions:manage';

export interface RoleDefinition {
  id: string;
  role: UserRole;
  label: BilingualText;
  description: string;
  permissions: PermissionKey[];
  isSystem: boolean;
  updatedAt: string;
}

export interface UserAccountRecord {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  status: AccountStatus;
  banned?: boolean;
  linkedEntityId?: string;
  customPermissions?: PermissionKey[];
  rejectionReason?: string;
  approvedBy?: string;
  approvedAt?: string;
  rejectedBy?: string;
  rejectedAt?: string;
  registrationMeta?: {
    phone?: string;
    guardianName?: string;
    guardianPhone?: string;
    classId?: string;
    address?: string;
    note?: string;
    requestedAt?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface SiteSettings {
  id: string;
  institutionName: BilingualText;
  shortName: BilingualText;
  arabicName: string;
  arabicNameVerified?: boolean;
  bismillahArabic: string;
  bismillahEn: string;
  tagline: BilingualText;
  description: BilingualText;
  founderAttribution: BilingualText;
  primaryLogoUrl: string;
  alternateLogoUrl: string;
  faviconUrl: string;
  location: BilingualText;
  address: BilingualText;
  officeHours: BilingualText;
  phone: string;
  secondaryPhones: string[];
  email: string;
  socialLinks: {
    facebook: string;
    youtube: string;
    website: string;
  };
  copyright: BilingualText;
  announcement: BilingualText;
  seoDefaults: {
    title: BilingualText;
    description: BilingualText;
    ogImageUrl: string;
    googleSiteVerification?: string;
  };
  updatedAt: string;
}

export interface ThemePalette {
  canvas: string;
  surface: string;
  sage: string;
  text: string;
  mutedText: string;
  border: string;
  primary: string;
  primaryDark: string;
  secondary: string;
  highlight: string;
  accent: string;
}

export interface ThemeSettings {
  id: string;
  activePresetName: string;
  mode: 'light' | 'dark';
  light: ThemePalette;
  dark: ThemePalette;
  typography: {
    banglaFont: 'Hind Siliguri' | 'Noto Sans Bengali';
    englishFont: 'Poppins' | 'Inter';
    arabicFont?: 'Noto Naskh Arabic' | 'Amiri';
    editorialFont: 'Cormorant Garamond' | 'Georgia';
    baseSizePx: number;
    headingScale: number;
  };
  buttonStyle: 'sharp' | 'subtle' | 'pill';
  surfaceRadiusPx: number;
  updatedAt: string;
}

export type BlockType =
  | 'hero'
  | 'rich_text'
  | 'image_gallery'
  | 'video_embed'
  | 'cta'
  | 'statistics'
  | 'profile_statement'
  | 'management_directory'
  | 'teachers_directory'
  | 'announcements_notices'
  | 'events_list'
  | 'downloadable_documents'
  | 'data_table'
  | 'sacred_quotes_testimonials'
  | 'faq_accordion'
  | 'custom_section';

export interface SectionData {
  id: string;
  pageId: string;
  order: number;
  blockType: BlockType;
  layoutVariant: 'default' | 'split' | 'centered' | 'bordered' | 'dark';
  visible: boolean;
  backgroundStyle: 'canvas' | 'surface' | 'primary' | 'accent';
  title: BilingualText;
  subtitle: BilingualText;
  content: {
    bn: Record<string, unknown>;
    en: Record<string, unknown>;
    ar?: Record<string, unknown>;
    arVerified?: boolean;
  };
  imageUrl?: string;
  backgroundImageUrl?: string;
  ctaPrimary?: { label: BilingualText; href: string };
  ctaSecondary?: { label: BilingualText; href: string };
  updatedAt: string;
}

export type PublishStatus = 'draft' | 'published' | 'unpublished';

export interface RevisionSnapshot {
  id: string;
  entityType: 'page' | 'institutional_profile' | 'theme' | 'settings';
  entityId: string;
  summary: string;
  snapshot: unknown;
  createdBy: string;
  createdByName: string;
  createdAt: string;
}

export interface CmsPage {
  id: string;
  slug: string;
  isSystemPage: boolean;
  pageKind: 'home' | 'institutional' | 'custom';
  title: BilingualText;
  subtitle: BilingualText;
  bannerImageUrl?: string;
  status: PublishStatus;
  scheduledAt?: string;
  showInNav: boolean;
  seo: {
    title: BilingualText;
    description: BilingualText;
    ogImageUrl?: string;
  };
  sections: SectionData[];
  createdAt: string;
  updatedAt: string;
}

export interface NavItemNode {
  id: string;
  location: 'header' | 'footer';
  groupKey?: string;
  label: BilingualText;
  href: string;
  isExternal: boolean;
  order: number;
  visible: boolean;
  children?: {
    id: string;
    label: BilingualText;
    href: string;
    isExternal: boolean;
    order: number;
    visible: boolean;
  }[];
}

export interface MediaAsset {
  id: string;
  title: BilingualText;
  alt: BilingualText;
  folder: 'campus' | 'leadership' | 'documents' | 'branding' | 'events' | 'general';
  category: 'image' | 'document';
  mimeType: string;
  sizeBytes: number;
  url: string;
  storageProvider: 'local-asset' | 'imgbb' | 'mongodb-binary' | 'external-url';
  createdBy: string;
  createdAt: string;
}

export interface DocumentRecord {
  id: string;
  title: BilingualText;
  description: BilingualText;
  category: 'admission' | 'academic' | 'exam' | 'policy' | 'notice';
  fileUrl: string;
  fileName: string;
  mimeType: string;
  sizeLabel: string;
  downloadCount: number;
  status: PublishStatus;
  order: number;
  updatedAt: string;
}

export interface ManagementMember {
  id: string;
  boardType: 'central_board' | 'managing_committee';
  serial: BilingualText;
  name: BilingualText;
  designation: BilingualText;
  phone: BilingualText;
  photoUrl?: string;
  order: number;
  active: boolean;
  hasDiscrepancy?: boolean;
  verificationNote?: string;
  updatedAt: string;
}

export interface TeacherRecord {
  id: string;
  serial: BilingualText;
  employeeId: string;
  name: BilingualText;
  designation: BilingualText;
  qualifications: BilingualText;
  phone: BilingualText;
  email: string;
  photoUrl?: string;
  assignedClassIds: string[];
  assignedSubjectIds: string[];
  order: number;
  active: boolean;
  status: 'active' | 'on_leave' | 'inactive';
  hasDiscrepancy?: boolean;
  verificationNote?: string;
  updatedAt: string;
}

export interface InstitutionalProfileModule {
  id: string;
  key:
    | 'cover_identity'
    | 'founder_message'
    | 'president_statement'
    | 'head_statement'
    | 'admission_rules'
    | 'exam_rules'
    | 'marks_distribution'
    | 'institutional_rules'
    | 'guardian_guidelines'
    | 'student_instructions'
    | 'classroom_discipline'
    | 'parent_guidance'
    | 'history_heritage'
    | 'privacy_policy';
  title: BilingualText;
  subtitle: BilingualText;
  portraitUrl?: string;
  verificationStatus: 'verified' | 'pending_verification';
  status: PublishStatus;
  dataBn: Record<string, unknown>;
  dataEn: Record<string, unknown>;
  dataAr?: Record<string, unknown>;
  arVerified?: boolean;
  updatedAt: string;
}

export interface VerificationIssue {
  id: string;
  issueCode: string;
  sourcePages: string;
  moduleKey: string;
  title: BilingualText;
  description: BilingualText;
  originalValues: {
    label: string;
    valueBn?: string;
    valueEn?: string;
  }[];
  status: 'pending_verification' | 'resolved';
  resolutionNote?: string;
  resolvedBy?: string;
  resolvedAt?: string;
}

export interface AnnouncementNotice {
  id: string;
  title: BilingualText;
  body: BilingualText;
  category: 'general' | 'academic' | 'exam' | 'admission' | 'urgent';
  publishedAt: string;
  isPinned: boolean;
  isImportantHighlight: boolean;
  status: PublishStatus;
  scheduledAt?: string;
}

export interface EventRecord {
  id: string;
  slug: string;
  title: BilingualText;
  summary: BilingualText;
  body: BilingualText;
  location: BilingualText;
  eventDate: string;
  eventTime: string;
  eventStatus: 'upcoming' | 'past';
  imageUrl: string;
  status: PublishStatus;
}

export interface NewsArticleRecord {
  id: string;
  slug: string;
  title: BilingualText;
  summary: BilingualText;
  body: BilingualText;
  category: BilingualText;
  author: string;
  publishedAt: string;
  imageUrl: string;
  isFeatured: boolean;
  status: PublishStatus;
}

export interface GalleryPhotoRecord {
  id: string;
  title: BilingualText;
  caption: BilingualText;
  category: 'campus' | 'academics' | 'prayer' | 'events';
  imageUrl: string;
  capturedAt: string;
  status: PublishStatus;
  order: number;
}

export interface StudentRecord {
  id: string;
  studentCode: string;
  registrationNumber?: string;
  name: string;
  nameBn: string;
  gender: 'male' | 'female';
  dateOfBirth: string;
  classId: string;
  sectionId: string;
  sessionId: string;
  rollNumber: string;
  guardianId?: string;
  guardianName: string;
  guardianPhone: string;
  address: string;
  admissionDate: string;
  status: 'active' | 'graduated' | 'transferred' | 'inactive';
}

export interface GuardianRecord {
  id: string;
  name: string;
  nameBn: string;
  relation: string;
  phone: string;
  email: string;
  address: string;
  studentIds: string[];
  status: 'active' | 'inactive';
}

export interface AcademicSessionRecord {
  id: string;
  name: string;
  year: string;
  isActive: boolean;
  startDate: string;
  endDate: string;
}

export interface ClassRecord {
  id: string;
  name: string;
  nameBn: string;
  nameAr?: string;
  level: string;
  shift: 'morning' | 'day';
  order: number;
  active?: boolean;
  classTeacherId?: string;
  academicSessionId?: string;
}

export interface SectionRecord {
  id: string;
  classId: string;
  name: string;
  capacity: number;
}

export interface SubjectRecord {
  id: string;
  code: string;
  name: string;
  nameBn: string;
  nameAr?: string;
  classId: string;
  teacherId?: string;
  fullMarks: number;
  passMarks: number;
  type?: 'compulsory' | 'optional';
  active?: boolean;
}

export interface GradingPolicyRecord {
  id: string;
  name: string;
  nameBn: string;
  classIds: string[];
  examTypes: string[];
  passPercent: number;
  active: boolean;
  rules: {
    minPercent: number;
    maxPercent: number;
    grade: string;
    gpa: number;
  }[];
  updatedAt: string;
}

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'leave';

export interface AttendanceRecord {
  id: string;
  date: string;
  sessionId: string;
  classId: string;
  sectionId: string;
  studentId: string;
  status: AttendanceStatus;
  remarks?: string;
  recordedBy: string;
  updatedAt: string;
}

export interface ExaminationRecord {
  id: string;
  title: string;
  titleBn: string;
  titleAr?: string;
  description?: string;
  descriptionBn?: string;
  descriptionAr?: string;
  examType?: string;
  sessionId: string;
  classId: string;
  examDate: string;
  endDate?: string;
  instructions?: BilingualText;
  noticeUrl?: string;
  routine?: ExaminationRoutineItem[];
  status: 'draft' | 'scheduled' | 'ongoing' | 'completed' | 'result_pending' | 'published' | 'archived' | 'upcoming';
  publicationAt?: string;
}

export interface ExaminationRoutineItem {
  subjectId: string;
  examDate: string;
  startTime: string;
  endTime: string;
  durationMinutes?: number;
  room?: string;
  venue?: string;
  fullMarks?: number;
  passMarks?: number;
  instructions?: BilingualText;
}

export interface MarkRecord {
  id: string;
  examId: string;
  subjectId: string;
  studentId: string;
  obtainedMarks: number;
  fullMarks: number;
  grade: string;
  gpa: number;
  absent?: boolean;
  remarks?: string;
  status?: 'draft' | 'submitted' | 'approved' | 'rejected' | 'published';
  publishedAt?: string;
  reviewNote?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  enteredBy: string;
  updatedAt: string;
}

export interface AssignmentRecord {
  id: string;
  title: BilingualText;
  description: BilingualText;
  classId: string;
  subjectId: string;
  teacherId: string;
  dueDate: string;
  sessionId?: string;
  sectionId?: string;
  instructions?: BilingualText;
  attachmentUrl?: string;
  submissions?: {
    studentId: string;
    submittedAt: string;
    text?: string;
    attachmentUrl?: string;
    status: 'submitted' | 'evaluated';
    marks?: number;
    feedback?: string;
  }[];
  status: 'draft' | 'published' | 'closed';
  createdAt: string;
  updatedAt: string;
}

export interface FeeRecord {
  id: string;
  studentId: string;
  category: BilingualText;
  amount: number;
  paidAmount: number;
  dueDate: string;
  status: 'due' | 'partial' | 'paid';
  paymentHistory?: { id: string; amount: number; method: string; note?: string; paidAt: string }[];
  note?: string;
  updatedAt: string;
}

export interface LeaveRecord {
  id: string;
  requesterId: string;
  requesterRole: 'student' | 'teacher';
  requesterName?: string;
  leaveType?: BilingualText;
  reason: BilingualText;
  startDate: string;
  endDate: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CommunicationRecord {
  id: string;
  title: BilingualText;
  body: BilingualText;
  audience: 'all' | 'students' | 'teachers' | 'guardians' | 'principal';
  recipientIds?: string[];
  senderId?: string;
  readBy?: string[];
  status: 'draft' | 'published';
  createdAt: string;
  updatedAt: string;
}

export interface AdmissionApplication {
  id: string;
  trackingId: string;
  applicantName: string;
  applicantNameBn: string;
  dateOfBirth: string;
  gender: 'male' | 'female';
  programId: string;
  previousSchool?: string;
  guardianName: string;
  guardianRelation: string;
  guardianPhone: string;
  guardianEmail?: string;
  address: string;
  statement?: string;
  status: 'pending' | 'under_review' | 'approved' | 'rejected';
  reviewNotes?: string;
  submittedAt: string;
  updatedAt: string;
}

export interface ProgramItem {
  id: string;
  slug: string;
  title: BilingualText;
  subtitle: BilingualText;
  duration: BilingualText;
  shift: BilingualText;
  description: BilingualText;
  curriculum: BilingualText[];
  imageUrl: string;
  order: number;
  isPublished: boolean;
}

export interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  createdAt: string;
  status: 'new' | 'reviewed';
}

export interface AuditLogRecord {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId?: string;
  details: string;
  timestamp: string;
}

export interface BootstrapLockRecord {
  id?: string;
  lockKey: string;
  claimedByEmail?: string;
  claimedAt?: string;
}

export interface StoredBinaryFile {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  base64Data: string;
  createdAt: string;
}
