import { useCallback, useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import {
  AlertTriangle,
  Award,
  BookOpen,
  CalendarCheck,
  FileText,
  GraduationCap,
  KeyRound,
  Layers,
  LayoutDashboard,
  Megaphone,
  Palette,
  ScrollText,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import { apiRequest } from '../../lib/api';
import { AdminAttendanceExamsPanel } from './AdminAcademicPanels';
import { AdminUsersRolesPanel } from './AdminUsersRolesPanel';
import { CmsBuilderMediaPanel } from './CmsBuilderMediaPanel';
import { CmsIdentityThemeNavPanel } from './CmsIdentityThemeNavPanel';
import { CmsInstitutionalAndVerificationPanel } from './CmsInstitutionalAndVerificationPanel';
import { PortalShell } from './PortalShell';
import type { AdminWorkspaceData } from './PortalTypes';
import { hasPerm } from './PortalTypes';

export function AdminDashboard() {
  const { user } = useAppContext();
  const [tab, setTab] = useState('overview');
  const [data, setData] = useState<AdminWorkspaceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [studentSearch, setStudentSearch] = useState('');
  const [admStatusFilter, setAdmStatusFilter] = useState<'all' | 'pending' | 'under_review' | 'approved' | 'rejected'>('all');
  const [admSearch, setAdmSearch] = useState('');
  const [auditSearch, setAuditSearch] = useState('');
  const [newStudent, setNewStudent] = useState({
    name: '',
    nameBn: '',
    gender: 'male' as 'male' | 'female',
    dateOfBirth: '2014-01-01',
    classId: 'cls-ebt5',
    sectionId: 'sec-ebt5-a',
    sessionId: 'sess-2026',
    rollNumber: '05',
    guardianName: '',
    guardianPhone: '',
    address: 'Fatikchhari, Chattogram',
  });

  const [newGuardian, setNewGuardian] = useState({
    name: '',
    nameBn: '',
    relation: 'Father',
    phone: '',
    email: '',
    address: 'Chattogram',
    studentIds: [] as string[],
  });

  const [newClass, setNewClass] = useState({ name: '', nameBn: '', level: 'Class 1', nameAr: '' });
  const [newSubject, setNewSubject] = useState({
    code: '',
    name: '',
    nameBn: '',
    nameAr: '',
    classId: 'cls-dak8',
    teacherId: '',
  });
  const [newPolicy, setNewPolicy] = useState({
    name: '',
    nameBn: '',
    passPercent: 33,
  });

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await apiRequest<AdminWorkspaceData>('/api/admin/workspace');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin workspace.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const navItems = [
    { id: 'overview', label: 'Overview', group: 'Workspace', icon: <LayoutDashboard className="w-4 h-4" /> },
    ...(hasPerm(user, 'cms:identity') || hasPerm(user, 'cms:theme') || hasPerm(user, 'cms:navigation')
      ? [{ id: 'cms-identity', label: 'Identity, Theme & Nav', group: 'CMS & Design', icon: <Palette className="w-4 h-4" /> }]
      : []),
    ...(hasPerm(user, 'cms:pages') || hasPerm(user, 'cms:media')
      ? [{ id: 'cms-builder', label: 'Page Builder & Media', group: 'CMS & Design', icon: <Layers className="w-4 h-4" /> }]
      : []),
    ...(hasPerm(user, 'cms:institutional')
      ? [{ id: 'cms-content', label: '11-Page Content & Boards', group: 'CMS & Design', icon: <FileText className="w-4 h-4" /> }]
      : []),
    ...(hasPerm(user, 'cms:verification')
      ? [{ id: 'verification', label: 'Verification Queue', group: 'CMS & Design', icon: <AlertTriangle className="w-4 h-4" /> }]
      : []),
    ...(hasPerm(user, 'admissions:manage')
      ? [{ id: 'admissions', label: 'Admissions & Inquiries', group: 'Operations & Academics', icon: <UserCheck className="w-4 h-4" /> }]
      : []),
    ...(hasPerm(user, 'academics:manage')
      ? [
          { id: 'students', label: 'Students', group: 'Operations & Academics', icon: <GraduationCap className="w-4 h-4" /> },
          { id: 'guardians', label: 'Guardians', group: 'Operations & Academics', icon: <Users className="w-4 h-4" /> },
          { id: 'academics', label: 'Classes & Subjects', group: 'Operations & Academics', icon: <BookOpen className="w-4 h-4" /> },
          { id: 'attendance', label: 'Attendance', group: 'Operations & Academics', icon: <CalendarCheck className="w-4 h-4" /> },
          { id: 'exams', label: 'Exams & Results', group: 'Operations & Academics', icon: <Award className="w-4 h-4" /> },
          { id: 'assignments', label: 'Homework & Assignments', group: 'Operations & Academics', icon: <FileText className="w-4 h-4" /> },
          { id: 'fees', label: 'Fees & Accounts', group: 'Operations & Academics', icon: <ScrollText className="w-4 h-4" /> },
          { id: 'leaves', label: 'Leave Management', group: 'Operations & Academics', icon: <CalendarCheck className="w-4 h-4" /> },
          { id: 'communications', label: 'Communication', group: 'Operations & Academics', icon: <Megaphone className="w-4 h-4" /> },
        ]
      : []),
    ...(hasPerm(user, 'users:manage') || hasPerm(user, 'roles:manage')
      ? [{ id: 'users-roles', label: 'Users & RBAC Roles', group: 'Security & Governance', icon: <KeyRound className="w-4 h-4" /> }]
      : []),
    ...(hasPerm(user, 'audit:read')
      ? [{ id: 'audit', label: 'Audit Logs', group: 'Security & Governance', icon: <ScrollText className="w-4 h-4" /> }]
      : []),
  ];

  const handleReviewAdmission = async (
    admId: string,
    status: 'pending' | 'under_review' | 'approved' | 'rejected',
    enrollClassId?: string
  ) => {
    try {
      await apiRequest(`/api/admin/admissions/${admId}`, {
        method: 'PUT',
        body: JSON.stringify({ status, enrollClassId }),
      });
      await Swal.fire({
        icon: 'success',
        title: enrollClassId ? 'Approved & Enrolled as Student' : 'Application Status Updated',
        confirmButtonColor: '#174C3C',
      });
      void load();
    } catch (err) {
      await Swal.fire({
        icon: 'error',
        title: 'Error',
        text: err instanceof Error ? err.message : 'Failed',
        confirmButtonColor: '#174C3C',
      });
    }
  };

  const pendingVerifications =
    data?.verificationItems.filter((v) => v.status === 'pending_verification').length || 0;
  const pendingAccounts =
    data?.users.filter((u) => u.status === 'pending').length || 0;

  return (
    <PortalShell
      roleTitle={user?.role === 'super_admin' ? 'Super Admin CMS' : user?.role === 'editor' ? 'Editorial CMS' : 'Admin Console'}
      navItems={navItems}
      activeTab={tab}
      onSelectTab={setTab}
    >
      {loading && (
        <div className="p-8 bg-[var(--theme-canvas)] border border-[var(--theme-border)] text-sm card-radius">
          Loading management workspace...
        </div>
      )}
      {error && (
        <div className="p-6 bg-[var(--theme-canvas)] border border-red-300 text-sm text-red-700 card-radius">
          {error}
        </div>
      )}

      {!loading && data && (
        <div className="space-y-6">
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] p-5 card-radius">
                  <div className="text-xs text-[var(--theme-muted)]">CMS Pages / Modules</div>
                  <div className="text-2xl font-semibold tabular-nums-mono mt-1">
                    {data.pages.length} / {data.institutionalProfiles.length}
                  </div>
                </div>
                <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] p-5 card-radius">
                  <div className="text-xs text-[var(--theme-muted)]">Faculty Roster</div>
                  <div className="text-2xl font-semibold tabular-nums-mono mt-1">{data.teachers.length}</div>
                </div>
                <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] p-5 card-radius">
                  <div className="text-xs text-[var(--theme-muted)]">Enrolled Students</div>
                  <div className="text-2xl font-semibold tabular-nums-mono mt-1">{data.students.length}</div>
                </div>
                <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] p-5 card-radius">
                  <div className="text-xs text-[var(--theme-muted)]">Pending Verifications</div>
                  <div className="text-2xl font-semibold tabular-nums-mono mt-1 text-amber-700">
                    {pendingVerifications}
                  </div>
                </div>
                <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] p-5 card-radius">
                  <div className="text-xs text-[var(--theme-muted)]">Persistence Engine</div>
                  <div className="text-sm font-semibold mt-2 text-[var(--theme-primary)]">
                    {data.persistenceMode === 'mongodb' ? 'MongoDB Atlas (Live)' : 'Local Persistent Store'}
                  </div>
                </div>
                {/* <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] p-6 space-y-4 card-radius">
                  <h3 className="font-semibold text-base">Configurable Grading Policies</h3>
                  <p className="text-xs text-[var(--theme-muted)]">Policies are applied by class and examination type. When no policy matches, the existing Bangladesh grade scale remains the backward-compatible fallback.</p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input placeholder="Policy name" value={newPolicy.name} onChange={(e) => setNewPolicy({ ...newPolicy, name: e.target.value })} className="px-3 py-2 text-xs border border-[var(--theme-border)] bg-[var(--theme-surface)] btn-radius" />
                    <input placeholder="Bangla name" value={newPolicy.nameBn} onChange={(e) => setNewPolicy({ ...newPolicy, nameBn: e.target.value })} className="px-3 py-2 text-xs border border-[var(--theme-border)] bg-[var(--theme-surface)] btn-radius" />
                    <input type="number" min={0} max={100} value={newPolicy.passPercent} onChange={(e) => setNewPolicy({ ...newPolicy, passPercent: Number(e.target.value) })} className="px-3 py-2 text-xs border border-[var(--theme-border)] bg-[var(--theme-surface)] btn-radius" />
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!newPolicy.name) return;
                      await apiRequest('/api/admin/grading-policies', {
                        method: 'POST',
                        body: JSON.stringify({
                          name: newPolicy.name,
                          nameBn: newPolicy.nameBn || newPolicy.name,
                          passPercent: newPolicy.passPercent,
                          classIds: [],
                          examTypes: [],
                          active: true,
                          rules: [
                            { minPercent: 80, maxPercent: 100, grade: 'A+', gpa: 5 },
                            { minPercent: 70, maxPercent: 79.99, grade: 'A', gpa: 4 },
                            { minPercent: 60, maxPercent: 69.99, grade: 'A-', gpa: 3.5 },
                            { minPercent: 50, maxPercent: 59.99, grade: 'B', gpa: 3 },
                            { minPercent: 40, maxPercent: 49.99, grade: 'C', gpa: 2 },
                            { minPercent: 33, maxPercent: 39.99, grade: 'D', gpa: 1 },
                            { minPercent: 0, maxPercent: 32.99, grade: 'F', gpa: 0 },
                          ],
                        }),
                      });
                      setNewPolicy({ name: '', nameBn: '', passPercent: 33 });
                      void load();
                    }}
                    className="px-4 py-2 bg-[var(--theme-primary)] text-white text-xs font-semibold cursor-pointer btn-radius"
                  >
                    Add Policy
                  </button>


                  <div className="divide-y divide-[var(--theme-border)]">
                    {(data.gradingPolicies || []).map((policy) => (
                      <div key={policy.id} className="py-3 flex items-center justify-between gap-3">
                        <div>
                          <div className="text-sm font-medium">{policy.name}</div>
                          <div className="text-xs text-[var(--theme-muted)]">Pass: {policy.passPercent}% · {policy.rules.length} grade rules</div>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            const confirm = await Swal.fire({ title: 'Delete grading policy?', showCancelButton: true, confirmButtonText: 'Delete', confirmButtonColor: '#174C3C' });
                            if (!confirm.isConfirmed) return;
                            await apiRequest(`/api/admin/grading-policies/${policy.id}`, { method: 'DELETE' });
                            void load();
                          }}
                          className="px-3 py-1.5 text-xs border border-red-400 text-red-600 cursor-pointer btn-radius"
                        >
                          Delete
                        </button>
                      </div>
                    ))}
                  </div>
                </div> */}
              </div>

              {pendingAccounts > 0 && hasPerm(user, 'users:manage') && (
                <div className="p-4 border border-[var(--theme-accent)] bg-[var(--theme-sage)]/60 flex flex-wrap items-center justify-between gap-3 card-radius">
                  <div className="flex items-center gap-2.5 text-xs sm:text-sm text-[var(--theme-primary)]">
                    <KeyRound className="w-4 h-4 shrink-0 text-[var(--theme-primary)]" />
                    <span>
                      <strong>{pendingAccounts} portal account(s)</strong> (Students, Teachers, or Principals) are waiting for approval.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('users-roles')}
                    className="px-4 py-1.5 bg-[var(--theme-primary)] text-white text-xs font-semibold cursor-pointer btn-radius"
                  >
                    Review Pending Accounts
                  </button>
                </div>
              )}

              {pendingVerifications > 0 && hasPerm(user, 'cms:verification') && (
                <div className="p-4 border border-amber-300 bg-amber-50/70 flex flex-wrap items-center justify-between gap-3 card-radius">
                  <div className="flex items-center gap-2.5 text-xs sm:text-sm text-amber-950">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-amber-700" />
                    <span>
                      <strong>{pendingVerifications} institutional content discrepancies & missing assets</strong> (names, numbers, marks distribution, logos/portraits) are awaiting verification.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('verification')}
                    className="px-4 py-1.5 bg-[var(--theme-primary)] text-white text-xs font-semibold cursor-pointer btn-radius"
                  >
                    Open Verification Queue
                  </button>
                </div>
              )}

              {/* Quick CMS & Operations Launchpad */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {navItems
                  .filter((n) => ['cms-identity', 'cms-builder', 'cms-content', 'admissions'].includes(n.id))
                  .map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTab(item.id)}
                      className="interactive-card text-left p-4 bg-[var(--theme-canvas)] border border-[var(--theme-border)] hover:border-[var(--theme-primary)] card-radius flex items-center gap-3 cursor-pointer"
                    >
                      <span className="p-2.5 bg-[var(--theme-sage)] text-[var(--theme-primary)] btn-radius shrink-0">
                        {item.icon}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs text-[var(--theme-muted)]">{item.group}</div>
                        <div className="text-sm font-semibold text-[var(--theme-primary)] truncate">{item.label}</div>
                      </div>
                    </button>
                  ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] p-5 space-y-3 card-radius">
                  <h3 className="font-semibold text-sm">Recent Security & CMS Audit Trail</h3>
                  <div className="divide-y divide-[var(--theme-border)]">
                    {data.auditLogs.length === 0 ? (
                      <p className="text-xs text-[var(--theme-muted)] py-3">No audit entries visible for your role.</p>
                    ) : (
                      data.auditLogs.slice(0, 6).map((log) => (
                        <div key={log.id} className="py-2.5 text-xs space-y-0.5">
                          <div className="font-medium">
                            {log.action} · {log.actorName} ({log.actorRole})
                          </div>
                          <div className="text-[var(--theme-muted)]">{log.details}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] p-5 space-y-3 card-radius">
                  <h3 className="font-semibold text-sm">Recent Public Contact Inquiries</h3>
                  {data.inquiries.length === 0 ? (
                    <p className="text-xs text-[var(--theme-muted)]">No public contact inquiries submitted yet.</p>
                  ) : (
                    <div className="divide-y divide-[var(--theme-border)]">
                      {data.inquiries.slice(0, 5).map((inq) => (
                        <div key={inq.id} className="py-2.5 text-xs space-y-0.5">
                          <div className="font-medium">
                            {inq.subject} — {inq.name} ({inq.email})
                          </div>
                          <div className="text-[var(--theme-muted)]">{inq.message}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'cms-identity' && <CmsIdentityThemeNavPanel data={data} onRefresh={load} />}
          {tab === 'cms-builder' && <CmsBuilderMediaPanel data={data} onRefresh={load} />}
          {tab === 'cms-content' && <CmsInstitutionalAndVerificationPanel data={data} onRefresh={load} />}
          {tab === 'verification' && (
            <CmsInstitutionalAndVerificationPanel data={data} onRefresh={load} initialSubTab="verification" />
          )}

          {tab === 'admissions' && (
            <div className="space-y-6">
              <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] divide-y divide-[var(--theme-border)] card-radius">
                <div className="p-4 bg-[var(--theme-surface)] flex flex-wrap items-center justify-between gap-3">
                  <div className="font-semibold text-sm">Admission Applications ({data.admissions.length})</div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="search"
                      placeholder="Search tracking ID, applicant, guardian..."
                      value={admSearch}
                      onChange={(e) => setAdmSearch(e.target.value)}
                      className="px-3 py-1.5 text-xs border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
                    />
                    {(['all', 'pending', 'under_review', 'approved', 'rejected'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setAdmStatusFilter(st)}
                        className={`px-2.5 py-1 text-xs capitalize border btn-radius cursor-pointer ${
                          admStatusFilter === st
                            ? 'bg-[var(--theme-primary)] text-white border-[var(--theme-primary)]'
                            : 'border-[var(--theme-border)] bg-[var(--theme-canvas)]'
                        }`}
                      >
                        {st.replace('_', ' ')}
                      </button>
                    ))}
                  </div>
                </div>
                {data.admissions
                  .filter((adm) => {
                    if (admStatusFilter !== 'all' && adm.status !== admStatusFilter) return false;
                    if (!admSearch.trim()) return true;
                    const q = admSearch.toLowerCase();
                    return `${adm.trackingId} ${adm.applicantName} ${adm.applicantNameBn || ''} ${adm.guardianName} ${adm.guardianPhone}`
                      .toLowerCase()
                      .includes(q);
                  })
                  .map((adm) => (
                  <div key={adm.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="tabular-nums-mono text-xs text-[var(--theme-primary)] font-semibold">
                        {adm.trackingId} · {adm.status.toUpperCase()}
                      </div>
                      <div className="font-semibold text-base">
                        {adm.applicantName} {adm.applicantNameBn ? `(${adm.applicantNameBn})` : ''}
                      </div>
                      <div className="text-xs text-[var(--theme-muted)]">
                        Guardian: {adm.guardianName} ({adm.guardianPhone}) · Program: {adm.programId}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void handleReviewAdmission(adm.id, 'under_review')}
                        className="px-3 py-1.5 text-xs border border-[var(--theme-border)] cursor-pointer btn-radius"
                      >
                        Mark Under Review
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleReviewAdmission(adm.id, 'approved', data.classes[1]?.id || 'cls-ebt5')}
                        className="px-3 py-1.5 text-xs bg-[var(--theme-primary)] text-white cursor-pointer btn-radius"
                      >
                        Approve & Enroll
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleReviewAdmission(adm.id, 'rejected')}
                        className="px-3 py-1.5 text-xs border border-red-300 text-red-700 cursor-pointer btn-radius"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] divide-y divide-[var(--theme-border)] card-radius">
                <div className="p-4 font-semibold text-sm bg-[var(--theme-surface)]">Contact Inquiries ({data.inquiries.length})</div>
                {data.inquiries.map((inq) => (
                  <div key={inq.id} className="p-4 flex items-center justify-between gap-4 text-xs">
                    <div>
                      <div className="font-semibold text-sm">{inq.subject} — {inq.name}</div>
                      <div className="text-[var(--theme-muted)]">{inq.email} · {inq.phone}</div>
                      <div className="mt-1">{inq.message}</div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiRequest(`/api/admin/inquiries/${inq.id}`, {
                          method: 'PUT',
                          body: JSON.stringify({ status: inq.status === 'reviewed' ? 'new' : 'reviewed' }),
                        });
                        void load();
                      }}
                      className="px-3 py-1.5 border border-[var(--theme-border)] cursor-pointer btn-radius shrink-0"
                    >
                      {inq.status === 'reviewed' ? 'Reviewed' : 'Mark Reviewed'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'students' && (
            <div className="space-y-6">
              <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] p-6 space-y-4 card-radius">
                <h3 className="font-semibold text-base">Enroll New Student</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input placeholder="Name (English)" value={newStudent.name} onChange={(e) => setNewStudent({ ...newStudent, name: e.target.value })} className="px-3 py-2 text-sm border border-[var(--theme-border)] btn-radius" />
                  <input placeholder="Name (Bangla)" value={newStudent.nameBn} onChange={(e) => setNewStudent({ ...newStudent, nameBn: e.target.value })} className="px-3 py-2 text-sm border border-[var(--theme-border)] btn-radius" />
                  <select value={newStudent.classId} onChange={(e) => setNewStudent({ ...newStudent, classId: e.target.value })} className="px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius">
                    {data.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                  <input placeholder="Roll Number" value={newStudent.rollNumber} onChange={(e) => setNewStudent({ ...newStudent, rollNumber: e.target.value })} className="px-3 py-2 text-sm border border-[var(--theme-border)] btn-radius" />
                  <input placeholder="Guardian Name" value={newStudent.guardianName} onChange={(e) => setNewStudent({ ...newStudent, guardianName: e.target.value })} className="px-3 py-2 text-sm border border-[var(--theme-border)] btn-radius" />
                  <input placeholder="Guardian Phone" value={newStudent.guardianPhone} onChange={(e) => setNewStudent({ ...newStudent, guardianPhone: e.target.value })} className="px-3 py-2 text-sm border border-[var(--theme-border)] btn-radius" />
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (!newStudent.name || !newStudent.guardianName) return;
                    await apiRequest('/api/admin/students', {
                      method: 'POST',
                      body: JSON.stringify({ ...newStudent, nameBn: newStudent.nameBn || newStudent.name }),
                    });
                    setNewStudent({ ...newStudent, name: '', nameBn: '', guardianName: '', guardianPhone: '' });
                    void load();
                  }}
                  className="px-5 py-2 bg-[var(--theme-primary)] text-white text-xs font-semibold cursor-pointer btn-radius"
                >
                  Add Student
                </button>
              </div>

              <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] card-radius">
                <div className="p-4 border-b border-[var(--theme-border)]">
                  <input
                    placeholder="Filter students by name or ID..."
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    className="w-full max-w-sm px-3 py-2 text-sm border border-[var(--theme-border)] btn-radius"
                  />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-[var(--theme-surface)] border-b border-[var(--theme-border)] text-xs text-[var(--theme-muted)]">
                      <tr>
                        <th className="px-4 py-3">Student ID</th>
                        <th className="px-4 py-3">Name</th>
                        <th className="px-4 py-3">Class</th>
                        <th className="px-4 py-3">Roll</th>
                        <th className="px-4 py-3">Guardian</th>
                        <th className="px-4 py-3">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--theme-border)]">
                      {data.students
                        .filter((s) => `${s.name} ${s.studentCode}`.toLowerCase().includes(studentSearch.toLowerCase()))
                        .map((s) => (
                          <tr key={s.id}>
                            <td className="px-4 py-3 tabular-nums-mono text-xs">{s.studentCode}</td>
                            <td className="px-4 py-3 font-medium">{s.name}</td>
                            <td className="px-4 py-3">{data.classes.find((c) => c.id === s.classId)?.name}</td>
                            <td className="px-4 py-3 tabular-nums-mono">{s.rollNumber}</td>
                            <td className="px-4 py-3 text-xs">{s.guardianName} · {s.guardianPhone}</td>
                            <td className="px-4 py-3">
                              <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={async () => {
                                  const options = data.classes.map((c) => `<option value="${c.id}"${c.id === s.classId ? ' selected' : ''}>${c.name}</option>`).join('');
                                  const result = await Swal.fire({
                                    title: 'Promote or Transfer Student',
                                    html: `<select id="promote-class" class="swal2-select">${options}</select>`,
                                    showCancelButton: true,
                                    preConfirm: () => ({ classId: (document.getElementById('promote-class') as HTMLSelectElement)?.value }),
                                  });
                                  if (!result.isConfirmed || !result.value?.classId) return;
                                  await apiRequest(`/api/admin/students/${s.id}/promote`, { method: 'PUT', body: JSON.stringify(result.value) });
                                  void load();
                                }}
                                className="px-2 py-1 text-xs border border-[var(--theme-secondary)] text-[var(--theme-secondary)] cursor-pointer btn-radius"
                              >
                                Promote
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  const result = await Swal.fire({
                                    title: 'Edit Student',
                                    html: `<input id="stu-name" class="swal2-input" value="${s.name.replace(/"/g,'&quot;')}"><input id="stu-roll" class="swal2-input" value="${s.rollNumber}"><input id="stu-reg" class="swal2-input" value="${s.registrationNumber || ''}">`,
                                    showCancelButton: true,
                                    preConfirm: () => ({
                                      name: (document.getElementById('stu-name') as HTMLInputElement)?.value,
                                      rollNumber: (document.getElementById('stu-roll') as HTMLInputElement)?.value,
                                      registrationNumber: (document.getElementById('stu-reg') as HTMLInputElement)?.value,
                                    }),
                                  });
                                  if (!result.isConfirmed) return;
                                  await apiRequest(`/api/admin/students/${s.id}`, { method: 'PUT', body: JSON.stringify(result.value) });
                                  void load();
                                }}
                                className="px-2 py-1 text-xs border border-[var(--theme-border)] cursor-pointer btn-radius"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  const ok = await Swal.fire({ title: 'Remove student record?', icon: 'warning', showCancelButton: true, confirmButtonColor: '#174C3C' });
                                  if (ok.isConfirmed) {
                                    await apiRequest(`/api/admin/students/${s.id}`, { method: 'DELETE' });
                                    void load();
                                  }
                                }}
                                className="text-red-700 p-1 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tab === 'guardians' && (
            <div className="space-y-6">
              <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] p-6 space-y-4 card-radius">
                <h3 className="font-semibold text-base">Register Guardian & Link Students</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input placeholder="Name" value={newGuardian.name} onChange={(e) => setNewGuardian({ ...newGuardian, name: e.target.value })} className="px-3 py-2 text-sm border border-[var(--theme-border)] btn-radius" />
                  <input placeholder="Phone" value={newGuardian.phone} onChange={(e) => setNewGuardian({ ...newGuardian, phone: e.target.value })} className="px-3 py-2 text-sm border border-[var(--theme-border)] btn-radius" />
                  <input placeholder="Email" value={newGuardian.email} onChange={(e) => setNewGuardian({ ...newGuardian, email: e.target.value })} className="px-3 py-2 text-sm border border-[var(--theme-border)] btn-radius" />
                </div>
                <div className="flex flex-wrap gap-3 text-xs">
                  {data.students.map((s) => (
                    <label key={s.id} className="inline-flex items-center gap-1.5 border border-[var(--theme-border)] px-2.5 py-1.5 btn-radius">
                      <input
                        type="checkbox"
                        checked={newGuardian.studentIds.includes(s.id)}
                        onChange={(e) =>
                          setNewGuardian((g) => ({
                            ...g,
                            studentIds: e.target.checked
                              ? [...g.studentIds, s.id]
                              : g.studentIds.filter((id) => id !== s.id),
                          }))
                        }
                      />
                      <span>{s.name}</span>
                    </label>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (!newGuardian.name || !newGuardian.email) return;
                    await apiRequest('/api/admin/guardians', {
                      method: 'POST',
                      body: JSON.stringify({ ...newGuardian, nameBn: newGuardian.name }),
                    });
                    setNewGuardian({ ...newGuardian, name: '', phone: '', email: '', studentIds: [] });
                    void load();
                  }}
                  className="px-5 py-2 bg-[var(--theme-primary)] text-white text-xs font-semibold cursor-pointer btn-radius"
                >
                  Save Guardian
                </button>
              </div>
              <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] divide-y divide-[var(--theme-border)] card-radius">
                {data.guardians.map((g) => (
                  <div key={g.id} className="p-4 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-semibold text-sm">{g.name} ({g.relation})</div>
                      <div className="text-xs text-[var(--theme-muted)]">{g.email} · {g.phone} · Linked Students: {g.studentIds.length}</div>
                    </div>
                    <div className="flex gap-2">
                      <button type="button" onClick={async () => {
                        const result = await Swal.fire({ title: 'Edit Guardian', html: `<input id="guardian-name" class="swal2-input" value="${g.name.replace(/"/g,'&quot;')}"><input id="guardian-phone" class="swal2-input" value="${g.phone}"><input id="guardian-email" class="swal2-input" value="${g.email}">`, showCancelButton: true, preConfirm: () => ({ name: (document.getElementById('guardian-name') as HTMLInputElement)?.value, phone: (document.getElementById('guardian-phone') as HTMLInputElement)?.value, email: (document.getElementById('guardian-email') as HTMLInputElement)?.value }) });
                        if (!result.isConfirmed) return;
                        await apiRequest(`/api/admin/guardians/${g.id}`, { method: 'PUT', body: JSON.stringify(result.value) });
                        void load();
                      }} className="px-2 py-1 text-xs border border-[var(--theme-border)] cursor-pointer btn-radius">Edit</button>
                      <button type="button" onClick={async () => {
                        const confirm = await Swal.fire({ title: 'Deactivate or delete guardian?', showCancelButton: true, confirmButtonText: 'Continue', confirmButtonColor: '#174C3C' });
                        if (!confirm.isConfirmed) return;
                        await apiRequest(`/api/admin/guardians/${g.id}`, { method: 'DELETE' });
                        void load();
                      }} className="px-2 py-1 text-xs border border-red-400 text-red-600 cursor-pointer btn-radius">Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'academics' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] p-6 space-y-4 card-radius">
                <h3 className="font-semibold text-base">Academic Sessions & Classes</h3>
                <div className="space-y-2 border-b border-[var(--theme-border)] pb-4">
                  {data.academicSessions.map((sess) => (
                    <div key={sess.id} className="flex items-center justify-between text-sm">
                      <span>{sess.name}</span>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiRequest(`/api/admin/sessions/${sess.id}/activate`, { method: 'PUT' });
                          void load();
                        }}
                        className={`px-3 py-1 text-xs cursor-pointer btn-radius ${sess.isActive ? 'bg-[var(--theme-primary)] text-white' : 'border border-[var(--theme-border)]'}`}
                      >
                        {sess.isActive ? 'Active Session' : 'Set Active'}
                      </button>
                      <div className="flex gap-1 ml-2">
                        <button type="button" onClick={async () => {
                          const result = await Swal.fire({ title: 'Edit Academic Session', input: 'text', inputValue: sess.name, showCancelButton: true });
                          if (!result.isConfirmed || !result.value) return;
                          await apiRequest(`/api/admin/sessions/${sess.id}`, { method: 'PUT', body: JSON.stringify({ name: result.value }) });
                          void load();
                        }} className="px-2 py-1 text-xs border border-[var(--theme-border)] cursor-pointer btn-radius">Edit</button>
                        <button type="button" onClick={async () => {
                          const confirm = await Swal.fire({ title: 'Delete academic session?', showCancelButton: true, confirmButtonText: 'Delete', confirmButtonColor: '#174C3C' });
                          if (!confirm.isConfirmed) return;
                          try { await apiRequest(`/api/admin/sessions/${sess.id}`, { method: 'DELETE' }); void load(); } catch (err) { await Swal.fire({ icon: 'error', title: 'Cannot Delete', text: err instanceof Error ? err.message : 'Session is referenced.', confirmButtonColor: '#174C3C' }); }
                        }} className="px-2 py-1 text-xs border border-red-400 text-red-600 cursor-pointer btn-radius">Delete</button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-2 lg:grid-cols-5 gap-2">
                  <input placeholder="Class Name" value={newClass.name} onChange={(e) => setNewClass({ ...newClass, name: e.target.value })} className="px-2.5 py-2 text-xs border border-[var(--theme-border)] btn-radius" />
                  <input placeholder="Bangla Name" value={newClass.nameBn} onChange={(e) => setNewClass({ ...newClass, nameBn: e.target.value })} className="px-2.5 py-2 text-xs border border-[var(--theme-border)] btn-radius" />
                  <input placeholder="Arabic Name" dir="rtl" value={newClass.nameAr} onChange={(e) => setNewClass({ ...newClass, nameAr: e.target.value })} className="px-2.5 py-2 text-xs border border-[var(--theme-border)] btn-radius" />
                  <select value={newClass.level} onChange={(e) => setNewClass({ ...newClass, level: e.target.value })} className="px-2.5 py-2 text-xs border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius">
                    {[0,1,2,3,4,5,6,7,8,9,10,11,12].map((grade) => <option key={grade} value={`Class ${grade}`}>Class {grade}</option>)}
                  </select>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!newClass.name) return;
                      await apiRequest('/api/admin/classes', {
                        method: 'POST',
                        body: JSON.stringify({ ...newClass, nameBn: newClass.nameBn || newClass.name }),
                      });
                      setNewClass({ name: '', nameBn: '', level: 'Class 1', nameAr: '' });
                      void load();
                    }}
                    className="bg-[var(--theme-primary)] text-white text-xs font-semibold cursor-pointer btn-radius"
                  >
                    Add Class
                  </button>
                </div>
                <div className="divide-y divide-[var(--theme-border)]">
                  {data.classes.map((c) => (
                    <div key={c.id} className="py-2 text-sm flex justify-between">
                      <span>{c.name}</span>
                      <span className="text-xs text-[var(--theme-muted)]">{c.nameBn}</span>
                      <div className="flex gap-1">
                        <button type="button" onClick={async () => {
                          const result = await Swal.fire({ title: 'Edit Class', html: `<input id="class-name" class="swal2-input" value="${c.name.replace(/"/g,'&quot;')}"><input id="class-name-bn" class="swal2-input" value="${c.nameBn.replace(/"/g,'&quot;')}">`, showCancelButton: true, preConfirm: () => ({ name: (document.getElementById('class-name') as HTMLInputElement)?.value, nameBn: (document.getElementById('class-name-bn') as HTMLInputElement)?.value }) });
                          if (!result.isConfirmed) return;
                          await apiRequest(`/api/admin/classes/${c.id}`, { method: 'PUT', body: JSON.stringify(result.value) });
                          void load();
                        }} className="px-2 py-1 text-xs border border-[var(--theme-border)] cursor-pointer btn-radius">Edit</button>
                        <button type="button" onClick={async () => {
                          const confirm = await Swal.fire({ title: 'Delete class?', showCancelButton: true, confirmButtonText: 'Delete', confirmButtonColor: '#174C3C' });
                          if (!confirm.isConfirmed) return;
                          try { await apiRequest(`/api/admin/classes/${c.id}`, { method: 'DELETE' }); void load(); } catch (err) { await Swal.fire({ icon: 'error', title: 'Cannot Delete', text: err instanceof Error ? err.message : 'Class is referenced.', confirmButtonColor: '#174C3C' }); }
                        }} className="px-2 py-1 text-xs border border-red-400 text-red-600 cursor-pointer btn-radius">Delete</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] p-6 space-y-4 card-radius">
                <h3 className="font-semibold text-base">Subjects & Faculty Assignment</h3>
                <div className="grid grid-cols-2 gap-2">
                  <input placeholder="Code (e.g. QUR-201)" value={newSubject.code} onChange={(e) => setNewSubject({ ...newSubject, code: e.target.value })} className="px-2.5 py-2 text-xs border border-[var(--theme-border)] btn-radius" />
                  <input placeholder="Subject Name" value={newSubject.name} onChange={(e) => setNewSubject({ ...newSubject, name: e.target.value })} className="px-2.5 py-2 text-xs border border-[var(--theme-border)] btn-radius" />
                  <input placeholder="Subject Name (Bangla)" value={newSubject.nameBn} onChange={(e) => setNewSubject({ ...newSubject, nameBn: e.target.value })} className="px-2.5 py-2 text-xs border border-[var(--theme-border)] btn-radius" />
                  <input placeholder="Subject Name (Arabic)" dir="rtl" value={newSubject.nameAr} onChange={(e) => setNewSubject({ ...newSubject, nameAr: e.target.value })} className="px-2.5 py-2 text-xs border border-[var(--theme-border)] btn-radius" />
                  <select value={newSubject.classId} onChange={(e) => setNewSubject({ ...newSubject, classId: e.target.value })} className="px-2.5 py-2 text-xs border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius">
                    {data.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                  <select value={newSubject.teacherId} onChange={(e) => setNewSubject({ ...newSubject, teacherId: e.target.value })} className="px-2.5 py-2 text-xs border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius">
                    <option value="">Assign Teacher...</option>
                    {data.teachers.map((t) => <option key={t.id} value={t.id}>{t.name.en} ({t.name.bn})</option>)}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (!newSubject.code || !newSubject.name) return;
                    await apiRequest('/api/admin/subjects', {
                      method: 'POST',
                      body: JSON.stringify({ ...newSubject, nameBn: newSubject.nameBn || newSubject.name }),
                    });
                    setNewSubject({ ...newSubject, code: '', name: '' });
                    void load();
                  }}
                  className="px-4 py-2 bg-[var(--theme-primary)] text-white text-xs font-semibold cursor-pointer btn-radius"
                >
                  Add Subject
                </button>
                <div className="divide-y divide-[var(--theme-border)]">
                  {data.subjects.map((sub) => (
                    <div key={sub.id} className="py-2 text-xs flex justify-between">
                      <span className="font-medium">{sub.code} · {sub.name}</span>
                      <span className="text-[var(--theme-muted)]">
                        {data.teachers.find((t) => t.id === sub.teacherId)?.name.en || 'Unassigned'}
                      </span>
                      <div className="flex gap-1">
                        <button type="button" onClick={async () => {
                          const result = await Swal.fire({ title: 'Edit Subject', html: `<input id="subject-code" class="swal2-input" value="${sub.code.replace(/"/g,'&quot;')}"><input id="subject-name" class="swal2-input" value="${sub.name.replace(/"/g,'&quot;')}">`, showCancelButton: true, preConfirm: () => ({ code: (document.getElementById('subject-code') as HTMLInputElement)?.value, name: (document.getElementById('subject-name') as HTMLInputElement)?.value }) });
                          if (!result.isConfirmed) return;
                          await apiRequest(`/api/admin/subjects/${sub.id}`, { method: 'PUT', body: JSON.stringify(result.value) });
                          void load();
                        }} className="px-2 py-1 text-xs border border-[var(--theme-border)] cursor-pointer btn-radius">Edit</button>
                        <button type="button" onClick={async () => {
                          const confirm = await Swal.fire({ title: 'Delete subject?', showCancelButton: true, confirmButtonText: 'Delete', confirmButtonColor: '#174C3C' });
                          if (!confirm.isConfirmed) return;
                          try { await apiRequest(`/api/admin/subjects/${sub.id}`, { method: 'DELETE' }); void load(); } catch (err) { await Swal.fire({ icon: 'error', title: 'Cannot Delete', text: err instanceof Error ? err.message : 'Subject is referenced.', confirmButtonColor: '#174C3C' }); }
                        }} className="px-2 py-1 text-xs border border-red-400 text-red-600 cursor-pointer btn-radius">Delete</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'attendance' && <AdminAttendanceExamsPanel data={data} onRefresh={load} mode="attendance" />}
          {tab === 'exams' && <AdminAttendanceExamsPanel data={data} onRefresh={load} mode="exams" />}
          {tab === 'assignments' && (
            <div className="space-y-4">
              <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] p-5 card-radius">
                <h3 className="font-semibold text-sm mb-3">Homework & Assignments</h3>
                <button type="button" onClick={async () => {
                  const result = await Swal.fire({ title: 'Create Assignment', html: '<input id="asg-title" class="swal2-input" placeholder="Title"><input id="asg-due" type="date" class="swal2-input">', showCancelButton: true, preConfirm: () => ({ titleBn: (document.getElementById('asg-title') as HTMLInputElement)?.value, titleEn: (document.getElementById('asg-title') as HTMLInputElement)?.value, dueDate: (document.getElementById('asg-due') as HTMLInputElement)?.value }) });
                  if (!result.isConfirmed) return;
                  await apiRequest('/api/admin/assignments', { method: 'POST', body: JSON.stringify({ title: { bn: result.value.titleBn, en: result.value.titleEn }, description: { bn: '', en: '' }, classId: data.classes[0]?.id || '', subjectId: data.subjects[0]?.id || '', teacherId: data.teachers[0]?.id || '', dueDate: result.value.dueDate, status: 'published' }) });
                  void load();
                }} className="px-4 py-2 bg-[var(--theme-primary)] text-white text-xs font-semibold btn-radius cursor-pointer">Create Assignment</button>
              </div>
              <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] divide-y divide-[var(--theme-border)] card-radius">
                {(data.assignments || []).map((item) => (
                  <div key={item.id} className="p-4 flex items-center justify-between gap-3"><div><div className="text-sm font-semibold">{item.title.en}</div><div className="text-xs text-[var(--theme-muted)]">Due {item.dueDate} · {item.status}</div></div><button type="button" onClick={async () => { await apiRequest(`/api/admin/assignments/${item.id}`, { method: 'DELETE' }); void load(); }} className="text-red-700 text-xs">Delete</button></div>
                ))}
                {(data.assignments || []).length === 0 && <div className="p-8 text-center text-sm text-[var(--theme-muted)]">No assignments created.</div>}
              </div>
            </div>
          )}
          {tab === 'fees' && (
            <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] divide-y divide-[var(--theme-border)] card-radius">
              <div className="p-5 font-semibold text-sm">Fees & Accounts</div>
              {(data.fees || []).map((fee) => (
                <div key={fee.id} className="p-4 flex items-center justify-between gap-3"><div><div className="text-sm font-semibold">{data.students.find((s) => s.id === fee.studentId)?.name || fee.studentId}</div><div className="text-xs text-[var(--theme-muted)]">{fee.category.en} · Due {fee.dueDate}</div></div><div className="text-sm tabular-nums-mono">{fee.paidAmount}/{fee.amount} · {fee.status}</div></div>
              ))}
              {(data.fees || []).length === 0 && <div className="p-8 text-center text-sm text-[var(--theme-muted)]">No fee records yet.</div>}
            </div>
          )}
          {tab === 'leaves' && (
            <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] divide-y divide-[var(--theme-border)] card-radius">
              <div className="p-5 font-semibold text-sm">Leave Management</div>
              {(data.leaves || []).map((leave) => (
                <div key={leave.id} className="p-4 flex flex-wrap items-center justify-between gap-3"><div><div className="text-sm font-semibold">{leave.reason.en}</div><div className="text-xs text-[var(--theme-muted)]">{leave.startDate} – {leave.endDate} · {leave.status}</div></div><div className="flex gap-2">{(['approved','rejected'] as const).map((status) => <button key={status} type="button" onClick={async () => { await apiRequest(`/api/admin/leaves/${leave.id}`, { method: 'PUT', body: JSON.stringify({ status }) }); void load(); }} className="px-3 py-1.5 text-xs border border-[var(--theme-border)] btn-radius cursor-pointer">{status}</button>)}</div></div>
              ))}
              {(data.leaves || []).length === 0 && <div className="p-8 text-center text-sm text-[var(--theme-muted)]">No leave requests.</div>}
            </div>
          )}
          {tab === 'communications' && (
            <div className="space-y-4">
              <button type="button" onClick={async () => {
                const result = await Swal.fire({ title: 'Create Communication', html: '<input id="comm-title" class="swal2-input" placeholder="Title"><textarea id="comm-body" class="swal2-textarea" placeholder="Message"></textarea>', showCancelButton: true, preConfirm: () => ({ title: { bn: (document.getElementById('comm-title') as HTMLInputElement)?.value, en: (document.getElementById('comm-title') as HTMLInputElement)?.value }, body: { bn: (document.getElementById('comm-body') as HTMLTextAreaElement)?.value, en: (document.getElementById('comm-body') as HTMLTextAreaElement)?.value } }) });
                if (!result.isConfirmed) return;
                await apiRequest('/api/admin/communications', { method: 'POST', body: JSON.stringify({ ...result.value, audience: 'all', status: 'published' }) });
                void load();
              }} className="px-4 py-2 bg-[var(--theme-primary)] text-white text-xs font-semibold btn-radius cursor-pointer">Create Communication</button>
              <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] divide-y divide-[var(--theme-border)] card-radius">
                {(data.communications || []).map((item) => <div key={item.id} className="p-4"><div className="text-sm font-semibold">{item.title.en}</div><div className="text-xs text-[var(--theme-muted)]">{item.body.en}</div></div>)}
                {(data.communications || []).length === 0 && <div className="p-8 text-center text-sm text-[var(--theme-muted)]">No communications.</div>}
              </div>
            </div>
          )}
          {tab === 'users-roles' && <AdminUsersRolesPanel data={data} onRefresh={load} />}

          {tab === 'audit' && (
            <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] divide-y divide-[var(--theme-border)] card-radius">
              <div className="p-4 bg-[var(--theme-surface)] flex flex-wrap items-center justify-between gap-3">
                <div className="font-semibold text-sm">Security & CMS Audit Logs ({data.auditLogs.length})</div>
                <input
                  type="search"
                  placeholder="Filter by action, actor, or details..."
                  value={auditSearch}
                  onChange={(e) => setAuditSearch(e.target.value)}
                  className="px-3 py-1.5 text-xs border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius w-full sm:w-72"
                />
              </div>
              {data.auditLogs
                .filter((log) =>
                  !auditSearch.trim()
                    ? true
                    : `${log.action} ${log.actorName} ${log.actorRole} ${log.details}`
                        .toLowerCase()
                        .includes(auditSearch.toLowerCase())
                )
                .map((log) => (
                <div key={log.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-semibold text-[var(--theme-primary)]">{log.action}</span> · {log.actorName} ({log.actorRole})
                    <div className="text-[var(--theme-muted)] mt-0.5">{log.details}</div>
                  </div>
                  <div className="tabular-nums-mono text-[var(--theme-muted)] shrink-0">
                    {new Date(log.timestamp).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </PortalShell>
  );
}
