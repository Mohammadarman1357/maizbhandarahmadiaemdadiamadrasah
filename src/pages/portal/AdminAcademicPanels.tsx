import { useState } from 'react';
import Swal from 'sweetalert2';
import { apiRequest } from '../../lib/api';
import type { AdminWorkspaceData } from './PortalTypes';

interface Props {
  data: AdminWorkspaceData;
  onRefresh: () => void;
}

export function AdminAttendanceExamsPanel({ data, onRefresh, mode }: Props & { mode: 'attendance' | 'exams' }) {
  const [attClassId, setAttClassId] = useState(data.classes[2]?.id || data.classes[0]?.id || '');
  const [attDate, setAttDate] = useState(new Date().toISOString().slice(0, 10));
  const [attMap, setAttMap] = useState<Record<string, 'present' | 'absent' | 'late' | 'leave'>>({});

  const [examTitle, setExamTitle] = useState('');
  const [examTitleBn, setExamTitleBn] = useState('');
  const [examTitleAr, setExamTitleAr] = useState('');
  const [examType, setExamType] = useState('Annual Examination');
  const [examClassId, setExamClassId] = useState(data.classes[2]?.id || data.classes[0]?.id || '');
  const [examDate, setExamDate] = useState(new Date().toISOString().slice(0, 10));
  const [examEndDate, setExamEndDate] = useState(new Date().toISOString().slice(0, 10));
  const [routineMap, setRoutineMap] = useState<Record<string, { examDate: string; startTime: string; endTime: string; room: string; venue: string }>>({});

  const [selectedExamId, setSelectedExamId] = useState(data.examinations[0]?.id || '');
  const [selectedSubjectId, setSelectedSubjectId] = useState(data.subjects[0]?.id || '');
  const [marksMap, setMarksMap] = useState<Record<string, number>>({});
  const [marksAbsentMap, setMarksAbsentMap] = useState<Record<string, boolean>>({});
  const [marksRemarksMap, setMarksRemarksMap] = useState<Record<string, string>>({});

  if (mode === 'attendance') {
    const classStudents = data.students.filter((s) => s.classId === attClassId && s.status === 'active');
    return (
      <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] p-6 space-y-5 card-radius">
        <div className="flex flex-wrap gap-4 items-end">
          <div>
            <label className="block text-xs font-medium mb-1">Class</label>
            <select value={attClassId} onChange={(e) => setAttClassId(e.target.value)} className="px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius">
              {data.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Date</label>
            <input type="date" value={attDate} onChange={(e) => setAttDate(e.target.value)} className="px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius" />
          </div>
          <button
            type="button"
            onClick={async () => {
              const secId = classStudents[0]?.sectionId || 'sec-dak8-a';
              await apiRequest('/api/admin/attendance', {
                method: 'POST',
                body: JSON.stringify({
                  date: attDate,
                  classId: attClassId,
                  sectionId: secId,
                  records: classStudents.map((s) => ({ studentId: s.id, status: attMap[s.id] || 'present' })),
                }),
              });
              await Swal.fire({ icon: 'success', title: 'Attendance Saved', confirmButtonColor: '#174C3C' });
              onRefresh();
            }}
            className="px-5 py-2 bg-[var(--theme-primary)] text-white text-xs font-semibold cursor-pointer btn-radius hover:bg-[var(--theme-primary-dark)]"
          >
            Save Class Attendance
          </button>
        </div>

        <div className="divide-y divide-[var(--theme-border)] border-t border-[var(--theme-border)]">
          {classStudents.length === 0 ? (
            <div className="py-8 text-sm text-[var(--theme-muted)]">No active students in this class.</div>
          ) : (
            classStudents.map((stu) => (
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
                      onClick={() => setAttMap((p) => ({ ...p, [stu.id]: st }))}
                      className={`px-3 py-1 text-xs capitalize border cursor-pointer btn-radius ${
                        (attMap[stu.id] || 'present') === st
                          ? 'bg-[var(--theme-primary)] text-white border-[var(--theme-primary)]'
                          : 'bg-[var(--theme-canvas)] text-[var(--theme-text)] border-[var(--theme-border)]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  const activeSubject = data.subjects.find((s) => s.id === selectedSubjectId);
  const examStudents = data.students.filter((s) => s.classId === activeSubject?.classId);

  return (
    <div className="space-y-6">
      <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] p-6 space-y-4 card-radius">
        <h3 className="font-semibold text-base">Create Examination</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input placeholder="Title (English)" value={examTitle} onChange={(e) => setExamTitle(e.target.value)} className="px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius" />
          <input placeholder="Title (Bangla)" value={examTitleBn} onChange={(e) => setExamTitleBn(e.target.value)} className="px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius" />
          <input placeholder="Title (Arabic)" value={examTitleAr} onChange={(e) => setExamTitleAr(e.target.value)} dir="rtl" className="px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius" />
          <input placeholder="Examination type" value={examType} onChange={(e) => setExamType(e.target.value)} className="px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius" />
          <select value={examClassId} onChange={(e) => setExamClassId(e.target.value)} className="px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius">
            {data.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <div className="flex gap-2">
            <input type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius" />
            <input type="date" value={examEndDate} onChange={(e) => setExamEndDate(e.target.value)} className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius" />
          </div>
        </div>
        <div className="divide-y divide-[var(--theme-border)] border border-[var(--theme-border)] card-radius">
          {data.subjects.filter((subject) => subject.classId === examClassId).map((subject) => {
            const row = routineMap[subject.id] || { examDate, startTime: '09:00', endTime: '10:30', room: '', venue: '' };
            return (
              <div key={subject.id} className="p-3 grid grid-cols-2 md:grid-cols-6 gap-2 items-center">
                <div className="text-xs font-medium">{subject.code} · {subject.name}</div>
                <input type="date" value={row.examDate} onChange={(e) => setRoutineMap((p) => ({ ...p, [subject.id]: { ...row, examDate: e.target.value } }))} className="px-2 py-1.5 text-xs border border-[var(--theme-border)] btn-radius" />
                <input type="time" value={row.startTime} onChange={(e) => setRoutineMap((p) => ({ ...p, [subject.id]: { ...row, startTime: e.target.value } }))} className="px-2 py-1.5 text-xs border border-[var(--theme-border)] btn-radius" />
                <input type="time" value={row.endTime} onChange={(e) => setRoutineMap((p) => ({ ...p, [subject.id]: { ...row, endTime: e.target.value } }))} className="px-2 py-1.5 text-xs border border-[var(--theme-border)] btn-radius" />
                <input placeholder="Room" value={row.room} onChange={(e) => setRoutineMap((p) => ({ ...p, [subject.id]: { ...row, room: e.target.value } }))} className="px-2 py-1.5 text-xs border border-[var(--theme-border)] btn-radius" />
                <input placeholder="Venue" value={row.venue} onChange={(e) => setRoutineMap((p) => ({ ...p, [subject.id]: { ...row, venue: e.target.value } }))} className="px-2 py-1.5 text-xs border border-[var(--theme-border)] btn-radius" />
              </div>
            );
          })}
        </div>
        <button
          type="button"
          onClick={async () => {
            if (!examTitle) return;
            await apiRequest('/api/admin/exams', {
              method: 'POST',
              body: JSON.stringify({
                title: examTitle,
                titleBn: examTitleBn || examTitle,
                titleAr: examTitleAr,
                examType,
                classId: examClassId,
                examDate,
                endDate: examEndDate,
                status: 'draft',
                routine: data.subjects
                  .filter((subject) => subject.classId === examClassId)
                  .map((subject) => {
                    const row = routineMap[subject.id] || { examDate, startTime: '09:00', endTime: '10:30', room: '', venue: '' };
                    const durationMinutes = (() => {
                      const [sh, sm] = row.startTime.split(':').map(Number);
                      const [eh, em] = row.endTime.split(':').map(Number);
                      return Math.max(0, (eh * 60 + em) - (sh * 60 + sm));
                    })();
                    return {
                      subjectId: subject.id,
                      examDate: row.examDate,
                      startTime: row.startTime,
                      endTime: row.endTime,
                      durationMinutes,
                      room: row.room,
                      venue: row.venue,
                      fullMarks: subject.fullMarks,
                      passMarks: subject.passMarks,
                    };
                  }),
              }),
            });
            setExamTitle(''); setExamTitleBn('');
            onRefresh();
          }}
          className="px-5 py-2 bg-[var(--theme-primary)] text-white text-xs font-semibold cursor-pointer btn-radius hover:bg-[var(--theme-primary-dark)]"
        >
          Create Exam
        </button>
      </div>

      <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] divide-y divide-[var(--theme-border)] card-radius">
        {data.examinations.map((ex) => (
          <div key={ex.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold">{ex.title}</div>
              <div className="text-xs text-[var(--theme-muted)]">{ex.examDate} · {data.classes.find((c) => c.id === ex.classId)?.name}</div>
            </div>
            <div className="flex gap-1">
              {(['draft', 'scheduled', 'ongoing', 'completed', 'result_pending', 'archived'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={async () => {
                    await apiRequest(`/api/admin/exams/${ex.id}/status`, { method: 'PUT', body: JSON.stringify({ status: st }) });
                    onRefresh();
                  }}
                  className={`px-3 py-1 text-xs capitalize border cursor-pointer btn-radius ${
                    ex.status === st ? 'bg-[var(--theme-primary)] text-white border-[var(--theme-primary)]' : 'bg-[var(--theme-canvas)] text-[var(--theme-text)] border-[var(--theme-border)]'
                  }`}
                >
                  {st}
                </button>
              ))}
              {ex.status !== 'published' && (
                <button
                  type="button"
                  onClick={async () => {
                    const confirm = await Swal.fire({
                      icon: 'warning',
                      title: 'Publish examination results?',
                      text: 'Published marks will become visible to eligible students and public result search.',
                      showCancelButton: true,
                      confirmButtonText: 'Publish',
                      confirmButtonColor: '#174C3C',
                    });
                    if (!confirm.isConfirmed) return;
                    await apiRequest(`/api/admin/exams/${ex.id}/publish-results`, { method: 'PUT' });
                    await Swal.fire({ icon: 'success', title: 'Results Published', confirmButtonColor: '#174C3C' });
                    onRefresh();
                  }}
                  className="px-3 py-1 text-xs border border-[var(--theme-primary)] text-[var(--theme-primary)] cursor-pointer btn-radius"
                >
                  Publish Results
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] p-6 space-y-4 card-radius">
        <h3 className="font-semibold text-base">Subject Marks Entry & Auto-Grading</h3>
        <div className="flex flex-wrap gap-3 items-end">
          <select value={selectedExamId} onChange={(e) => setSelectedExamId(e.target.value)} className="px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius">
            {data.examinations.map((ex) => <option key={ex.id} value={ex.id}>{ex.title}</option>)}
          </select>
          <select value={selectedSubjectId} onChange={(e) => setSelectedSubjectId(e.target.value)} className="px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius">
            {data.subjects.map((sb) => <option key={sb.id} value={sb.id}>{sb.code} · {sb.name}</option>)}
          </select>
          <button
            type="button"
            onClick={async () => {
              await apiRequest('/api/admin/marks', {
                method: 'POST',
                body: JSON.stringify({
                  examId: selectedExamId,
                  subjectId: selectedSubjectId,
                  status: 'draft',
                  entries: examStudents.map((s) => ({
                    studentId: s.id,
                    obtainedMarks: Number(marksMap[s.id] ?? 0),
                    absent: Boolean(marksAbsentMap[s.id]),
                    remarks: marksRemarksMap[s.id] || '',
                  })),
                }),
              });
              await Swal.fire({ icon: 'success', title: 'Marks & Grades Saved', confirmButtonColor: '#174C3C' });
              onRefresh();
            }}
            className="px-5 py-2 bg-[var(--theme-primary)] text-white text-xs font-semibold cursor-pointer btn-radius hover:bg-[var(--theme-primary-dark)]"
          >
            Save Marks
          </button>
        </div>
        <div className="divide-y divide-[var(--theme-border)] border-t border-[var(--theme-border)]">
          {examStudents.map((stu) => {
            const existing = data.marks.find((m) => m.examId === selectedExamId && m.subjectId === selectedSubjectId && m.studentId === stu.id);
            return (
              <div key={stu.id} className="py-3 flex items-center justify-between gap-4">
                <div className="text-sm font-medium">{stu.name}</div>
                <div className="flex items-center gap-3">
                  {existing && (
                    <span className="tabular-nums-mono text-xs text-[var(--theme-secondary)]">
                      {existing.obtainedMarks} · {existing.grade} (GPA {existing.gpa.toFixed(1)})
                    </span>
                  )}
                  <input
                    type="number"
                    min={0}
                    max={100}
                    defaultValue={existing?.obtainedMarks ?? ''}
                    disabled={Boolean(marksAbsentMap[stu.id])}
                    onChange={(e) => setMarksMap((p) => ({ ...p, [stu.id]: Number(e.target.value) }))}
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
    </div>
  );
}
