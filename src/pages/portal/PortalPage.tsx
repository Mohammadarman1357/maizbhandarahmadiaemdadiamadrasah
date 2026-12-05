import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  Crown,
  GraduationCap,
  Lock,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import { apiRequest, setInMemoryToken } from '../../lib/api';
import type { AuthUser, Locale } from '../../types';
import { AdminDashboard } from './AdminDashboard';
import { GuardianDashboard } from './GuardianDashboard';
import {
  AccessDeniedScreen,
  PendingApprovalScreen,
  RejectedAccountScreen,
} from './PortalStatusScreens';
import { getDashboardPathForRole } from './PortalTypes';
import { PrincipalDashboard } from './PrincipalDashboard';
import { StudentDashboard } from './StudentDashboard';
import { TeacherDashboard } from './TeacherDashboard';

export type PortalRouteMode =
  | 'auto'
  | 'register'
  | 'student'
  | 'teacher'
  | 'principal'
  | 'admin'
  | 'guardian';

type LoginPortalRole = 'student' | 'teacher' | 'principal' | 'super_admin';

const PORTAL_COPY = {
  bn: {
    backSite: 'মাদ্রাসা ওয়েবসাইটে ফিরুন (/bn)',
    portalSubtitle: 'পোর্টাল লগইন ও নিবন্ধন',
    headingSignIn: 'প্রাতিষ্ঠানিক পোর্টাল প্রবেশ',
    headingSetup: 'প্রাথমিক সুপার অ্যাডমিন সেটআপ',
    headingRegister: 'নতুন শিক্ষার্থী নিবন্ধন',
    roles: {
      student: { label: 'শিক্ষার্থী', desc: 'উপস্থিতি, পাঠ্যসূচি ও ফলাফল' },
      teacher: { label: 'শিক্ষক', desc: 'হাজিরা ও নম্বর এন্ট্রি পোর্টাল' },
      principal: { label: 'অধ্যক্ষ', desc: 'প্রাতিষ্ঠানিক তদারকি ও ভর্তি পর্যালোচনা' },
      super_admin: { label: 'সুপার অ্যাডমিন', desc: 'সিএমএস, অনুমোদন ও পূর্ণ নিয়ন্ত্রণ' },
    },
    signInTab: 'সাইন ইন',
    registerTab: 'শিক্ষার্থী নিবন্ধন',
    identifierLabel: 'ইমেইল ঠিকানা',
    superAdminIdLabel: 'সুপার অ্যাডমিন ইমেইল বা আইডি',
    passwordLabel: 'পাসওয়ার্ড',
    confirmPasswordLabel: 'পাসওয়ার্ড নিশ্চিত করুন',
    fullNameLabel: 'পূর্ণ নাম',
    phoneLabel: 'মোবাইল নম্বর',
    guardianNameLabel: 'অভিভাবকের নাম',
    guardianPhoneLabel: 'অভিভাবকের মোবাইল',
    addressLabel: 'বর্তমান ঠিকানা',
    signInBtn: 'পোর্টালে প্রবেশ করুন',
    signingInBtn: 'যাচাই করা হচ্ছে...',
    registerBtn: 'নিবন্ধন আবেদন জমা দিন',
    registeringBtn: 'জমা দেওয়া হচ্ছে...',
    pendingNoteStudent:
      'নতুন শিক্ষার্থী নিবন্ধন স্বয়ংক্রিয়ভাবে "অপেক্ষমাণ" অবস্থায় সংরক্ষিত হয়। অ্যাডমিন অনুমোদনের পর ড্যাশবোর্ড সচল হবে।',
    provisionNoteTeacher:
      'শিক্ষক ও অধ্যক্ষ অ্যাকাউন্ট কেবল অনুমোদিত প্রশাসকের মাধ্যমে তৈরি হয় এবং অনুমোদনের আগ পর্যন্ত অপেক্ষমাণ থাকে।',
    superAdminNote:
      'বিদ্যমান সুপার অ্যাডমিন ক্রেডেনশিয়াল ও অনুমোদিত অ্যাডমিন অ্যাকাউন্টের জন্য।',
  },
  en: {
    backSite: 'Back to Madrasah Website (/en)',
    portalSubtitle: 'Portal Sign In & Access',
    headingSignIn: 'Institutional Portal Sign In',
    headingSetup: 'Initial Super Admin Setup',
    headingRegister: 'Student Portal Registration',
    roles: {
      student: { label: 'Student', desc: 'Attendance, subjects & exam results' },
      teacher: { label: 'Teacher', desc: 'Class attendance & marks entry' },
      principal: { label: 'Principal', desc: 'Academic oversight & admissions' },
      super_admin: { label: 'Super Admin', desc: 'CMS, approvals & governance' },
    },
    signInTab: 'Sign In',
    registerTab: 'Student Registration',
    identifierLabel: 'Email Address',
    superAdminIdLabel: 'Super Admin Email or ID',
    passwordLabel: 'Password',
    confirmPasswordLabel: 'Confirm Password',
    fullNameLabel: 'Full Name',
    phoneLabel: 'Phone Number',
    guardianNameLabel: 'Guardian Name',
    guardianPhoneLabel: 'Guardian Phone',
    addressLabel: 'Residential Address',
    signInBtn: 'Sign In to Portal',
    signingInBtn: 'Signing In...',
    registerBtn: 'Submit Registration',
    registeringBtn: 'Submitting...',
    pendingNoteStudent:
      'New student registrations are placed in Pending status until reviewed and approved by the Madrasah Administration.',
    provisionNoteTeacher:
      'Teacher and Principal accounts are provisioned by authorized administrators and remain pending until approved.',
    superAdminNote:
      'For existing Super Admin credentials and authorized CMS administrators.',
  },
  ar: {
    backSite: 'العودة إلى موقع المدرسة (/ar)',
    portalSubtitle: 'دخول البوابة والتسجيل',
    headingSignIn: 'تسجيل الدخول إلى البوابة المؤسسية',
    headingSetup: 'الإعداد الأولي للمشرف الأعلى',
    headingRegister: 'تسجيل طالب جديد',
    roles: {
      student: { label: 'الطالب', desc: 'الحضور والمواد ونتائج الامتحانات' },
      teacher: { label: 'المعلم', desc: 'تسجيل الحضور وإدخال الدرجات' },
      principal: { label: 'المدير', desc: 'الإشراف الأكاديمي ومراجعة القبول' },
      super_admin: { label: 'المشرف الأعلى', desc: 'إدارة المحتوى والموافقات والصلاحيات' },
    },
    signInTab: 'تسجيل الدخول',
    registerTab: 'تسجيل طالب',
    identifierLabel: 'البريد الإلكتروني',
    superAdminIdLabel: 'بريد أو معرف المشرف الأعلى',
    passwordLabel: 'كلمة المرور',
    confirmPasswordLabel: 'تأكيد كلمة المرور',
    fullNameLabel: 'الاسم الكامل',
    phoneLabel: 'رقم الهاتف',
    guardianNameLabel: 'اسم ولي الأمر',
    guardianPhoneLabel: 'هاتف ولي الأمر',
    addressLabel: 'العنوان الحالي',
    signInBtn: 'دخول البوابة',
    signingInBtn: 'جارٍ التحقق...',
    registerBtn: 'إرسال طلب التسجيل',
    registeringBtn: 'جارٍ الإرسال...',
    pendingNoteStudent:
      'تُحفظ طلبات تسجيل الطلاب الجدد بحالة "قيد الانتظار" حتى تتم مراجعتها والموافقة عليها من قِبل الإدارة.',
    provisionNoteTeacher:
      'يتم إنشاء حسابات المعلمين والمدير بواسطة الإدارة المصرح لها وتبقى قيد الانتظار حتى الموافقة.',
    superAdminNote: 'لحساب المشرف الأعلى الحالي ومسؤولي إدارة المحتوى المعتمدين.',
  },
} as const;

