import type {
  AccountStatus,
  AnnouncementNotice,
  AuthUser,
  BilingualText,
  BlockType,
  CmsPage,
  DocumentRecord,
  EventRecord,
  GalleryPhotoRecord,
  InstitutionalProfileModule,
  ManagementMember,
  MediaAsset,
  NavItemNode,
  NewsArticleRecord,
  PermissionKey,
  ProgramItem,
  PublishStatus,
  RevisionSnapshot,
  RoleDefinition,
  SectionData,
  SiteSettings,
  TeacherRecord,
  ThemePalette,
  ThemeSettings,
  UserRole,
  VerificationIssue,
} from '../../types';

export interface AdminWorkspaceData {
  persistenceMode: 'mongodb' | 'local-file';
  imgbbConfigured: boolean;
  settings: SiteSettings;
  theme: ThemeSettings;
  pages: CmsPage[];
  navigation: NavItemNode[];
  media: MediaAsset[];
  documents: DocumentRecord[];
  institutionalProfiles: InstitutionalProfileModule[];
  managementMembers: ManagementMember[];
  teachers: TeacherRecord[];
  notices: AnnouncementNotice[];
  events: EventRecord[];
  news: NewsArticleRecord[];
  gallery: GalleryPhotoRecord[];
  programs: ProgramItem[];
  verificationItems: VerificationIssue[];
  revisions: RevisionSnapshot[];
  roles: RoleDefinition[];
  users: {
    id: string;
    email: string;
    name: string;
    role: UserRole;
    status: AccountStatus;
    banned?: boolean;
    linkedEntityId?: string;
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
    customPermissions?: PermissionKey[] | string;
    createdAt?: string;
    updatedAt?: string;
  }[];
  auditLogs: {
    id: string;
    actorId: string;
    actorName: string;
    actorRole: string;
    action: string;
    targetType: string;
    targetId?: string;
    details: string;
    timestamp: string;
  }[];
  students: {
    id: string;
    studentCode: string;
    name: string;
    nameBn: string;
    gender: 'male' | 'female';
    dateOfBirth: string;
    classId: string;
    sectionId: string;
    sessionId: string;
    rollNumber: string;
    registrationNumber?: string;
    guardianId?: string;
    guardianName: string;
    guardianPhone: string;
    address: string;
    admissionDate: string;
    status: 'active' | 'graduated' | 'transferred' | 'inactive';
  }[];
  guardians: {
    id: string;
    name: string;
    nameBn: string;
    relation: string;
    phone: string;
    email: string;
    address: string;
    studentIds: string[];
    status: 'active' | 'inactive';
  }[];
  academicSessions: {
    id: string;
    name: string;
    year: string;
    isActive: boolean;
    startDate: string;
    endDate: string;
  }[];
  classes: {
    id: string;
    name: string;
    nameBn: string;
    level: string;
    shift?: 'morning' | 'day';
    order: number;
  }[];
  sections: {
    id: string;
    classId: string;
    name: string;
    capacity: number;
  }[];
  subjects: {
    id: string;
    code: string;
    name: string;
    nameBn: string;
    classId: string;
    teacherId?: string;
    fullMarks: number;
    passMarks: number;
  }[];
  attendance: {
    id: string;
    date: string;
    sessionId: string;
    classId: string;
    sectionId: string;
    studentId: string;
    status: 'present' | 'absent' | 'late' | 'leave';
    remarks?: string;
  }[];
  examinations: {
    id: string;
    title: string;
    titleBn: string;
    sessionId: string;
    classId: string;
    examDate: string;
    status: 'draft' | 'scheduled' | 'ongoing' | 'completed' | 'result_pending' | 'published' | 'archived' | 'upcoming';
  }[];
  gradingPolicies: {
    id: string;
    name: string;
    nameBn: string;
    classIds: string[];
    examTypes: string[];
    passPercent: number;
    active: boolean;
    rules: { minPercent: number; maxPercent: number; grade: string; gpa: number }[];
    updatedAt: string;
  }[];
  marks: {
    id: string;
    examId: string;
    subjectId: string;
    studentId: string;
    obtainedMarks: number;
    fullMarks: number;
    grade: string;
    gpa: number;
  }[];
  assignments: {
    id: string;
    title: { bn: string; en: string };
    description: { bn: string; en: string };
    classId: string;
    subjectId: string;
    teacherId: string;
    dueDate: string;
    status: 'draft' | 'published' | 'closed';
  }[];
  fees: {
    id: string;
    studentId: string;
    category: { bn: string; en: string };
    amount: number;
    paidAmount: number;
    dueDate: string;
    status: 'due' | 'partial' | 'paid';
  }[];
  leaves: {
    id: string;
    requesterId: string;
    requesterRole: 'student' | 'teacher';
    reason: { bn: string; en: string };
    startDate: string;
    endDate: string;
    status: 'pending' | 'approved' | 'rejected';
  }[];
  communications: {
    id: string;
    title: { bn: string; en: string };
    body: { bn: string; en: string };
    audience: 'all' | 'students' | 'teachers' | 'guardians' | 'principal';
    status: 'draft' | 'published';
  }[];
  admissions: {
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
    updatedAt?: string;
  }[];
  inquiries: {
    id: string;
    name: string;
    email: string;
    phone: string;
    subject: string;
    message: string;
    createdAt: string;
    status: string;
  }[];
}

export function hasPerm(user: AuthUser | null, perm: PermissionKey): boolean {
  if (!user) return false;
  if (user.role === 'super_admin') return true;
  const perms = user.permissions || [];
  return perms.includes('*') || perms.includes(perm);
}

export function getDashboardPathForRole(role: UserRole): string {
  switch (role) {
    case 'super_admin':
    case 'admin':
    case 'editor':
      return '/portal/admin';
    case 'principal':
      return '/portal/principal';
    case 'teacher':
      return '/portal/teacher';
    case 'student':
      return '/portal/student';
    case 'guardian':
      return '/portal/guardian';
    default:
      return '/portal';
  }
}

export type {
  AccountStatus,
  AnnouncementNotice,
  AuthUser,
  BilingualText,
  BlockType,
  CmsPage,
  DocumentRecord,
  EventRecord,
  GalleryPhotoRecord,
  InstitutionalProfileModule,
  ManagementMember,
  MediaAsset,
  NavItemNode,
  NewsArticleRecord,
  PermissionKey,
  ProgramItem,
  PublishStatus,
  RevisionSnapshot,
  RoleDefinition,
  SectionData,
  SiteSettings,
  TeacherRecord,
  ThemePalette,
  ThemeSettings,
  UserRole,
  VerificationIssue,
};
