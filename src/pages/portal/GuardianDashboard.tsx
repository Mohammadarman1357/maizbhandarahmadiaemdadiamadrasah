import { useCallback, useEffect, useState } from 'react';
import { Award, LayoutDashboard, Megaphone, Users } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { PortalShell } from './PortalShell';
import type { AdminWorkspaceData } from './PortalTypes';

interface GuardianDashboardPayload {
  guardian: AdminWorkspaceData['guardians'][number];
  linkedStudents: {
    student: AdminWorkspaceData['students'][number];
    classItem?: AdminWorkspaceData['classes'][number];
    attendance: AdminWorkspaceData['attendance'];
    marks: AdminWorkspaceData['marks'];
    subjects: AdminWorkspaceData['subjects'];
    examinations: AdminWorkspaceData['examinations'];
  }[];
  notices: AdminWorkspaceData['notices'];
}

export function GuardianDashboard() {
  const [tab, setTab] = useState('overview');
  const [data, setData] = useState<GuardianDashboardPayload | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await apiRequest<GuardianDashboardPayload>('/api/guardian/dashboard');
      setData(res);
      if (res.linkedStudents[0] && !selectedStudentId) {
        setSelectedStudentId(res.linkedStudents[0].student.id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load guardian portal.');
    } finally {
      setLoading(false);
    }
  }, [selectedStudentId]);

  useEffect(() => {
    void load();
  }, [load]);

  const activeWard =
    data?.linkedStudents.find((w) => w.student.id === selectedStudentId) || data?.linkedStudents[0];

  const navItems = [
    { id: 'overview', label: 'Linked Students', icon: <Users className="w-4 h-4" /> },
    { id: 'progress', label: 'Attendance & Results', icon: <Award className="w-4 h-4" /> },
    { id: 'notices', label: 'School Notices', icon: <Megaphone className="w-4 h-4" /> },
  ];

  return (
    <PortalShell roleTitle="Guardian Portal" navItems={navItems} activeTab={tab} onSelectTab={setTab}>
      {loading && <div className="p-8 bg-[var(--theme-surface)] border border-[var(--theme-border)] text-sm card-radius">Loading linked student records...</div>}
      {error && <div className="p-6 bg-[var(--theme-surface)] border border-red-300 text-sm text-red-700 card-radius">{error}</div>}
      {!loading && data && (
        <div className="space-y-6">
          {/* Ward selector */}
          {data.linkedStudents.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 bg-[var(--theme-surface)] border border-[var(--theme-border)] p-3 card-radius">
              <span className="text-xs text-[var(--theme-muted)] mr-2 flex items-center gap-1.5">
                <LayoutDashboard className="w-3.5 h-3.5" /> Linked Students:
              </span>
              {data.linkedStudents.map((w) => (
                <button
                  key={w.student.id}
                  type="button"
                  onClick={() => setSelectedStudentId(w.student.id)}
                  className={`px-3 py-1.5 text-xs font-medium cursor-pointer btn-radius ${
                    activeWard?.student.id === w.student.id
                      ? 'bg-[var(--theme-primary)] text-white'
                      : 'bg-[var(--theme-canvas)] text-[var(--theme-text)] border border-[var(--theme-border)]'
                  }`}
                >
                  {w.student.name}
                </button>
              ))}
            </div>
          )}

          {tab === 'overview' && activeWard && (
            <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] p-6 space-y-4 card-radius">
              <div className="text-xs text-[var(--theme-secondary)] font-semibold tabular-nums-mono">
                {activeWard.student.studentCode}
              </div>
              <h2 className="text-xl font-semibold">{activeWard.student.name}</h2>
              <p className="text-sm text-[var(--theme-muted)]">
                {activeWard.classItem?.name} · Roll #{activeWard.student.rollNumber} · Status: {activeWard.student.status}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[var(--theme-border)]">
                <div className="p-4 bg-[var(--theme-canvas)] border border-[var(--theme-border)] card-radius">
                  <div className="text-xs text-[var(--theme-muted)]">Recorded Attendance Days</div>
                  <div className="text-xl font-semibold tabular-nums-mono mt-1">{activeWard.attendance.length}</div>
                </div>
                <div className="p-4 bg-[var(--theme-canvas)] border border-[var(--theme-border)] card-radius">
                  <div className="text-xs text-[var(--theme-muted)]">Published Subject Grades</div>
                  <div className="text-xl font-semibold tabular-nums-mono mt-1">{activeWard.marks.length}</div>
                </div>
              </div>
            </div>
          )}

          {tab === 'progress' && activeWard && (
            <div className="space-y-6">
              <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] overflow-x-auto card-radius">
                <div className="px-4 py-3 border-b border-[var(--theme-border)] font-semibold text-sm">
                  Published Examination Results
                </div>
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
                    {activeWard.marks.map((m) => (
                      <tr key={m.id}>
                        <td className="px-4 py-3 font-medium">
                          {activeWard.subjects.find((s) => s.id === m.subjectId)?.name || m.subjectId}
                        </td>
                        <td className="px-4 py-3 tabular-nums-mono">{m.obtainedMarks} / {m.fullMarks}</td>
                        <td className="px-4 py-3 font-semibold text-[var(--theme-primary)]">{m.grade}</td>
                        <td className="px-4 py-3 tabular-nums-mono">{m.gpa.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] overflow-x-auto card-radius">
                <div className="px-4 py-3 border-b border-[var(--theme-border)] font-semibold text-sm">
                  Attendance Log
                </div>
                <table className="w-full text-sm text-left">
                  <thead className="bg-[var(--theme-sage)]/55 border-b border-[var(--theme-border)] text-xs text-[var(--theme-muted)]">
                    <tr>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--theme-border)]">
                    {activeWard.attendance.map((a) => (
                      <tr key={a.id}>
                        <td className="px-4 py-3 tabular-nums-mono text-xs">{a.date}</td>
                        <td className="px-4 py-3 capitalize font-medium">{a.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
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
        </div>
      )}
    </PortalShell>
  );
}