export function PortalPage({ routeMode = 'auto' }: { routeMode?: PortalRouteMode }) {
  const { user, loadingSession, hydrateSession, setAuthUser, publicData } = useAppContext();
  const navigate = useNavigate();

  const [portalLang, setPortalLang] = useState<Locale>('bn');
  const [statusLoading, setStatusLoading] = useState(true);
  const [initialized, setInitialized] = useState(true);

  const initialRole: LoginPortalRole =
    routeMode === 'teacher'
      ? 'teacher'
      : routeMode === 'principal'
      ? 'principal'
      : routeMode === 'admin'
      ? 'super_admin'
      : 'student';

  const [selectedRole, setSelectedRole] = useState<LoginPortalRole>(initialRole);
  const [authTab, setAuthTab] = useState<'login' | 'register'>(
    routeMode === 'register' ? 'register' : 'login'
  );

  // Login / Setup fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Student registration extra fields
  const [phone, setPhone] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [address, setAddress] = useState('');

  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setSelectedRole(initialRole);
    if (routeMode === 'register') {
      setSelectedRole('student');
      setAuthTab('register');
    }
  }, [initialRole, routeMode]);

  useEffect(() => {
    apiRequest<{ superAdminExists: boolean; initialized: boolean }>('/api/setup/status')
      .then((res) => {
        setInitialized(Boolean(res.initialized ?? res.superAdminExists));
      })
      .catch(() => {})
      .finally(() => setStatusLoading(false));
  }, []);

  if (loadingSession) {
    return (
      <div className="min-h-screen bg-[var(--theme-canvas)] flex items-center justify-center p-6 text-sm text-[var(--theme-muted)]">
        Verifying session...
      </div>
    );
  }

  // Authenticated User Status & Strict Role Route Guards
  if (user) {
    if (user.status === 'pending') {
      return <PendingApprovalScreen user={user} />;
    }
    if (user.status === 'rejected' || user.status === 'inactive') {
      return <RejectedAccountScreen user={user} />;
    }

    if (routeMode === 'auto' || routeMode === 'register') {
      return <Navigate to={getDashboardPathForRole(user.role)} replace />;
    }

    if (routeMode === 'admin') {
      if (user.role === 'super_admin' || user.role === 'admin' || user.role === 'editor') {
        return <AdminDashboard />;
      }
      return <AccessDeniedScreen user={user} requiredSection="Super Admin / Admin CMS Console" />;
    }

    if (routeMode === 'principal') {
      if (user.role === 'principal') {
        return <PrincipalDashboard />;
      }
      return <AccessDeniedScreen user={user} requiredSection="Principal Portal" />;
    }

    if (routeMode === 'teacher') {
      if (user.role === 'teacher') {
        return <TeacherDashboard />;
      }
      return <AccessDeniedScreen user={user} requiredSection="Teacher Portal" />;
    }

    if (routeMode === 'student') {
      if (user.role === 'student') {
        return <StudentDashboard />;
      }
      return <AccessDeniedScreen user={user} requiredSection="Student Portal" />;
    }

    if (routeMode === 'guardian') {
      if (user.role === 'guardian') {
        return <GuardianDashboard />;
      }
      return <AccessDeniedScreen user={user} requiredSection="Guardian Portal" />;
    }
  }

  const copy = PORTAL_COPY[portalLang];
  const isRtl = portalLang === 'ar';

  const handleSetupSuperAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }
    try {
      setSubmitting(true);
      setAuthError(null);
      const res = await apiRequest<{ token: string; user: AuthUser }>('/api/setup/super-admin', {
        method: 'POST',
        body: JSON.stringify({ name, email, password }),
      });
      setAuthUser(res.user, res.token || undefined);
      setInitialized(true);
      const hydrated = await hydrateSession();
      if (hydrated) {
        navigate(getDashboardPathForRole(hydrated.role), { replace: true });
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to complete Super Admin setup.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setAuthError(null);
      const res = await apiRequest<{ token?: string; user?: AuthUser }>('/api/auth/portal-login', {
        method: 'POST',
        body: JSON.stringify({
          identifier: email.trim(),
          password,
        }),
      });
      if (res.token) {
        setInMemoryToken(res.token);
      }
      const hydrated = await hydrateSession();
      if (!hydrated) {
        throw new Error('Signed in, but unable to hydrate session. Please check browser cookies.');
      }
      if (hydrated.status === 'active') {
        navigate(getDashboardPathForRole(hydrated.role), { replace: true });
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Invalid credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStudentRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }
    try {
      setSubmitting(true);
      setAuthError(null);
      const res = await apiRequest<{ token?: string; user: AuthUser }>('/api/auth/register-student', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          phone: phone.trim(),
          guardianName: guardianName.trim(),
          guardianPhone: guardianPhone.trim(),
          address: address.trim(),
        }),
      });
      setAuthUser(res.user, res.token || undefined);
      await hydrateSession();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to complete student registration.');
    } finally {
      setSubmitting(false);
    }
  };

  const instName =
    portalLang === 'ar'
      ? publicData?.settings?.arabicName || 'المدرسة الاحمدية الامدادية بمائجبهندار'
      : publicData?.settings?.institutionName?.[portalLang] ||
        'Maizbhandar Ahmadia Emdadia Madrasah';

  const roleCards: {
    id: LoginPortalRole;
    icon: React.ReactNode;
    label: string;
    desc: string;
  }[] = [
    {
      id: 'student',
      icon: <GraduationCap className="w-4 h-4" />,
      label: copy.roles.student.label,
      desc: copy.roles.student.desc,
    },
    {
      id: 'teacher',
      icon: <BookOpen className="w-4 h-4" />,
      label: copy.roles.teacher.label,
      desc: copy.roles.teacher.desc,
    },
    {
      id: 'principal',
      icon: <Crown className="w-4 h-4" />,
      label: copy.roles.principal.label,
      desc: copy.roles.principal.desc,
    },
    {
      id: 'super_admin',
      icon: <ShieldCheck className="w-4 h-4" />,
      label: copy.roles.super_admin.label,
      desc: copy.roles.super_admin.desc,
    },
  ];

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      lang={portalLang}
      className="min-h-screen bg-[var(--theme-canvas)] text-[var(--theme-text)] flex flex-col justify-center items-center px-4 py-10"
    >
      <div className="w-full max-w-2xl bg-[var(--theme-surface)] border border-[var(--theme-border)] p-6 sm:p-8 space-y-6 card-radius shadow-sm">
        {/* Top Row: Return link & Portal Language Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--theme-border)] pb-4">
          <Link
            to={`/${portalLang}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--theme-primary)] hover:underline"
          >
            <ArrowLeft className={`w-3.5 h-3.5 ${isRtl ? 'rotate-180' : ''}`} />
            <span>{copy.backSite}</span>
          </Link>

          <div className="inline-flex border border-[var(--theme-border)] bg-[var(--theme-canvas)] p-0.5 btn-radius">
            {(['bn', 'en', 'ar'] as const).map((lng) => (
              <button
                key={lng}
                type="button"
                onClick={() => setPortalLang(lng)}
                className={`px-2.5 py-1 text-xs font-semibold cursor-pointer btn-radius transition-colors ${
                  portalLang === lng
                    ? 'bg-[var(--theme-primary)] text-white'
                    : 'text-[var(--theme-muted)] hover:text-[var(--theme-primary)]'
                }`}
              >
                {lng === 'bn' ? 'বাংলা' : lng === 'en' ? 'EN' : 'العربية'}
              </button>
            ))}
          </div>
        </div>

        {/* Institutional Header */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-[var(--theme-secondary)]">
            {!statusLoading && !initialized ? <ShieldCheck className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
            <span className="text-xs font-semibold tracking-wide">
              {instName} · {copy.portalSubtitle}
            </span>
          </div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-[var(--theme-primary)]">
            {!statusLoading && !initialized
              ? copy.headingSetup
              : selectedRole === 'student' && authTab === 'register'
              ? copy.headingRegister
              : copy.headingSignIn}
          </h1>
        </div>

        {authError && (
          <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-700 card-radius">{authError}</div>
        )}

        {statusLoading ? (
          <div className="py-8 text-center text-xs text-[var(--theme-muted)]">Checking portal status...</div>
        ) : !initialized ? (
          <form onSubmit={handleSetupSuperAdmin} className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1">Super Admin Full Name</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Super Administrator"
                className="w-full px-3.5 py-2.5 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] focus:border-[var(--theme-primary)] focus:outline-none btn-radius"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Official Email Address</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="superadmin@maizbhandarmadrasah.edu.bd"
                className="w-full px-3.5 py-2.5 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] focus:border-[var(--theme-primary)] focus:outline-none btn-radius"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Password (min 8 characters)</label>
                <input
                  required
                  minLength={8}
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] focus:border-[var(--theme-primary)] focus:outline-none btn-radius"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Confirm Password</label>
                <input
                  required
                  minLength={8}
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] focus:border-[var(--theme-primary)] focus:outline-none btn-radius"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 bg-[var(--theme-primary)] text-white text-sm font-semibold hover:opacity-95 cursor-pointer btn-radius"
            >
              {submitting ? 'Provisioning Super Admin...' : 'Initialize Super Admin Account'}
            </button>
          </form>
        ) : (
          <div className="space-y-6">
            {/* 4 Role Selector Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5" role="tablist" aria-label="Portal Role Selector">
              {roleCards.map((rc) => {
                const active = selectedRole === rc.id;
                return (
                  <button
                    key={rc.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setSelectedRole(rc.id);
                      setAuthError(null);
                      if (rc.id !== 'student') setAuthTab('login');
                    }}
                    className={`p-3 border text-start transition-colors cursor-pointer card-radius space-y-1 ${
                      active
                        ? 'bg-[var(--theme-primary)] text-white border-[var(--theme-primary)]'
                        : 'bg-[var(--theme-canvas)] text-[var(--theme-text)] border-[var(--theme-border)] hover:border-[var(--theme-primary)]'
                    }`}
                  >
                    <div className={`flex items-center gap-1.5 text-xs font-semibold ${active ? 'text-[var(--theme-accent)]' : 'text-[var(--theme-primary)]'}`}>
                      {rc.icon}
                      <span>{rc.label}</span>
                    </div>
                    <p className={`text-[11px] leading-snug ${active ? 'text-white/85' : 'text-[var(--theme-muted)]'}`}>
                      {rc.desc}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Student Sign In / Register Switcher */}
            {selectedRole === 'student' && (
              <div className="flex gap-2 border-b border-[var(--theme-border)] pb-3">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('login');
                    setAuthError(null);
                  }}
                  className={`px-4 py-1.5 text-xs font-semibold cursor-pointer btn-radius ${
                    authTab === 'login'
                      ? 'bg-[var(--theme-secondary)] text-white'
                      : 'border border-[var(--theme-border)] text-[var(--theme-text)]'
                  }`}
                >
                  {copy.signInTab}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('register');
                    setAuthError(null);
                  }}
                  className={`inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold cursor-pointer btn-radius ${
                    authTab === 'register'
                      ? 'bg-[var(--theme-secondary)] text-white'
                      : 'border border-[var(--theme-border)] text-[var(--theme-text)]'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>{copy.registerTab}</span>
                </button>
              </div>
            )}

            {selectedRole === 'student' && authTab === 'register' ? (
              <form onSubmit={handleStudentRegister} className="space-y-4">
                <div className="p-3 bg-[var(--theme-sage)]/60 border border-[var(--theme-border)] text-xs text-[var(--theme-primary)] card-radius">
                  {copy.pendingNoteStudent}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium mb-1">{copy.fullNameLabel} *</label>
                    <input
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] focus:border-[var(--theme-primary)] focus:outline-none btn-radius"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">{copy.identifierLabel} *</label>
                    <input
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] focus:border-[var(--theme-primary)] focus:outline-none btn-radius"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">{copy.phoneLabel}</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] focus:border-[var(--theme-primary)] focus:outline-none btn-radius tabular-nums-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">{copy.guardianNameLabel}</label>
                    <input
                      value={guardianName}
                      onChange={(e) => setGuardianName(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] focus:border-[var(--theme-primary)] focus:outline-none btn-radius"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">{copy.guardianPhoneLabel}</label>
                    <input
                      type="tel"
                      value={guardianPhone}
                      onChange={(e) => setGuardianPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] focus:border-[var(--theme-primary)] focus:outline-none btn-radius tabular-nums-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">{copy.addressLabel}</label>
                    <input
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] focus:border-[var(--theme-primary)] focus:outline-none btn-radius"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">{copy.passwordLabel} (min 8) *</label>
                    <input
                      required
                      minLength={8}
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] focus:border-[var(--theme-primary)] focus:outline-none btn-radius"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">{copy.confirmPasswordLabel} *</label>
                    <input
                      required
                      minLength={8}
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] focus:border-[var(--theme-primary)] focus:outline-none btn-radius"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 bg-[var(--theme-primary)] text-white text-sm font-semibold hover:bg-[var(--theme-primary-dark)] cursor-pointer btn-radius"
                >
                  {submitting ? copy.registeringBtn : copy.registerBtn}
                </button>
              </form>
            ) : (
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="p-3 bg-[var(--theme-canvas)] border border-[var(--theme-border)] text-xs text-[var(--theme-muted)] card-radius">
                  {selectedRole === 'super_admin'
                    ? copy.superAdminNote
                    : selectedRole === 'student'
                    ? copy.pendingNoteStudent
                    : copy.provisionNoteTeacher}
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">
                    {selectedRole === 'super_admin' ? copy.superAdminIdLabel : copy.identifierLabel}
                  </label>
                  <input
                    required
                    type={selectedRole === 'super_admin' ? 'text' : 'email'}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={
                      selectedRole === 'super_admin'
                        ? 'superadmin@maizbhandarmadrasah.edu.bd'
                        : 'user@maizbhandarmadrasah.edu.bd'
                    }
                    className="w-full px-3.5 py-2.5 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] focus:border-[var(--theme-primary)] focus:outline-none btn-radius"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">{copy.passwordLabel}</label>
                  <input
                    required
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] focus:border-[var(--theme-primary)] focus:outline-none btn-radius"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 bg-[var(--theme-primary)] text-white text-sm font-semibold hover:bg-[var(--theme-primary-dark)] cursor-pointer btn-radius"
                >
                  {submitting ? copy.signingInBtn : copy.signInBtn}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
