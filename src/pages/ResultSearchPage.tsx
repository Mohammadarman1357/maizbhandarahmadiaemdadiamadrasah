import { useEffect, useState } from 'react';
import { Printer, Search } from 'lucide-react';
import { PageBanner } from '../components/PageBanner';
import { apiRequest } from '../lib/api';
import type { Locale } from '../types';

interface ResultOption {
  id: string;
  title: string;
  titleBn: string;
  titleAr?: string;
  examType?: string;
  sessionId: string;
  classId: string;
}

interface ResultSheet {
  studentName: string;
  studentNameBn: string;
  rollNumber: string;
  registrationNumber?: string;
  studentCode: string;
  className: string;
  classNameBn: string;
  sessionName: string;
  examTitle: string;
  examTitleBn: string;
  examType: string;
  publicationAt: string;
  subjects: { code: string; name: string; nameBn: string; obtainedMarks: number | null; fullMarks: number; grade: string; gpa: number | null }[];
  totalFullMarks: number;
  totalObtained: number;
  percentage: number;
  gpa: number;
  overallResult: string;
}

export function ResultSearchPage({ locale }: { locale: Locale }) {
  const copy = locale === 'bn'
    ? { title: 'অনলাইন ফলাফল', subtitle: 'পরীক্ষার নাম ও রোল নম্বর দিয়ে প্রকাশিত ফলাফল দেখুন', exam: 'পরীক্ষা', roll: 'রোল নম্বর', registration: 'রেজিস্ট্রেশন নম্বর (ঐচ্ছিক)', search: 'ফলাফল অনুসন্ধান', print: 'প্রিন্ট করুন', notFound: 'কোনো প্রকাশিত ফলাফল পাওয়া যায়নি।' }
    : locale === 'ar'
    ? { title: 'النتائج الإلكترونية', subtitle: 'ابحث عن النتيجة المنشورة باستخدام الامتحان ورقم الجلوس', exam: 'الامتحان', roll: 'رقم الجلوس', registration: 'رقم التسجيل (اختياري)', search: 'بحث', print: 'طباعة', notFound: 'لم يتم العثور على نتيجة منشورة مطابقة.' }
    : { title: 'Online Result', subtitle: 'Search for an officially published examination result', exam: 'Examination', roll: 'Roll Number', registration: 'Registration Number (optional)', search: 'Search Result', print: 'Print Result', notFound: 'No matching published result was found.' };
  const [options, setOptions] = useState<ResultOption[]>([]);
  const [examId, setExamId] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [result, setResult] = useState<ResultSheet | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    void apiRequest<{ examinations: ResultOption[] }>('/api/public/results/options')
      .then((data) => setOptions(data.examinations))
      .catch(() => setOptions([]));
  }, []);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const data = await apiRequest<{ result: ResultSheet }>('/api/public/results/search', {
        method: 'POST',
        body: JSON.stringify({ examId, rollNumber, registrationNumber: registrationNumber || undefined }),
      });
      setResult(data.result);
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.notFound);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div dir={locale === 'ar' ? 'rtl' : 'ltr'}>
      <PageBanner locale={locale} kicker={locale === 'bn' ? 'একাডেমিক ফলাফল' : locale === 'ar' ? 'نتائج أكاديمية' : 'Academic Results'} title={copy.title} subtitle={copy.subtitle} breadcrumbs={[{ label: copy.title }]} />
      <div className="max-w-[900px] mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <form onSubmit={submit} className="bg-[var(--theme-surface)] border border-[var(--theme-border)] p-5 sm:p-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_180px_180px_auto] items-end card-radius">
          <label className="text-xs font-semibold text-[var(--theme-muted)]">
            {copy.exam}
            <select value={examId} onChange={(event) => setExamId(event.target.value)} required className="mt-2 w-full px-3 py-2.5 border border-[var(--theme-border)] bg-[var(--theme-canvas)] text-sm text-[var(--theme-text)] btn-radius">
              <option value="">-</option>
              {options.map((exam) => (
                <option key={exam.id} value={exam.id}>{locale === 'bn' ? exam.titleBn : locale === 'ar' ? exam.titleAr || exam.title : exam.title}</option>
              ))}
            </select>
          </label>
          <label className="text-xs font-semibold text-[var(--theme-muted)]">
            {copy.roll}
            <input value={rollNumber} onChange={(event) => setRollNumber(event.target.value)} required className="mt-2 w-full px-3 py-2.5 border border-[var(--theme-border)] bg-[var(--theme-canvas)] text-sm text-[var(--theme-text)] btn-radius" />
          </label>
          <label className="text-xs font-semibold text-[var(--theme-muted)]">
            {copy.registration}
            <input value={registrationNumber} onChange={(event) => setRegistrationNumber(event.target.value)} className="mt-2 w-full px-3 py-2.5 border border-[var(--theme-border)] bg-[var(--theme-canvas)] text-sm text-[var(--theme-text)] btn-radius" />
          </label>
          <button disabled={loading} className="h-[42px] px-5 inline-flex items-center justify-center gap-2 bg-[var(--theme-primary)] text-white text-sm font-semibold btn-radius cursor-pointer disabled:opacity-60">
            <Search className="w-4 h-4" /> {loading ? '...' : copy.search}
          </button>
        </form>

        {error && <div className="mt-5 p-4 border border-red-200 bg-red-50 text-red-700 text-sm card-radius">{error}</div>}

        {result && (
          <div className="mt-8 bg-white text-slate-900 border border-slate-300 p-5 sm:p-8 print:border-0" id="result-sheet">
            <div className="text-center border-b border-slate-300 pb-5">
              <h2 className="font-semibold text-xl">Maizbhandar Ahmadia Emdadia Madrasah</h2>
              <p className="text-sm mt-1">{locale === 'bn' ? result.examTitleBn : result.examTitle}</p>
            </div>
            <div className="grid sm:grid-cols-2 gap-2 py-5 text-sm">
              <p><strong>Name:</strong> {locale === 'bn' ? result.studentNameBn : result.studentName}</p>
              <p><strong>Roll:</strong> {result.rollNumber}</p>
              {result.registrationNumber && <p><strong>Registration:</strong> {result.registrationNumber}</p>}
              <p><strong>Student ID:</strong> {result.studentCode}</p>
              <p><strong>Class:</strong> {locale === 'bn' ? result.classNameBn : result.className}</p>
              <p><strong>Session:</strong> {result.sessionName}</p>
              <p><strong>Type:</strong> {result.examType}</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-y border-slate-300">
                    <th className="py-2 text-left">Subject</th>
                    <th className="py-2 text-left">Marks</th>
                    <th className="py-2 text-left">Grade</th>
                    <th className="py-2 text-left">GPA</th>
                  </tr>
                </thead>
                <tbody>{result.subjects.map((subject) => (
                  <tr key={subject.code} className="border-b border-slate-200">
                    <td className="py-2.5">{locale === 'bn' ? subject.nameBn : subject.name}</td>
                    <td className="py-2.5">{subject.obtainedMarks ?? 'Absent'} / {subject.fullMarks}</td>
                    <td className="py-2.5">{subject.grade}</td>
                    <td className="py-2.5">{subject.gpa?.toFixed(2) ?? '-'}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
            <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
              <p><strong>Total:</strong> {result.totalObtained}/{result.totalFullMarks}</p>
              <p><strong>Percentage:</strong> {result.percentage}%</p>
              <p><strong>GPA:</strong> {result.gpa}</p>
              <p><strong>Result:</strong> {result.overallResult}</p>
            </div>
            <button type="button" onClick={() => window.print()} className="mt-6 inline-flex items-center gap-2 px-4 py-2 border border-slate-400 text-sm font-semibold btn-radius print:hidden">
              <Printer className="w-4 h-4" /> {copy.print}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
