import { useCallback, useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import { Award, BookOpen, CalendarCheck, LayoutDashboard, Megaphone, User } from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import { apiRequest } from '../../lib/api';
import { PortalShell } from './PortalShell';
import type { AdminWorkspaceData } from './PortalTypes';

interface StudentDashboardPayload {
  student: AdminWorkspaceData['students'][number];
  classItem?: AdminWorkspaceData['classes'][number];
  section?: AdminWorkspaceData['sections'][number];
  subjects: AdminWorkspaceData['subjects'];
  attendance: AdminWorkspaceData['attendance'];
  examinations: AdminWorkspaceData['examinations'];
  marks: AdminWorkspaceData['marks'];
  notices: AdminWorkspaceData['notices'];
  programs: AdminWorkspaceData['programs'];
  assignments: AdminWorkspaceData['assignments'];
  fees: AdminWorkspaceData['fees'];
  leaves: AdminWorkspaceData['leaves'];
  communications: AdminWorkspaceData['communications'];
}

export function StudentDashboard() {
  const { user } = useAppContext();
  const [tab, setTab] = useState('overview');
  const [data, setData] = useState<StudentDashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [address, setAddress] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await apiRequest<StudentDashboardPayload>('/api/student/dashboard');
      setData(res);
      setAddress(res.student.address);
      setGuardianPhone(res.student.guardianPhone);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load student portal.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/student/profile', {
        method: 'PUT',
        body: JSON.stringify({ address, guardianPhone }),
      });
      await Swal.fire({ icon: 'success', title: 'Profile Updated', confirmButtonColor: '#174C3C' });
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

  const presentCount = data?.attendance.filter((a) => a.status === 'present' || a.status === 'late').length || 0;
  const attPct = data && data.attendance.length > 0 ? Math.round((presentCount / data.attendance.length) * 100) : 100;
  const avgGpa =
    data && data.marks.length > 0
      ? (data.marks.reduce((acc, m) => acc + m.gpa, 0) / data.marks.length).toFixed(2)
      : '—';

  const navItems = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'academics', label: 'Class & Subjects', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'attendance', label: 'Attendance', icon: <CalendarCheck className="w-4 h-4" /> },
    { id: 'results', label: 'Exams & Results', icon: <Award className="w-4 h-4" /> },
    { id: 'assignments', label: 'Homework & Fees', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'notices', label: 'Notices', icon: <Megaphone className="w-4 h-4" /> },
    { id: 'profile', label: 'Profile', icon: <User className="w-4 h-4" /> },
  ];

  return (
    <PortalShell roleTitle="Student Portal" navItems={navItems} activeTab={tab} onSelectTab={setTab}>
      {loading && <div className="p-8 bg-[var(--theme-surface)] border border-[var(--theme-border)] text-sm card-radius">Loading student records...</div>}
      {error && (
        <div className="p-6 bg-[var(--theme-surface)] border border-[var(--theme-border)] space-y-2 card-radius">
          <div className="text-xs font-semibold uppercase tracking-wider text-[var(--theme-secondary)]">
            Account Status: {user?.status} · Role: Student
          </div>
          <div className="text-sm font-medium text-[var(--theme-text)]">{error}</div>
          <p className="text-xs text-[var(--theme-muted)]">
            Your student account ({user?.email}) is active. If your academic roll/class record has not been linked yet, please ask your Madrasah Administrator to link your Student Record from User Management.
          </p>
        </div>
      )}
      {!loading && data && (
        <div className="space-y-6">
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 card-radius">
                <div>
                  <div className="tabular-nums-mono text-xs text-[var(--theme-secondary)] font-semibold">
                    {data.student.studentCode}
                  </div>
                  <h2 className="text-xl font-semibold mt-1">{data.student.name}</h2>
                  <div className="text-sm text-[var(--theme-muted)]">
                    {data.classItem?.name} · {data.section?.name} · Roll #{data.student.rollNumber}
                  </div>
                </div>
                <div className="text-sm text-[var(--theme-muted)]">Guardian: {data.student.guardianName}</div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] p-5 card-radius">
                  <div className="text-xs text-[var(--theme-muted)]">Attendance Rate</div>
                  <div className="text-2xl font-semibold tabular-nums-mono mt-1">{attPct}%</div>
                </div>
                <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] p-5 card-radius">
                  <div className="text-xs text-[var(--theme-muted)]">Enrolled Subjects</div>
                  <div className="text-2xl font-semibold tabular-nums-mono mt-1">{data.subjects.length}</div>
                </div>
                <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] p-5 card-radius">
                  <div className="text-xs text-[var(--theme-muted)]">Published GPA</div>
                  <div className="text-2xl font-semibold tabular-nums-mono mt-1">{avgGpa}</div>
                </div>
              </div>
            </div>
          )}

          {tab === 'academics' && (
            <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] overflow-x-auto card-radius">
              <table className="w-full text-sm text-left">
                <thead className="bg-[var(--theme-sage)]/55 border-b border-[var(--theme-border)] text-xs text-[var(--theme-muted)]">
                  <tr>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Subject</th>
                    <th className="px-4 py-3">Full Marks</th>
                    <th className="px-4 py-3">Pass Marks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--theme-border)]">
                  {data.subjects.map((s) => (
                    <tr key={s.id}>
                      <td className="px-4 py-3 tabular-nums-mono text-xs">{s.code}</td>
                      <td className="px-4 py-3 font-medium">{s.name} ({s.nameBn})</td>
                      <td className="px-4 py-3 tabular-nums-mono">{s.fullMarks}</td>
                      <td className="px-4 py-3 tabular-nums-mono">{s.passMarks}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'attendance' && (
            <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] overflow-x-auto card-radius">
              <table className="w-full text-sm text-left">
                <thead className="bg-[var(--theme-sage)]/55 border-b border-[var(--theme-border)] text-xs text-[var(--theme-muted)]">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--theme-border)]">
                  {data.attendance.map((a) => (
                    <tr key={a.id}>
                      <td className="px-4 py-3 tabular-nums-mono text-xs">{a.date}</td>
                      <td className="px-4 py-3 capitalize font-medium">{a.status}</td>
                      <td className="px-4 py-3 text-xs text-[var(--theme-muted)]">{a.remarks || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'results' && (
            <div className="space-y-6">
              <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] p-6 card-radius">
                <h3 className="font-semibold text-base mb-4">Examination Schedule</h3>
                <div className="divide-y divide-[var(--theme-border)]">
                  {data.examinations.map((ex) => (
                    <div key={ex.id} className="py-3 flex justify-between text-sm">
                      <span>{ex.title}</span>
                      <span className="tabular-nums-mono text-xs text-[var(--theme-muted)]">{ex.examDate} · {ex.status}</span>
                    </div>
                  ))}
                </div>
              </div>
              {data.marks.length > 0 && (
                <button type="button" onClick={() => window.print()} className="px-4 py-2 border border-[var(--theme-border)] text-xs font-semibold btn-radius cursor-pointer print:hidden">
                  Print Published Result
                </button>
              )}
              <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] overflow-x-auto card-radius">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[var(--theme-sage)]/55 border-b border-[var(--theme-border)] text-xs text-[var(--theme-muted)]">
                    <tr>
                      <th className="px-4 py-3">Subject</th>
                      <th className="px-4 py-3">Marks</th>
                      <th className="px-4 py-3">Grade</th>
                      <th className="px-4 py-3">GPA</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--theme-border)]">
                    {data.marks.map((m) => (
                      <tr key={m.id}>
                        <td className="px-4 py-3 font-medium">
                          {data.subjects.find((s) => s.id === m.subjectId)?.name || m.subjectId}
                        </td>
                        <td className="px-4 py-3 tabular-nums-mono">{m.obtainedMarks} / {m.fullMarks}</td>
                        <td className="px-4 py-3 font-semibold text-[var(--theme-primary)]">{m.grade}</td>
                        <td className="px-4 py-3 tabular-nums-mono">{m.gpa.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'assignments' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] divide-y divide-[var(--theme-border)] card-radius">
                <div className="p-5 font-semibold text-sm">Homework & Assignments</div>
                {data.assignments.map((item) => (
                  <div key={item.id} className="p-4"><div className="text-sm font-semibold">{item.title.en}</div><div className="text-xs text-[var(--theme-muted)]">Due {item.dueDate} · {item.status}</div></div>
                ))}
                {data.assignments.length === 0 && <div className="p-8 text-center text-sm text-[var(--theme-muted)]">No assignments.</div>}
              </div>
              <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] divide-y divide-[var(--theme-border)] card-radius">
                <div className="p-5 font-semibold text-sm">Fee Status</div>
                {data.fees.map((fee) => (
                  <div key={fee.id} className="p-4 flex justify-between gap-3"><div><div className="text-sm font-semibold">{fee.category.en}</div><div className="text-xs text-[var(--theme-muted)]">Due {fee.dueDate}</div></div><div className="text-sm tabular-nums-mono">{fee.paidAmount}/{fee.amount} · {fee.status}</div></div>
                ))}
                {data.fees.length === 0 && <div className="p-8 text-center text-sm text-[var(--theme-muted)]">No fee records.</div>}
              </div>
            </div>
          )}

          {tab === 'notices' && (
            <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] divide-y divide-[var(--theme-border)] card-radius">
              {data.notices.map((n) => (
                <div key={n.id} className="p-5 space-y-1">
                  <div className="text-xs text-[var(--theme-muted)]">{n.category.toUpperCase()} · {n.publishedAt}</div>
                  <div className="font-semibold text-sm">{n.title.en}</div>
                  <p className="text-xs text-[var(--theme-muted)]">{n.body.en}</p>
                </div>
              ))}
            </div>
          )}

          {tab === 'profile' && (
            <form onSubmit={saveProfile} className="bg-[var(--theme-surface)] border border-[var(--theme-border)] p-6 max-w-lg space-y-4 card-radius">
              <h3 className="font-semibold text-base">Contact Preferences</h3>
              <div>
                <label className="block text-xs font-medium mb-1">Address</label>
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Guardian Phone</label>
                <input
                  value={guardianPhone}
                  onChange={(e) => setGuardianPhone(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
                />
              </div>
              <button type="submit" className="px-5 py-2 bg-[var(--theme-primary)] text-white text-xs font-semibold hover:bg-[var(--theme-primary-dark)] cursor-pointer btn-radius">
                Save Changes
              </button>
            </form>
          )}
        </div>
      )}
    </PortalShell>
  );
}
