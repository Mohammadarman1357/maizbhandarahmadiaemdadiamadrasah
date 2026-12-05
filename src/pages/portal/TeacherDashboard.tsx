import { useCallback, useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import { BookOpen, CheckSquare, ClipboardList, LayoutDashboard, Megaphone, User } from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import { apiRequest } from '../../lib/api';
import { PortalShell } from './PortalShell';
import type { AdminWorkspaceData } from './PortalTypes';

interface TeacherDashboardPayload {
  teacher: AdminWorkspaceData['teachers'][number] | null;
  classes: AdminWorkspaceData['classes'];
  sections: AdminWorkspaceData['sections'];
  subjects: AdminWorkspaceData['subjects'];
  students: AdminWorkspaceData['students'];
  attendance: AdminWorkspaceData['attendance'];
  examinations: AdminWorkspaceData['examinations'];
  marks: AdminWorkspaceData['marks'];
  notices: AdminWorkspaceData['notices'];
}

export function TeacherDashboard() {
  const { user } = useAppContext();
  const [tab, setTab] = useState('overview');
  const [data, setData] = useState<TeacherDashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [attClassId, setAttClassId] = useState('');
  const [attDate, setAttDate] = useState(new Date().toISOString().slice(0, 10));
  const [attStatuses, setAttStatuses] = useState<Record<string, 'present' | 'absent' | 'late' | 'leave'>>({});

  const [examId, setExamId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [marksMap, setMarksMap] = useState<Record<string, number>>({});
  const [marksAbsentMap, setMarksAbsentMap] = useState<Record<string, boolean>>({});
  const [marksRemarksMap, setMarksRemarksMap] = useState<Record<string, string>>({});

  const [phone, setPhone] = useState('');
  const [qualifications, setQualifications] = useState('');

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await apiRequest<TeacherDashboardPayload>('/api/teacher/dashboard');
      setData(res);
      if (res.classes[0] && !attClassId) setAttClassId(res.classes[0].id);
      if (res.examinations[0] && !examId) setExamId(res.examinations[0].id);
      if (res.subjects[0] && !subjectId) setSubjectId(res.subjects[0].id);
      if (res.teacher) {
        setPhone(res.teacher.phone?.en || res.teacher.phone?.bn || '');
        setQualifications(res.teacher.qualifications?.en || res.teacher.qualifications?.bn || '');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load teacher portal.');
    } finally {
      setLoading(false);
    }
  }, [attClassId, examId, subjectId]);

  useEffect(() => {
    void load();
  }, [load]);

  const submitAttendance = async () => {
    if (!data || !attClassId) return;
    const classStudents = data.students.filter((s) => s.classId === attClassId);
    const secId = classStudents[0]?.sectionId || 'sec-dak8-a';
    try {
      await apiRequest('/api/teacher/attendance', {
        method: 'POST',
        body: JSON.stringify({
          date: attDate,
          classId: attClassId,
          sectionId: secId,
          records: classStudents.map((s) => ({
            studentId: s.id,
            status: attStatuses[s.id] || 'present',
          })),
        }),
      });
      await Swal.fire({ icon: 'success', title: 'Attendance Saved', confirmButtonColor: '#174C3C' });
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

  const submitMarks = async () => {
    if (!data || !examId || !subjectId) return;
    const sub = data.subjects.find((s) => s.id === subjectId);
    const classStudents = data.students.filter((s) => s.classId === sub?.classId);
    try {
      await apiRequest('/api/teacher/marks', {
        method: 'POST',
        body: JSON.stringify({
          examId,
          subjectId,
          status: 'submitted',
          entries: classStudents.map((s) => ({
            studentId: s.id,
            obtainedMarks: Number(marksMap[s.id] ?? 0),
            absent: Boolean(marksAbsentMap[s.id]),
            remarks: marksRemarksMap[s.id] || '',
          })),
        }),
      });
      await Swal.fire({ icon: 'success', title: 'Marks Saved & Grades Calculated', confirmButtonColor: '#174C3C' });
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

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/teacher/profile', {
        method: 'PUT',
        body: JSON.stringify({ phone, qualifications }),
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

  const navItems = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'classes', label: 'Classes & Students', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'attendance', label: 'Attendance', icon: <CheckSquare className="w-4 h-4" /> },
    { id: 'marks', label: 'Marks Entry', icon: <ClipboardList className="w-4 h-4" /> },
    { id: 'exams', label: 'Examinations & Routines', icon: <ClipboardList className="w-4 h-4" /> },
    { id: 'notices', label: 'Notices', icon: <Megaphone className="w-4 h-4" /> },
    { id: 'profile', label: 'My Profile', icon: <User className="w-4 h-4" /> },
  ];

  return (
    <PortalShell roleTitle="Faculty Portal" navItems={navItems} activeTab={tab} onSelectTab={setTab}>
      {loading && <div className="p-8 bg-[var(--theme-surface)] border border-[var(--theme-border)] text-sm card-radius">Loading faculty workspace...</div>}
      {error && (
        <div className="p-6 bg-[var(--theme-surface)] border border-[var(--theme-border)] space-y-2 card-radius">
          <div className="text-xs font-semibold uppercase tracking-wider text-[var(--theme-secondary)]">
            Account Status: {user?.status} · Role: Teacher
          </div>
          <div className="text-sm font-medium text-[var(--theme-text)]">{error}</div>
          <p className="text-xs text-[var(--theme-muted)]">
            Your faculty account ({user?.email}) is active. Ask your Super Admin or Admin to link your Faculty Record in User Management.
          </p>
        </div>
      )}
      {!loading && data && (
        <div className="space-y-6">
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] p-5 card-radius">
                  <div className="text-xs text-[var(--theme-muted)]">Assigned Classes</div>
                  <div className="text-2xl font-semibold tabular-nums-mono mt-1">{data.classes.length}</div>
                </div>
                <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] p-5 card-radius">
                  <div className="text-xs text-[var(--theme-muted)]">Assigned Subjects</div>
                  <div className="text-2xl font-semibold tabular-nums-mono mt-1">{data.subjects.length}</div>
                </div>
                <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] p-5 card-radius">
                  <div className="text-xs text-[var(--theme-muted)]">Students in Scope</div>
                  <div className="text-2xl font-semibold tabular-nums-mono mt-1">{data.students.length}</div>
                </div>
              </div>
              {data.teacher && (
                <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] p-6 space-y-2 card-radius">
                  <div className="text-xs text-[var(--theme-secondary)] font-semibold">{data.teacher.employeeId}</div>
                  <h2 className="text-lg font-semibold">{data.teacher.name.en} ({data.teacher.name.bn})</h2>
                  <p className="text-sm text-[var(--theme-muted)]">{data.teacher.designation.en} · {data.teacher.qualifications.en}</p>
                </div>
              )}
            </div>
          )}

          {tab === 'classes' && (
            <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] overflow-x-auto card-radius">
              <table className="w-full text-sm text-left">
                <thead className="bg-[var(--theme-sage)]/55 border-b border-[var(--theme-border)] text-xs text-[var(--theme-muted)]">
                  <tr>
                    <th className="px-4 py-3">Student ID</th>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Class</th>
                    <th className="px-4 py-3">Roll</th>
                    <th className="px-4 py-3">Guardian Phone</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--theme-border)]">
                  {data.students.map((stu) => (
                    <tr key={stu.id} className="hover:bg-[var(--theme-canvas)]/70">
                      <td className="px-4 py-3 tabular-nums-mono text-xs">{stu.studentCode}</td>
                      <td className="px-4 py-3 font-medium">{stu.name}</td>
                      <td className="px-4 py-3">{data.classes.find((c) => c.id === stu.classId)?.name}</td>
                      <td className="px-4 py-3 tabular-nums-mono">{stu.rollNumber}</td>
                      <td className="px-4 py-3 tabular-nums-mono text-xs">{stu.guardianPhone}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'attendance' && (
            <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] p-6 space-y-5 card-radius">
              <div className="flex flex-wrap gap-4 items-end">
                <div>
                  <label className="block text-xs font-medium mb-1">Class</label>
                  <select
                    value={attClassId}
                    onChange={(e) => setAttClassId(e.target.value)}
                    className="px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
                  >
                    {data.classes.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Date</label>
                  <input
                    type="date"
                    value={attDate}
                    onChange={(e) => setAttDate(e.target.value)}
                    className="px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void submitAttendance()}
                  className="px-5 py-2 bg-[var(--theme-primary)] text-white text-xs font-semibold hover:bg-[var(--theme-primary-dark)] cursor-pointer btn-radius"
                >
                  Save Attendance
                </button>
              </div>
              <div className="divide-y divide-[var(--theme-border)] border-t border-[var(--theme-border)]">
                {data.students
                  .filter((s) => s.classId === attClassId)
                  .map((stu) => (
                    <div key={stu.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <span className="tabular-nums-mono text-xs text-[var(--theme-muted)] mr-2">#{stu.rollNumber}</span>
                        <span className="text-sm font-medium">{stu.name}</span>
                      </div>
                      <div className="flex gap-1">
                        {(['present', 'absent', 'late', 'leave'] as const).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setAttStatuses((p) => ({ ...p, [stu.id]: st }))}
                            className={`px-3 py-1 text-xs capitalize border cursor-pointer btn-radius ${
                              (attStatuses[stu.id] || 'present') === st
                                ? 'bg-[var(--theme-primary)] text-white border-[var(--theme-primary)]'
                                : 'bg-[var(--theme-canvas)] text-[var(--theme-text)] border-[var(--theme-border)]'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {tab === 'marks' && (
            <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] p-6 space-y-5 card-radius">
              <div className="flex flex-wrap gap-4 items-end">
                <div>
                  <label className="block text-xs font-medium mb-1">Examination</label>
                  <select
                    value={examId}
                    onChange={(e) => setExamId(e.target.value)}
                    className="px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
                  >
                    {data.examinations.map((ex) => (
                      <option key={ex.id} value={ex.id}>{ex.title}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Assigned Subject</label>
                  <select
                    value={subjectId}
                    onChange={(e) => setSubjectId(e.target.value)}
                    className="px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
                  >
                    {data.subjects.map((sub) => (
                      <option key={sub.id} value={sub.id}>{sub.code} · {sub.name}</option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => void submitMarks()}
                  className="px-5 py-2 bg-[var(--theme-primary)] text-white text-xs font-semibold hover:bg-[var(--theme-primary-dark)] cursor-pointer btn-radius"
                >
                  Submit Marks
                </button>
              </div>
              <div className="divide-y divide-[var(--theme-border)] border-t border-[var(--theme-border)]">
                {data.students
                  .filter((s) => s.classId === data.subjects.find((sb) => sb.id === subjectId)?.classId)
                  .map((stu) => {
                    const existing = data.marks.find(
                      (m) => m.examId === examId && m.subjectId === subjectId && m.studentId === stu.id
                    );
                    return (
                      <div key={stu.id} className="py-3 flex items-center justify-between gap-4">
                        <div className="text-sm font-medium">
                          <span className="tabular-nums-mono text-xs text-[var(--theme-muted)] mr-2">#{stu.rollNumber}</span>
                          {stu.name}
                        </div>
                        <div className="flex items-center gap-3">
                          {existing && (
                            <span className="tabular-nums-mono text-xs text-[var(--theme-secondary)]">
                              Saved: {existing.obtainedMarks} ({existing.grade})
                            </span>
                          )}
                          <input
                            type="number"
                            min={0}
                            max={100}
                            defaultValue={existing?.obtainedMarks ?? ''}
                            disabled={Boolean(marksAbsentMap[stu.id])}
                            onChange={(e) =>
                              setMarksMap((p) => ({ ...p, [stu.id]: Number(e.target.value) }))
                            }
                            placeholder="0-100"
                            className="w-24 px-3 py-1.5 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] tabular-nums-mono btn-radius"
                          />
                          <label className="inline-flex items-center gap-1 text-xs">
                            <input type="checkbox" checked={Boolean(marksAbsentMap[stu.id])} onChange={(e) => setMarksAbsentMap((p) => ({ ...p, [stu.id]: e.target.checked }))} />
                            Absent
                          </label>
                          <input
                            value={marksRemarksMap[stu.id] || ''}
                            onChange={(e) => setMarksRemarksMap((p) => ({ ...p, [stu.id]: e.target.value }))}
                            placeholder="Remarks"
                            className="w-32 px-2 py-1.5 text-xs border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
                          />
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {tab === 'exams' && (
            <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] divide-y divide-[var(--theme-border)] card-radius">
              <div className="p-5 border-b border-[var(--theme-border)]">
                <h3 className="font-semibold text-sm">Assigned Examinations & Routines</h3>
              </div>
              {data.examinations.map((exam) => (
                <div key={exam.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold">{exam.title}</div>
                    <div className="text-xs text-[var(--theme-muted)]">{exam.titleBn} · {exam.status}</div>
                  </div>
                  <button type="button" onClick={() => { setExamId(exam.id); setTab('marks'); }} className="px-3 py-2 text-xs bg-[var(--theme-primary)] text-white btn-radius cursor-pointer">Enter Marks</button>
                </div>
              ))}
              {data.examinations.length === 0 && <div className="p-8 text-center text-sm text-[var(--theme-muted)]">No examinations assigned to your classes.</div>}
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
              <h3 className="font-semibold text-base">Update Faculty Profile</h3>
              <div>
                <label className="block text-xs font-medium mb-1">Phone</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Qualifications</label>
                <input
                  value={qualifications}
                  onChange={(e) => setQualifications(e.target.value)}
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
