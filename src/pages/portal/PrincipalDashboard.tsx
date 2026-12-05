import { useCallback, useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import {
  Award,
  BookOpen,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Megaphone,
  User,
  UserCheck,
  Users,
} from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import { apiRequest } from '../../lib/api';
import { PortalShell } from './PortalShell';
import type { AdminWorkspaceData } from './PortalTypes';

interface PrincipalDashboardPayload {
  teachers: AdminWorkspaceData['teachers'];
  students: AdminWorkspaceData['students'];
  classes: AdminWorkspaceData['classes'];
  sections: AdminWorkspaceData['sections'];
  subjects: AdminWorkspaceData['subjects'];
  academicSessions: AdminWorkspaceData['academicSessions'];
  examinations: AdminWorkspaceData['examinations'];
  attendance: AdminWorkspaceData['attendance'];
  marks: AdminWorkspaceData['marks'];
  admissions: AdminWorkspaceData['admissions'];
  notices: AdminWorkspaceData['notices'];
  events: AdminWorkspaceData['events'];
  institutionalProfiles: AdminWorkspaceData['institutionalProfiles'];
  managementMembers: AdminWorkspaceData['managementMembers'];
}

export function PrincipalDashboard() {
  const { user, hydrateSession } = useAppContext();
  const [tab, setTab] = useState('overview');
  const [data, setData] = useState<PrincipalDashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState(user?.name || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await apiRequest<PrincipalDashboardPayload>('/api/principal/dashboard');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Principal workspace.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleAdmissionReview = async (
    id: string,
    status: 'under_review' | 'approved' | 'rejected'
  ) => {
    try {
      await apiRequest(`/api/principal/admissions/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      });
      await Swal.fire({ icon: 'success', title: 'Application Updated', confirmButtonColor: '#174C3C' });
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

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingProfile(true);
      await apiRequest('/api/portal/account', {
        method: 'PUT',
        body: JSON.stringify({ name: displayName }),
      });
      await hydrateSession();
      await Swal.fire({ icon: 'success', title: 'Account Profile Updated', confirmButtonColor: '#174C3C' });
    } catch (err) {
      await Swal.fire({
        icon: 'error',
        title: 'Update Failed',
        text: err instanceof Error ? err.message : 'Unable to update profile',
        confirmButtonColor: '#174C3C',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const navItems = [
    { id: 'overview', label: 'Overview', group: 'Leadership', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'faculty', label: 'Faculty & Boards', group: 'Leadership', icon: <Users className="w-4 h-4" /> },
    { id: 'students', label: 'Students & Classes', group: 'Academics', icon: <GraduationCap className="w-4 h-4" /> },
    { id: 'admissions', label: 'Admissions Review', group: 'Academics', icon: <UserCheck className="w-4 h-4" /> },
    { id: 'academics', label: 'Attendance & Exams', group: 'Academics', icon: <Award className="w-4 h-4" /> },
    { id: 'results', label: 'Review & Publish Results', group: 'Academics', icon: <Award className="w-4 h-4" /> },
    { id: 'notices', label: 'Notices & Statements', group: 'Institutional', icon: <Megaphone className="w-4 h-4" /> },
    { id: 'profile', label: 'Account & Profile', group: 'Settings', icon: <User className="w-4 h-4" /> },
  ];

  const pendingAdmissions = data?.admissions.filter((a) => a.status === 'pending' || a.status === 'under_review').length || 0;
  const activeSession = data?.academicSessions.find((s) => s.isActive);

  return (
    <PortalShell roleTitle="Principal Portal" navItems={navItems} activeTab={tab} onSelectTab={setTab}>
      {loading && (
        <div className="p-8 bg-[var(--theme-surface)] border border-[var(--theme-border)] text-sm card-radius">
          Loading Principal overview...
        </div>
      )}
      {error && (
        <div className="p-6 bg-[var(--theme-surface)] border border-red-300 text-sm text-red-700 card-radius">
          {error}
        </div>
      )}
      {!loading && data && (
        <div className="space-y-6">
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 card-radius">
                <div>
                  <span className="inline-block px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider bg-emerald-100 text-emerald-800 btn-radius">
                    Account Status: {user?.status}
                  </span>
                  <h2 className="font-editorial text-2xl font-semibold text-[var(--theme-primary)] mt-1">
                    Welcome, {user?.name}
                  </h2>
                  <p className="text-xs text-[var(--theme-muted)]">
                    Academic Session: {activeSession?.name || 'Current Session'} · Principal Oversight Portal
                  </p>
                </div>
                <div className="text-xs text-[var(--theme-muted)]">
                  Institutional governance & academic oversight
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] p-5 card-radius">
                  <div className="text-xs text-[var(--theme-muted)]">Faculty Roster</div>
                  <div className="text-2xl font-semibold tabular-nums-mono mt-1">{data.teachers.length}</div>
                </div>
                <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] p-5 card-radius">
                  <div className="text-xs text-[var(--theme-muted)]">Enrolled Students</div>
                  <div className="text-2xl font-semibold tabular-nums-mono mt-1">{data.students.length}</div>
                </div>
                <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] p-5 card-radius">
                  <div className="text-xs text-[var(--theme-muted)]">Classes / Subjects</div>
                  <div className="text-2xl font-semibold tabular-nums-mono mt-1">
                    {data.classes.length} / {data.subjects.length}
                  </div>
                </div>
                <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] p-5 card-radius">
                  <div className="text-xs text-[var(--theme-muted)]">Pending Admissions</div>
                  <div className="text-2xl font-semibold tabular-nums-mono mt-1 text-amber-700">
                    {pendingAdmissions}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] p-5 space-y-3 card-radius">
                  <h3 className="font-semibold text-sm flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[var(--theme-primary)]" />
                    <span>Classes & Academic Structure</span>
                  </h3>
                  <div className="divide-y divide-[var(--theme-border)]">
                    {data.classes.map((c) => {
                      const count = data.students.filter((s) => s.classId === c.id).length;
                      return (
                        <div key={c.id} className="py-2.5 flex items-center justify-between text-xs sm:text-sm">
                          <span>
                            {c.name} <span className="text-[var(--theme-muted)]">({c.nameBn})</span>
                          </span>
                          <span className="tabular-nums-mono font-semibold text-[var(--theme-primary)]">
                            {count} students
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] p-5 space-y-3 card-radius">
                  <h3 className="font-semibold text-sm flex items-center gap-2">
                    <Megaphone className="w-4 h-4 text-[var(--theme-primary)]" />
                    <span>Recent Official Notices</span>
                  </h3>
                  <div className="divide-y divide-[var(--theme-border)]">
                    {data.notices.slice(0, 5).map((n) => (
                      <div key={n.id} className="py-2.5 text-xs space-y-0.5">
                        <div className="font-semibold text-[var(--theme-primary)]">{n.title.en}</div>
                        <div className="text-[var(--theme-muted)]">{n.publishedAt} · {n.category}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'faculty' && (
            <div className="space-y-6">
              <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] overflow-x-auto card-radius">
                <div className="px-4 py-3 border-b border-[var(--theme-border)] font-semibold text-sm">
                  Madrasah Faculty Directory ({data.teachers.length})
                </div>
                <table className="w-full text-sm text-left">
                  <thead className="bg-[var(--theme-sage)]/55 border-b border-[var(--theme-border)] text-xs text-[var(--theme-muted)]">
                    <tr>
                      <th className="px-4 py-3">Sl.</th>
                      <th className="px-4 py-3">Name</th>
                      <th className="px-4 py-3">Designation</th>
                      <th className="px-4 py-3">Qualification</th>
                      <th className="px-4 py-3">Phone</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--theme-border)]">
                    {data.teachers.map((tch) => (
                      <tr key={tch.id}>
                        <td className="px-4 py-3 tabular-nums-mono text-xs">{tch.serial.en}</td>
                        <td className="px-4 py-3 font-medium">
                          {tch.name.en} <span className="text-xs text-[var(--theme-muted)]">({tch.name.bn})</span>
                        </td>
                        <td className="px-4 py-3 text-xs">{tch.designation.en}</td>
                        <td className="px-4 py-3 text-xs">{tch.qualifications.en}</td>
                        <td className="px-4 py-3 tabular-nums-mono text-xs">{tch.phone.en}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'students' && (
            <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] overflow-x-auto card-radius">
              <div className="px-4 py-3 border-b border-[var(--theme-border)] font-semibold text-sm">
                Enrolled Students ({data.students.length})
              </div>
              <table className="w-full text-sm text-left">
                <thead className="bg-[var(--theme-sage)]/55 border-b border-[var(--theme-border)] text-xs text-[var(--theme-muted)]">
                  <tr>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Class</th>
                    <th className="px-4 py-3">Roll</th>
                    <th className="px-4 py-3">Guardian</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--theme-border)]">
                  {data.students.map((stu) => (
                    <tr key={stu.id}>
                      <td className="px-4 py-3 tabular-nums-mono text-xs">{stu.studentCode}</td>
                      <td className="px-4 py-3 font-medium">{stu.name}</td>
                      <td className="px-4 py-3 text-xs">
                        {data.classes.find((c) => c.id === stu.classId)?.name || stu.classId}
                      </td>
                      <td className="px-4 py-3 tabular-nums-mono text-xs">{stu.rollNumber}</td>
                      <td className="px-4 py-3 text-xs">{stu.guardianName} ({stu.guardianPhone})</td>
                      <td className="px-4 py-3 text-xs capitalize">{stu.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'admissions' && (
            <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] divide-y divide-[var(--theme-border)] card-radius">
              <div className="p-4 font-semibold text-sm bg-[var(--theme-canvas)]">
                Admission Applications ({data.admissions.length})
              </div>
              {data.admissions.length === 0 ? (
                <div className="p-6 text-xs text-[var(--theme-muted)]">No admission applications submitted yet.</div>
              ) : (
                data.admissions.map((adm) => (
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
                        onClick={() => void handleAdmissionReview(adm.id, 'under_review')}
                        className="px-3 py-1.5 text-xs border border-[var(--theme-border)] cursor-pointer btn-radius"
                      >
                        Under Review
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleAdmissionReview(adm.id, 'approved')}
                        className="px-3 py-1.5 text-xs bg-[var(--theme-primary)] text-white cursor-pointer btn-radius"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleAdmissionReview(adm.id, 'rejected')}
                        className="px-3 py-1.5 text-xs border border-red-300 text-red-700 cursor-pointer btn-radius"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'academics' && (
            <div className="space-y-6">
              <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] p-5 card-radius space-y-3">
                <h3 className="font-semibold text-sm">Examinations ({data.examinations.length})</h3>
                <div className="divide-y divide-[var(--theme-border)]">
                  {data.examinations.map((ex) => (
                    <div key={ex.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
                      <div>
                        <div className="font-medium">{ex.title} ({ex.titleBn})</div>
                        <div className="tabular-nums-mono text-xs text-[var(--theme-muted)]">{ex.examDate} · {ex.status}</div>
                      </div>
                      {ex.status !== 'published' && (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              await apiRequest(`/api/principal/exams/${ex.id}/review`, {
                                method: 'PUT',
                                body: JSON.stringify({ status: 'approved' }),
                              });
                              await Swal.fire({ icon: 'success', title: 'Marks Approved', confirmButtonColor: '#174C3C' });
                              void load();
                            }}
                            className="px-3 py-1.5 border border-[var(--theme-secondary)] text-[var(--theme-secondary)] text-xs cursor-pointer btn-radius"
                          >
                            Approve Marks
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const result = await Swal.fire({
                                title: 'Reject marks?',
                                input: 'textarea',
                                inputLabel: 'Review note',
                                showCancelButton: true,
                                confirmButtonText: 'Reject',
                                confirmButtonColor: '#174C3C',
                              });
                              if (!result.isConfirmed) return;
                              await apiRequest(`/api/principal/exams/${ex.id}/review`, {
                                method: 'PUT',
                                body: JSON.stringify({ status: 'rejected', reviewNote: result.value || '' }),
                              });
                              void load();
                            }}
                            className="px-3 py-1.5 border border-red-500 text-red-600 text-xs cursor-pointer btn-radius"
                          >
                            Reject
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const confirm = await Swal.fire({
                                icon: 'warning',
                                title: 'Publish approved results?',
                                showCancelButton: true,
                                confirmButtonText: 'Publish',
                                confirmButtonColor: '#174C3C',
                              });
                              if (!confirm.isConfirmed) return;
                              try {
                                await apiRequest(`/api/principal/exams/${ex.id}/publish-results`, { method: 'PUT' });
                                await Swal.fire({ icon: 'success', title: 'Results Published', confirmButtonColor: '#174C3C' });
                                void load();
                              } catch (err) {
                                await Swal.fire({ icon: 'error', title: 'Cannot Publish', text: err instanceof Error ? err.message : 'Review marks first.', confirmButtonColor: '#174C3C' });
                              }
                            }}
                            className="px-3 py-1.5 bg-[var(--theme-primary)] text-white text-xs cursor-pointer btn-radius"
                          >
                            Publish
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] p-5 card-radius space-y-2">
                <h3 className="font-semibold text-sm">Attendance & Marks Records</h3>
                <p className="text-xs text-[var(--theme-muted)]">
                  Total recorded attendance entries: <strong className="tabular-nums-mono">{data.attendance.length}</strong> · Total recorded mark entries:{' '}
                  <strong className="tabular-nums-mono">{data.marks.length}</strong>
                </p>
              </div>
            </div>
          )}

          {tab === 'results' && (
            <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] divide-y divide-[var(--theme-border)] card-radius">
              <div className="p-5 border-b border-[var(--theme-border)]">
                <h3 className="font-semibold text-sm">Result Review & Publication</h3>
              </div>
              {data.examinations.map((exam) => (
                <div key={exam.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold">{exam.title}</div>
                    <div className="text-xs text-[var(--theme-muted)]">{exam.titleBn} · {exam.status}</div>
                  </div>
                  {exam.status !== 'published' ? (
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={async () => {
                        await apiRequest(`/api/principal/exams/${exam.id}/review`, { method: 'PUT', body: JSON.stringify({ status: 'approved' }) });
                        await Swal.fire({ icon: 'success', title: 'Marks Approved', confirmButtonColor: '#174C3C' }); void load();
                      }} className="px-3 py-2 text-xs border border-[var(--theme-secondary)] text-[var(--theme-secondary)] btn-radius cursor-pointer">Approve</button>
                      <button type="button" onClick={async () => {
                        const prompt = await Swal.fire({ title: 'Reject marks', input: 'textarea', showCancelButton: true, confirmButtonText: 'Reject', confirmButtonColor: '#174C3C' });
                        if (!prompt.isConfirmed) return;
                        await apiRequest(`/api/principal/exams/${exam.id}/review`, { method: 'PUT', body: JSON.stringify({ status: 'rejected', reviewNote: prompt.value || '' }) });
                        void load();
                      }} className="px-3 py-2 text-xs border border-red-400 text-red-600 btn-radius cursor-pointer">Reject</button>
                      <button type="button" onClick={async () => {
                        const confirm = await Swal.fire({ title: 'Publish approved results?', showCancelButton: true, confirmButtonText: 'Publish', confirmButtonColor: '#174C3C' });
                        if (!confirm.isConfirmed) return;
                        try { await apiRequest(`/api/principal/exams/${exam.id}/publish-results`, { method: 'PUT' }); await Swal.fire({ icon: 'success', title: 'Results Published', confirmButtonColor: '#174C3C' }); void load(); } catch (err) { await Swal.fire({ icon: 'error', title: 'Cannot Publish', text: err instanceof Error ? err.message : 'Review marks first.', confirmButtonColor: '#174C3C' }); }
                      }} className="px-3 py-2 text-xs bg-[var(--theme-primary)] text-white btn-radius cursor-pointer">Publish</button>
                    </div>
                  ) : (
                    <span className="px-3 py-2 text-xs bg-[var(--theme-sage)] text-[var(--theme-primary)] btn-radius">Published</span>
                  )}
                </div>
              ))}
              {data.examinations.length === 0 && <div className="p-8 text-center text-sm text-[var(--theme-muted)]">No examinations available.</div>}
            </div>
          )}

          {tab === 'notices' && (
            <div className="space-y-6">
              <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] divide-y divide-[var(--theme-border)] card-radius">
                <div className="p-4 font-semibold text-sm flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[var(--theme-primary)]" />
                  <span>Institutional Statements & Notices</span>
                </div>
                {data.notices.map((n) => (
                  <div key={n.id} className="p-5 space-y-1">
                    <div className="text-xs text-[var(--theme-muted)]">{n.category.toUpperCase()} · {n.publishedAt}</div>
                    <div className="font-semibold text-sm">{n.title.en}</div>
                    <p className="text-xs text-[var(--theme-muted)]">{n.body.en}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'profile' && (
            <form onSubmit={handleSaveProfile} className="bg-[var(--theme-surface)] border border-[var(--theme-border)] p-6 max-w-lg space-y-4 card-radius">
              <h3 className="font-semibold text-base">Principal Account Settings</h3>
              <div className="p-3 bg-[var(--theme-canvas)] border border-[var(--theme-border)] text-xs space-y-1 card-radius">
                <div><strong>Email:</strong> {user?.email}</div>
                <div><strong>Role:</strong> Principal</div>
                <div><strong>Status:</strong> <span className="text-emerald-700 font-semibold uppercase">{user?.status}</span></div>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Display Name</label>
                <input
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
                />
              </div>
              <button
                type="submit"
                disabled={savingProfile}
                className="px-5 py-2 bg-[var(--theme-primary)] text-white text-xs font-semibold hover:bg-[var(--theme-primary-dark)] cursor-pointer btn-radius"
              >
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </button>
            </form>
          )}
        </div>
      )}
    </PortalShell>
  );
}
