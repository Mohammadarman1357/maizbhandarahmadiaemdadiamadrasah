import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  ChevronDown,
  Clock,
  LayoutGrid,
  Phone,
  Search,
  Table as TableIcon,
} from 'lucide-react';
import { EditorialImage } from '../components/EditorialImage';
import { PageBanner } from '../components/PageBanner';
import { useAppContext } from '../context/AppContext';
import { dictionary, formatLocalizedNumber } from '../i18n/dictionary';
import { getLocalizedText } from '../i18n/localize';
import type { Locale } from '../types';

function AcademicsSubNav({ locale }: { locale: Locale }) {
  const t = dictionary[locale];
  const location = useLocation();
  const items = [
    { label: t.nav.academicsOverview, to: `/${locale}/academics` },
    { label: t.nav.academicsPrograms, to: `/${locale}/academics/programs` },
    { label: t.nav.teachers, to: `/${locale}/academics/teachers` },
    { label: t.nav.marksDistribution, to: `/${locale}/academics/marks-distribution` },
    { label: t.nav.institutionalRules, to: `/${locale}/academics/rules` },
  ];

  return (
    <div className="bg-[var(--theme-surface)] border-b border-[var(--theme-border)]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-2.5 flex items-center gap-2 overflow-x-auto">
        {items.map((item) => {
          const active = location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`px-3 py-1.5 text-xs font-semibold whitespace-nowrap btn-radius border transition-colors ${
                active
                  ? 'bg-[var(--theme-primary)] text-white border-[var(--theme-primary)]'
                  : 'border-transparent text-[var(--theme-muted)] hover:text-[var(--theme-primary)] hover:bg-[var(--theme-sage)]/50'
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function AcademicsOverviewPage({ locale }: { locale: Locale }) {
  const { publicData } = useAppContext();
  const t = dictionary[locale];
  const rulesProfile = publicData?.profilesByKey?.institutional_rules;
  const data = rulesProfile
    ? ((locale === 'bn' ? rulesProfile.dataBn : rulesProfile.dataEn) as Record<string, unknown>)
    : {};
  const rules = Array.isArray(data.rules) ? (data.rules as { heading: string; text: string }[]) : [];

  return (
    <div>
      <PageBanner
        locale={locale}
        kicker={t.nav.academics}
        title={t.nav.academicsOverview}
        subtitle={
          locale === 'bn'
            ? 'মর্নিং শিফ্‌ট (শিশু ও কে.জি) এবং ডে শিফ্‌ট (প্রথম থেকে দশম শ্রেণি — দাখিল)'
            : 'Morning Shift (Shishu & KG) and Day Shift (Class 1 through Class 10 Dakhil)'
        }
        breadcrumbs={[{ label: t.nav.academics }]}
      />
      <AcademicsSubNav locale={locale} />
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {rules.slice(0, 6).map((r, i) => (
            <div key={i} className="interactive-card p-5 border border-[var(--theme-border)] bg-[var(--theme-surface)] card-radius space-y-2">
              <div className="flex items-center gap-2 text-[var(--theme-primary)] font-semibold text-sm">
                <Clock className="w-4 h-4 text-[var(--theme-secondary)]" />
                <span>{r.heading}</span>
              </div>
              <p className="text-xs sm:text-sm text-[var(--theme-muted)] leading-relaxed">{r.text}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Link
            to={`/${locale}/academics/teachers`}
            className="interactive-card p-5 border border-[var(--theme-border)] bg-[var(--theme-canvas)] hover:border-[var(--theme-primary)] card-radius flex items-center justify-between"
          >
            <span className="font-semibold text-sm">{t.nav.teachers}</span>
            <ArrowRight className="w-4 h-4 text-[var(--theme-primary)]" />
          </Link>
          <Link
            to={`/${locale}/academics/marks-distribution`}
            className="interactive-card p-5 border border-[var(--theme-border)] bg-[var(--theme-canvas)] hover:border-[var(--theme-primary)] card-radius flex items-center justify-between"
          >
            <span className="font-semibold text-sm">{t.nav.marksDistribution}</span>
            <ArrowRight className="w-4 h-4 text-[var(--theme-primary)]" />
          </Link>
          <Link
            to={`/${locale}/academics/rules`}
            className="interactive-card p-5 border border-[var(--theme-border)] bg-[var(--theme-canvas)] hover:border-[var(--theme-primary)] card-radius flex items-center justify-between"
          >
            <span className="font-semibold text-sm">{t.nav.institutionalRules}</span>
            <ArrowRight className="w-4 h-4 text-[var(--theme-primary)]" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export function AcademicProgramsPage({ locale }: { locale: Locale }) {
  const { publicData } = useAppContext();
  const t = dictionary[locale];
  const programs = publicData?.programs || [];

  return (
    <div>
      <PageBanner
        locale={locale}
        kicker={t.nav.academics}
        title={t.nav.academicsPrograms}
        subtitle={t.home.programsSubtitle}
        breadcrumbs={[
          { label: t.nav.academics, to: `/${locale}/academics` },
          { label: t.nav.academicsPrograms },
        ]}
      />
      <AcademicsSubNav locale={locale} />
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-8">
        {programs.map((prog) => (
          <article
            key={prog.id}
            className="group interactive-card grid grid-cols-1 lg:grid-cols-12 border border-[var(--theme-border)] bg-[var(--theme-canvas)] card-radius overflow-hidden"
          >
            <div className="lg:col-span-4">
              <EditorialImage
                src={prog.imageUrl}
                alt={getLocalizedText(prog.title, locale, t.nav.academicsPrograms)}
                aspectClass="aspect-[4/3] h-full"
              />
            </div>
            <div className="lg:col-span-8 p-6 sm:p-8 space-y-4">
              <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--theme-primary)] font-semibold uppercase tracking-wider">
                <span className="inline-flex items-center gap-1">
                  <BookOpen className="w-3.5 h-3.5" />
                  {prog.duration[locale]}
                </span>
                <span>·</span>
                <span>{prog.shift[locale]}</span>
              </div>
              <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[var(--theme-primary)]">
                {getLocalizedText(prog.title, locale, t.nav.academicsPrograms)}
              </h2>
              <p className="text-sm text-[var(--theme-muted)] leading-relaxed">
                {getLocalizedText(prog.description, locale, getLocalizedText(prog.title, locale, t.nav.academicsPrograms))}
              </p>
              {prog.curriculum.length > 0 && (
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-[var(--theme-border)] text-xs sm:text-sm">
                  {prog.curriculum.map((c, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-[var(--theme-secondary)] font-bold">•</span>
                      <span>{c[locale]}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function TeachersDirectoryPage({ locale }: { locale: Locale }) {
  const { publicData } = useAppContext();
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const t = dictionary[locale];
  const teachers = publicData?.teachers || [];

  const filtered = teachers.filter((tch) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      tch.name.bn.toLowerCase().includes(q) ||
      tch.name.en.toLowerCase().includes(q) ||
      tch.designation.bn.toLowerCase().includes(q) ||
      tch.designation.en.toLowerCase().includes(q) ||
      tch.qualifications.bn.toLowerCase().includes(q) ||
      tch.qualifications.en.toLowerCase().includes(q)
    );
  });

  return (
    <div>
      <PageBanner
        locale={locale}
        kicker={t.nav.academics}
        title={t.nav.teachers}
        subtitle={
          locale === 'bn'
            ? 'মাইজভাণ্ডার আহ্‌মদিয়া এমদাদীয়া মাদ্রাসার সম্মানিত শিক্ষকমণ্ডলী (০১–১৭)'
            : 'Faculty & Teaching Staff Directory of Maizbhandar Ahmadia Emdadia Madrasah (01–17)'
        }
        breadcrumbs={[
          { label: t.nav.academics, to: `/${locale}/academics` },
          { label: t.nav.teachers },
        ]}
      />
      <AcademicsSubNav locale={locale} />
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm text-[var(--theme-muted)]">
            {locale === 'bn'
              ? `মোট ${formatLocalizedNumber(filtered.length, locale)} জন শিক্ষক-শিক্ষিকা তালিকাভুক্ত`
              : `Showing ${filtered.length} faculty members`}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-[var(--theme-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.common.search}
                className="w-full pl-9 pr-3 py-2 border border-[var(--theme-border)] bg-[var(--theme-canvas)] text-sm btn-radius focus:outline-none focus:border-[var(--theme-primary)]"
              />
            </div>
            <div className="inline-flex border border-[var(--theme-border)] bg-[var(--theme-surface)] p-0.5 btn-radius">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`px-2.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer btn-radius ${
                  viewMode === 'table' ? 'bg-[var(--theme-primary)] text-white' : 'text-[var(--theme-muted)]'
                }`}
              >
                <TableIcon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{locale === 'bn' ? 'তালিকা' : 'Table'}</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`px-2.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer btn-radius ${
                  viewMode === 'cards' ? 'bg-[var(--theme-primary)] text-white' : 'text-[var(--theme-muted)]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{locale === 'bn' ? 'কার্ড' : 'Cards'}</span>
              </button>
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-[var(--theme-muted)] border border-[var(--theme-border)] bg-[var(--theme-surface)] card-radius">
            {t.common.noItems}
          </div>
        ) : viewMode === 'table' ? (
          <div className="overflow-x-auto border border-[var(--theme-border)] bg-[var(--theme-surface)] card-radius">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-[var(--theme-sage)]/55 border-b border-[var(--theme-border)] text-xs uppercase tracking-wider text-[var(--theme-muted)]">
                <tr>
                  <th className="py-3 px-4 w-20">{t.common.serial}</th>
                  <th className="py-3 px-4">{t.common.name}</th>
                  <th className="py-3 px-4">{t.common.designation}</th>
                  <th className="py-3 px-4">{t.common.qualification}</th>
                  <th className="py-3 px-4 w-48">{t.common.mobile}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--theme-border)]">
                {filtered.map((tch) => (
                  <tr key={tch.id} className="hover:bg-[var(--theme-canvas)]/70 transition-colors">
                    <td className="py-3.5 px-4 tabular-nums-mono font-semibold text-[var(--theme-primary)]">
                      {tch.serial[locale]}
                    </td>
                    <td className="py-3.5 px-4 font-medium">
                      <span>{tch.name[locale]}</span>
                      {tch.hasDiscrepancy && (
                        <span
                          title={tch.verificationNote || ''}
                          className="ml-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--theme-highlight)]"
                        >
                          <AlertTriangle className="w-3 h-3" />
                          {locale === 'bn' ? 'যাচাইযোগ্য' : 'Verify'}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">{tch.designation[locale]}</td>
                    <td className="py-3.5 px-4 text-[var(--theme-muted)]">{tch.qualifications[locale]}</td>
                    <td className="py-3.5 px-4 tabular-nums-mono">
                      <a
                        href={`tel:${tch.phone.en.replace(/[^+\d]/g, '')}`}
                        className="inline-flex items-center gap-1.5 hover:text-[var(--theme-primary)]"
                      >
                        <Phone className="w-3.5 h-3.5 text-[var(--theme-primary)]" />
                        <span>{tch.phone[locale]}</span>
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((tch) => (
              <article
                key={tch.id}
                className="interactive-card p-5 border border-[var(--theme-border)] bg-[var(--theme-surface)] card-radius flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="tabular-nums-mono font-bold text-[var(--theme-primary)]">
                      #{tch.serial[locale]}
                    </span>
                    {tch.hasDiscrepancy && (
                      <span
                        title={tch.verificationNote || ''}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--theme-highlight)]"
                      >
                        <AlertTriangle className="w-3 h-3" />
                        {locale === 'bn' ? 'যাচাইযোগ্য' : 'Verify'}
                      </span>
                    )}
                  </div>
                  <h3 className="font-semibold text-base text-[var(--theme-primary)]">{tch.name[locale]}</h3>
                  <p className="text-xs font-medium text-[var(--theme-secondary)]">{tch.designation[locale]}</p>
                  <p className="text-xs text-[var(--theme-muted)]">{tch.qualifications[locale]}</p>
                </div>
                <div className="pt-2.5 border-t border-[var(--theme-border)] text-xs tabular-nums-mono">
                  <a
                    href={`tel:${tch.phone.en.replace(/[^+\d]/g, '')}`}
                    className="inline-flex items-center gap-1.5 font-semibold text-[var(--theme-primary)] hover:text-[var(--theme-secondary)]"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>{tch.phone[locale]}</span>
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function MarksDistributionPage({ locale }: { locale: Locale }) {
  const { publicData } = useAppContext();
  const [termTab, setTermTab] = useState<'all' | 'first' | 'second'>('all');
  const t = dictionary[locale];
  const marksProfile = publicData?.profilesByKey?.marks_distribution;
  const examProfile = publicData?.profilesByKey?.exam_rules;

  const mData = marksProfile
    ? ((locale === 'bn' ? marksProfile.dataBn : marksProfile.dataEn) as Record<string, unknown>)
    : {};
  const eData = examProfile
    ? ((locale === 'bn' ? examProfile.dataBn : examProfile.dataEn) as Record<string, unknown>)
    : {};

  const firstRows = (mData.firstTermRows as { label: string; formula: string }[]) || [];
  const secondRows = (mData.secondTermRows as { label: string; formula: string }[]) || [];
  const qualityItems = (eData.qualityMethodItems as string[]) || [];
  const bottomQuote = String(mData.bottomQuote || '');

  return (
    <div>
      <PageBanner
        locale={locale}
        kicker={t.nav.academics}
        title={getLocalizedText(marksProfile?.title, locale, t.nav.marksDistribution)}
        subtitle={getLocalizedText(marksProfile?.subtitle, locale)}
        breadcrumbs={[
          { label: t.nav.academics, to: `/${locale}/academics` },
          { label: t.nav.marksDistribution },
        ]}
      />
      <AcademicsSubNav locale={locale} />
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-10">
        {marksProfile?.verificationStatus === 'pending_verification' && (
          <div className="p-3.5 border border-amber-300 bg-amber-50 text-amber-950 text-xs sm:text-sm flex items-start gap-2.5 card-radius">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
            <span>{t.home.verificationBanner}</span>
          </div>
        )}

        {/* Interactive Man Jachai Visual Split (25 + 75 = 100) */}
        <section className="p-5 sm:p-6 border border-[var(--theme-border)] bg-[var(--theme-surface)] card-radius space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-[var(--theme-primary)]">
              {locale === 'bn' ? 'মান যাচাই ও মূল্যায়ন অনুপাত (১০০ নম্বর)' : 'Evaluation Ratio (100-Mark Standard)'}
            </h2>
            <span className="tabular-nums-mono text-xs font-semibold text-[var(--theme-secondary)]">
              {locale === 'bn' ? '২৫% + ৭৫% = ১০০%' : '25% + 75% = 100%'}
            </span>
          </div>
          <div className="w-full h-4 flex rounded overflow-hidden border border-[var(--theme-border)]">
            <div
              className="bg-[var(--theme-accent)] h-full flex items-center justify-center text-[10px] font-bold text-[#174C3C]"
              style={{ width: '25%' }}
            >
              25
            </div>
            <div
              className="bg-[var(--theme-primary)] h-full flex items-center justify-center text-[10px] font-bold text-white"
              style={{ width: '75%' }}
            >
              75
            </div>
          </div>
          <div className="flex flex-wrap gap-6 text-xs text-[var(--theme-muted)]">
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-3 bg-[var(--theme-accent)] inline-block" />
              {locale === 'bn' ? '২৫ নম্বর — মান যাচাই (উপস্থিতি, পোষাক, পরিচ্ছন্নতা, বাড়ির কাজ ও মৌখিক)' : '25 Marks — Man Jachai (Attendance, Conduct, Hygiene, Homework, Oral)'}
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-3 bg-[var(--theme-primary)] inline-block" />
              {locale === 'bn' ? '৭৫ নম্বর — শ্রেণি অভীক্ষা / লিখিত পরীক্ষা' : '75 Marks — Written / Subject Examination'}
            </span>
          </div>
        </section>

        {/* Term Filter Switcher */}
        <div className="flex flex-wrap gap-2">
          {(['all', 'first', 'second'] as const).map((tabKey) => (
            <button
              key={tabKey}
              type="button"
              onClick={() => setTermTab(tabKey)}
              className={`px-4 py-2 text-xs font-semibold border btn-radius transition-colors cursor-pointer ${
                termTab === tabKey
                  ? 'bg-[var(--theme-primary)] text-white border-[var(--theme-primary)]'
                  : 'border-[var(--theme-border)] bg-[var(--theme-surface)] hover:border-[var(--theme-primary)]'
              }`}
            >
              {tabKey === 'all'
                ? locale === 'bn'
                  ? 'সকল পরীক্ষা'
                  : 'All Terms'
                : tabKey === 'first'
                ? String(mData.firstTermTitle || (locale === 'bn' ? 'প্রথম সাময়িক' : 'First Term'))
                : String(mData.secondTermTitle || (locale === 'bn' ? 'দ্বিতীয় সাময়িক / বার্ষিক' : 'Second Term / Annual'))}
            </button>
          ))}
        </div>

        {(termTab === 'all' || termTab === 'first') && (
          <section className="space-y-3">
            <h2 className="font-editorial text-2xl font-semibold text-[var(--theme-primary)]">{String(mData.firstTermTitle || '')}</h2>
            <div className="border border-[var(--theme-border)] bg-[var(--theme-canvas)] divide-y divide-[var(--theme-border)] card-radius">
              {firstRows.map((row, idx) => (
                <div key={idx} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span className="font-semibold text-base">{row.label}</span>
                  <span className="tabular-nums-mono text-sm font-semibold text-[var(--theme-primary)]">
                    {row.formula}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {(termTab === 'all' || termTab === 'second') && (
          <section className="space-y-3">
            <h2 className="font-editorial text-2xl font-semibold text-[var(--theme-primary)]">{String(mData.secondTermTitle || '')}</h2>
            <div className="border border-[var(--theme-border)] bg-[var(--theme-canvas)] divide-y divide-[var(--theme-border)] card-radius">
              {secondRows.map((row, idx) => (
                <div key={idx} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span className="font-semibold text-base">{row.label}</span>
                  <span className="tabular-nums-mono text-sm font-semibold text-[var(--theme-primary)]">
                    {row.formula}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Exam & Man Jachai Method */}
        <section className="p-6 border border-[var(--theme-border)] bg-[var(--theme-surface)] card-radius space-y-4">
          <h2 className="font-editorial text-2xl font-semibold text-[var(--theme-primary)]">{String(eData.examRulesTitle || '')}</h2>
          <p className="text-sm sm:text-base leading-relaxed">{String(eData.examRulesText || '')}</p>
          <h3 className="font-semibold text-base pt-2">{String(eData.qualityMethodTitle || '')}</h3>
          <ul className="space-y-1.5 text-sm sm:text-base">
            {qualityItems.map((q, idx) => (
              <li key={idx}>{q}</li>
            ))}
          </ul>
        </section>

        {bottomQuote && (
          <blockquote className="p-5 border border-[var(--theme-border)] bg-[var(--theme-surface)] text-center text-sm sm:text-base font-medium italic card-radius">
            {bottomQuote}
          </blockquote>
        )}
      </div>
    </div>
  );
}

export function InstitutionalRulesPage({ locale }: { locale: Locale }) {
  const { publicData } = useAppContext();
  const [search, setSearch] = useState('');
  const [closedIndices, setClosedIndices] = useState<number[]>([]);
  const t = dictionary[locale];
  const profile = publicData?.profilesByKey?.institutional_rules;
  const data = profile
    ? ((locale === 'bn' ? profile.dataBn : profile.dataEn) as Record<string, unknown>)
    : {};
  const rules = Array.isArray(data.rules) ? (data.rules as { heading: string; text: string }[]) : [];
  const bottomQuote = String(data.bottomQuote || '');

  const filteredRules = rules
    .map((r, originalIdx) => ({ ...r, originalIdx }))
    .filter((r) => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return r.heading.toLowerCase().includes(q) || r.text.toLowerCase().includes(q);
    });

  const toggleRule = (idx: number) => {
    setClosedIndices((prev) => (prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]));
  };

  return (
    <div>
      <PageBanner
        locale={locale}
        kicker={t.nav.academics}
        title={getLocalizedText(profile?.title, locale, t.nav.institutionalRules)}
        subtitle={getLocalizedText(profile?.subtitle, locale)}
        breadcrumbs={[
          { label: t.nav.academics, to: `/${locale}/academics` },
          { label: t.nav.institutionalRules },
        ]}
      />
      <AcademicsSubNav locale={locale} />
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-[var(--theme-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.common.search}
              className="w-full pl-9 pr-3 py-2 border border-[var(--theme-border)] bg-[var(--theme-surface)] text-sm btn-radius"
            />
          </div>
          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setClosedIndices([])}
              className="px-3 py-1.5 border border-[var(--theme-border)] bg-[var(--theme-surface)] font-semibold btn-radius cursor-pointer hover:border-[var(--theme-primary)]"
            >
              {locale === 'bn' ? 'সব খুলুন' : 'Expand All'}
            </button>
            <button
              type="button"
              onClick={() => setClosedIndices(rules.map((_, i) => i))}
              className="px-3 py-1.5 border border-[var(--theme-border)] bg-[var(--theme-surface)] font-semibold btn-radius cursor-pointer hover:border-[var(--theme-primary)]"
            >
              {locale === 'bn' ? 'সব সংকুচিত করুন' : 'Collapse All'}
            </button>
          </div>
        </div>

        <div className="border border-[var(--theme-border)] bg-[var(--theme-canvas)] divide-y divide-[var(--theme-border)] card-radius overflow-hidden">
          {filteredRules.map((r) => {
            const isOpen = !closedIndices.includes(r.originalIdx);
            return (
              <article key={r.originalIdx} className="bg-[var(--theme-canvas)]">
                <button
                  type="button"
                  onClick={() => toggleRule(r.originalIdx)}
                  aria-expanded={isOpen}
                  className="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-[var(--theme-surface)]/80 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <span className="tabular-nums-mono text-xs font-bold text-[var(--theme-secondary)]">
                      {formatLocalizedNumber(String(r.originalIdx + 1).padStart(2, '0'), locale)}
                    </span>
                    <h2 className="font-semibold text-base sm:text-lg text-[var(--theme-primary)]">{r.heading}</h2>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 text-[var(--theme-secondary)] transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <p className="px-5 sm:px-6 pb-5 pl-12 text-sm sm:text-base leading-relaxed text-[var(--theme-text)]">
                        {r.text}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </article>
            );
          })}
        </div>

        {bottomQuote && (
          <blockquote className="p-5 border border-[var(--theme-border)] bg-[var(--theme-surface)] text-center text-sm sm:text-base font-medium italic card-radius">
            {bottomQuote}
          </blockquote>
        )}
      </div>
    </div>
  );
}
