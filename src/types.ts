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

export interface AuthUser {
  id: string;
  userId?: string;
  email: string;
  name: string;
  role: UserRole;
  status: AccountStatus;
  linkedEntityId?: string;
  rejectionReason?: string;
  registrationMeta?: {
    phone?: string;
    guardianName?: string;
    guardianPhone?: string;
    classId?: string;
    address?: string;
    note?: string;
    requestedAt?: string;
  };
  permissions: PermissionKey[];
  createdAt?: string;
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

export type InstitutionalProfileKey =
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

export interface InstitutionalProfileModule {
  id: string;
  key: InstitutionalProfileKey;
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

export interface PublicBootstrapData {
  settings: SiteSettings;
  theme: ThemeSettings;
  navigation: NavItemNode[];
  pages: CmsPage[];
  institutionalProfiles: InstitutionalProfileModule[];
  profilesByKey: Record<string, InstitutionalProfileModule>;
  managementMembers: ManagementMember[];
  teachers: TeacherRecord[];
  programs: ProgramItem[];
  notices: AnnouncementNotice[];
  events: EventRecord[];
  news: NewsArticleRecord[];
  gallery: GalleryPhotoRecord[];
  documents: DocumentRecord[];
}
