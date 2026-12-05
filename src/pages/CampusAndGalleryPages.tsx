import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileText,
  Search,
  X,
} from 'lucide-react';
import { EditorialImage } from '../components/EditorialImage';
import { PageBanner } from '../components/PageBanner';
import { useAppContext } from '../context/AppContext';
import { dictionary, formatLocalizedDate, formatLocalizedNumber } from '../i18n/dictionary';
import { getLocalizedText } from '../i18n/localize';
import type { DocumentRecord, Locale } from '../types';

function CampusSubNav({ locale }: { locale: Locale }) {
  const t = dictionary[locale];
  const location = useLocation();
  const items = [
    { label: t.nav.campusLife, to: `/${locale}/campus-life` },
    { label: t.nav.guardianGuidelines, to: `/${locale}/campus-life/guardian-guidelines` },
    { label: t.nav.studentInstructions, to: `/${locale}/campus-life/student-instructions` },
    { label: t.nav.classroomDiscipline, to: `/${locale}/campus-life/classroom-discipline` },
    { label: t.nav.parentGuidance, to: `/${locale}/campus-life/parent-guidance` },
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

export function CampusLifePage({ locale }: { locale: Locale }) {
  const { publicData } = useAppContext();
  const t = dictionary[locale];
  const cards = [
    {
      num: locale === 'bn' ? '০১' : '01',
      title: t.nav.guardianGuidelines,
      desc:
        locale === 'bn'
          ? 'অভিভাবক সমাবেশ (বছরে ৩ বার), বৃহস্পতিবার সাক্ষাৎ (১১টা–১২টা), ছুটি, টিফিন ও অতিরিক্ত ক্লাস।'
          : 'Guardian Assembly (3 times/year), Thursday meetings (11:00–12:00), student leave, tiffin & extra classes.',
      to: `/${locale}/campus-life/guardian-guidelines`,
    },
    {
      num: locale === 'bn' ? '০২' : '02',
      title: t.nav.studentInstructions,
      desc:
        locale === 'bn'
          ? 'ইউনিফর্ম, পরিষ্কার-পরিচ্ছন্নতা, সম্পদ সংরক্ষণ ও পরীক্ষার আদব সংক্রান্ত ১২টি নির্দেশনা।'
          : 'Twelve conduct obligations covering uniform, cleanliness, property care, and exam integrity.',
      to: `/${locale}/campus-life/student-instructions`,
    },
    {
      num: locale === 'bn' ? '০৩' : '03',
      title: t.nav.classroomDiscipline,
      desc:
        locale === 'bn'
          ? 'শ্রেণিকক্ষে প্রবেশ, সালাম, বেঞ্চ-বই বিন্যাস ও পাঠদান পরিবেশ বিষয়ক ১২টি শৃঙ্খলা বিধান।'
          : 'Twelve classroom discipline standards for punctuality, respect, cleanliness, and focus.',
      to: `/${locale}/campus-life/classroom-discipline`,
    },
    {
      num: locale === 'bn' ? '০৪' : '04',
      title: t.nav.parentGuidance,
      desc:
        locale === 'bn'
          ? 'প্রকৃত শিক্ষার দর্শন এবং পিতা-মাতার করণীয় ১১টি সুনির্দিষ্ট পারিবারিক পদক্ষেপ।'
          : 'Philosophy of true education and eleven essential daily family guidance steps.',
      to: `/${locale}/campus-life/parent-guidance`,
    },
  ];

  return (
    <div>
      <PageBanner
        locale={locale}
        kicker={getLocalizedText(publicData?.settings?.location, locale, t.nav.campusLife)}
        title={t.nav.campusLife}
        subtitle={
          locale === 'bn'
            ? 'আধ্যাত্মিক চর্চা, আদব-শৃঙ্খলা এবং শিক্ষার্থী ও অভিভাবক নির্দেশিকা'
            : 'Spiritual rhythm, ethical discipline, and institutional guidance for students and parents'
        }
        breadcrumbs={[{ label: t.nav.campusLife }]}
      />
      <CampusSubNav locale={locale} />
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 lg:py-16 grid grid-cols-1 md:grid-cols-2 gap-6">
        {cards.map((c) => (
          <Link
            key={c.to}
            to={c.to}
            className="group interactive-card p-6 border border-[var(--theme-border)] border-t-2 border-t-[var(--theme-accent)] bg-[var(--theme-surface)] hover:border-[var(--theme-primary)] card-radius flex flex-col justify-between gap-4"
          >
            <div className="space-y-2">
              <span className="tabular-nums-mono text-xs font-bold text-[var(--theme-secondary)]">{c.num}</span>
              <h2 className="font-editorial text-2xl font-semibold text-[var(--theme-primary)] group-hover:text-[var(--theme-secondary)] transition-colors">
                {c.title}
              </h2>
              <p className="text-sm text-[var(--theme-muted)] leading-relaxed">{c.desc}</p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--theme-primary)]">
              <span>{t.common.readMore}</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function GuardianGuidelinesPage({ locale }: { locale: Locale }) {
  const { publicData } = useAppContext();
  const [search, setSearch] = useState('');
  const [closedIndices, setClosedIndices] = useState<number[]>([]);
  const t = dictionary[locale];
  const profile = publicData?.profilesByKey?.guardian_guidelines;
  const data = profile ? ((locale === 'bn' ? profile.dataBn : profile.dataEn) as Record<string, unknown>) : {};
  const items = Array.isArray(data.items) ? (data.items as { heading: string; text: string }[]) : [];
  const bottomQuote = String(data.bottomQuote || '');

  const filtered = items
    .map((item, idx) => ({ ...item, idx }))
    .filter((item) => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return item.heading.toLowerCase().includes(q) || item.text.toLowerCase().includes(q);
    });

  return (
    <div>
      <PageBanner
        locale={locale}
        kicker={t.nav.campusLife}
        title={getLocalizedText(profile?.title, locale, t.nav.guardianGuidelines)}
        subtitle={getLocalizedText(profile?.subtitle, locale)}
        breadcrumbs={[
          { label: t.nav.campusLife, to: `/${locale}/campus-life` },
          { label: t.nav.guardianGuidelines },
        ]}
      />
      <CampusSubNav locale={locale} />
      <div className="max-w-[1040px] mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-6">
        {profile?.verificationStatus === 'pending_verification' && (
          <div className="p-3.5 border border-amber-300 bg-amber-50 text-amber-950 text-xs sm:text-sm flex items-start gap-2.5 card-radius">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
            <span>{t.home.verificationBanner}</span>
          </div>
        )}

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
              className="px-3 py-1.5 border border-[var(--theme-border)] bg-[var(--theme-surface)] font-semibold btn-radius cursor-pointer"
            >
              {locale === 'bn' ? 'সব খুলুন' : 'Expand All'}
            </button>
            <button
              type="button"
              onClick={() => setClosedIndices(items.map((_, i) => i))}
              className="px-3 py-1.5 border border-[var(--theme-border)] bg-[var(--theme-surface)] font-semibold btn-radius cursor-pointer"
            >
              {locale === 'bn' ? 'সব সংকুচিত করুন' : 'Collapse All'}
            </button>
          </div>
        </div>

        <div className="border border-[var(--theme-border)] bg-[var(--theme-canvas)] divide-y divide-[var(--theme-border)] card-radius overflow-hidden">
          {filtered.map((item) => {
            const isOpen = !closedIndices.includes(item.idx);
            return (
              <article key={item.idx}>
                <button
                  type="button"
                  onClick={() =>
                    setClosedIndices((prev) =>
                      prev.includes(item.idx) ? prev.filter((x) => x !== item.idx) : [...prev, item.idx]
                    )
                  }
                  aria-expanded={isOpen}
                  className="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-[var(--theme-surface)]/75 transition-colors cursor-pointer"
                >
                  <h2 className="font-semibold text-base sm:text-lg text-[var(--theme-primary)]">{item.heading}</h2>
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
                      transition={{ duration: 0.18 }}
                      className="overflow-hidden"
                    >
                      <p className="px-5 sm:px-6 pb-5 text-sm sm:text-base leading-relaxed">{item.text}</p>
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

function NumberedRulesView({
  locale,
  profileKey,
  fallbackTitle,
}: {
  locale: Locale;
  profileKey: 'student_instructions' | 'classroom_discipline';
  fallbackTitle: string;
}) {
  const { publicData } = useAppContext();
  const [search, setSearch] = useState('');
  const t = dictionary[locale];
  const profile = publicData?.profilesByKey?.[profileKey];
  const data = profile ? ((locale === 'bn' ? profile.dataBn : profile.dataEn) as Record<string, unknown>) : {};
  const rules = Array.isArray(data.rules) ? (data.rules as string[]) : [];
  const bottomQuote = String(data.bottomQuote || '');

  const filtered = rules
    .map((rule, idx) => ({ rule, idx }))
    .filter((r) => (!search.trim() ? true : r.rule.toLowerCase().includes(search.toLowerCase())));

  return (
    <div>
      <PageBanner
        locale={locale}
        kicker={t.nav.campusLife}
        title={getLocalizedText(profile?.title, locale, fallbackTitle)}
        subtitle={getLocalizedText(profile?.subtitle, locale)}
        breadcrumbs={[
          { label: t.nav.campusLife, to: `/${locale}/campus-life` },
          { label: getLocalizedText(profile?.title, locale, fallbackTitle) },
        ]}
      />
      <CampusSubNav locale={locale} />
      <div className="max-w-[1040px] mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs sm:text-sm text-[var(--theme-muted)]">
            {locale === 'bn'
              ? `মোট ${formatLocalizedNumber(filtered.length, locale)}টি নির্দেশনা`
              : `Showing ${filtered.length} guidelines`}
          </p>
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
        </div>

        <div className="border border-[var(--theme-border)] bg-[var(--theme-canvas)] divide-y divide-[var(--theme-border)] card-radius">
          {filtered.map((item) => (
            <div key={item.idx} className="p-4 sm:p-5 flex items-start gap-4 hover:bg-[var(--theme-surface)]/75 transition-colors">
              <span className="tabular-nums-mono w-8 h-8 shrink-0 bg-[var(--theme-primary)] text-white text-xs font-bold flex items-center justify-center btn-radius">
                {formatLocalizedNumber(String(item.idx + 1).padStart(2, '0'), locale)}
              </span>
              <p className="text-sm sm:text-base leading-relaxed pt-0.5">{item.rule}</p>
            </div>
          ))}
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

export function StudentInstructionsPage({ locale }: { locale: Locale }) {
  return (
    <NumberedRulesView
      locale={locale}
      profileKey="student_instructions"
      fallbackTitle={dictionary[locale].nav.studentInstructions}
    />
  );
}

export function ClassroomDisciplinePage({ locale }: { locale: Locale }) {
  return (
    <NumberedRulesView
      locale={locale}
      profileKey="classroom_discipline"
      fallbackTitle={dictionary[locale].nav.classroomDiscipline}
    />
  );
}

export function ParentGuidancePage({ locale }: { locale: Locale }) {
  const { publicData } = useAppContext();
  const [search, setSearch] = useState('');
  const t = dictionary[locale];
  const profile = publicData?.profilesByKey?.parent_guidance;
  const data = profile ? ((locale === 'bn' ? profile.dataBn : profile.dataEn) as Record<string, unknown>) : {};
  const intro = String(data.intro || '');
  const steps = Array.isArray(data.steps) ? (data.steps as string[]) : [];
  const bottomQuote = String(data.bottomQuote || '');

  const filtered = steps
    .map((step, idx) => ({ step, idx }))
    .filter((s) => (!search.trim() ? true : s.step.toLowerCase().includes(search.toLowerCase())));

  return (
    <div>
      <PageBanner
        locale={locale}
        kicker={t.nav.campusLife}
        title={getLocalizedText(profile?.title, locale, t.nav.parentGuidance)}
        subtitle={getLocalizedText(profile?.subtitle, locale)}
        breadcrumbs={[
          { label: t.nav.campusLife, to: `/${locale}/campus-life` },
          { label: t.nav.parentGuidance },
        ]}
      />
      <CampusSubNav locale={locale} />
      <div className="max-w-[1040px] mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-6">
        {intro && (
          <div className="p-6 border border-[var(--theme-accent)]/45 bg-[var(--theme-surface)] text-sm sm:text-base leading-relaxed card-radius">
            {intro}
          </div>
        )}
        <div className="flex justify-end">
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
        </div>
        <div className="border border-[var(--theme-border)] bg-[var(--theme-canvas)] divide-y divide-[var(--theme-border)] card-radius">
          {filtered.map((item) => (
            <div key={item.idx} className="p-4 sm:p-5 flex items-start gap-4 hover:bg-[var(--theme-surface)]/75 transition-colors">
              <span className="tabular-nums-mono w-8 h-8 shrink-0 bg-[var(--theme-primary)] text-white text-xs font-bold flex items-center justify-center btn-radius">
                {formatLocalizedNumber(String(item.idx + 1).padStart(2, '0'), locale)}
              </span>
              <p className="text-sm sm:text-base leading-relaxed pt-0.5">{item.step}</p>
            </div>
          ))}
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

export function GalleryPage({ locale }: { locale: Locale }) {
  const { publicData } = useAppContext();
  const [category, setCategory] = useState<'all' | 'campus' | 'academics' | 'prayer' | 'events'>('all');
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const t = dictionary[locale];

  const items = (publicData?.gallery || []).filter((g) => category === 'all' || g.category === category);
  const selected = selectedIdx !== null ? items[selectedIdx] || null : null;
  const selectedTitle = selected ? getLocalizedText(selected.title, locale, t.nav.gallery) : '';
  const selectedCaption = selected ? getLocalizedText(selected.caption, locale, selectedTitle) : '';

  useEffect(() => {
    if (selectedIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedIdx(null);
      if (e.key === 'ArrowRight') setSelectedIdx((cur) => (cur !== null ? (cur + 1) % items.length : null));
      if (e.key === 'ArrowLeft') setSelectedIdx((cur) => (cur !== null ? (cur - 1 + items.length) % items.length : null));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedIdx, items.length]);

  return (
    <div>
      <PageBanner
        locale={locale}
        kicker={publicData?.settings?.institutionName[locale] || ''}
        title={t.nav.gallery}
        subtitle={
          locale === 'bn'
            ? 'মাদ্রাসার শ্রেণিকক্ষ, গ্রন্থাগার, নামাজঘর ও ক্যাম্পাস প্রাঙ্গণের চিত্রশালা'
            : 'Photographs of madrasah classrooms, study spaces, prayer hall, and campus life'
        }
        breadcrumbs={[{ label: t.nav.gallery }]}
      />
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-8">
        <div className="flex flex-wrap gap-2">
          {(['all', 'campus', 'academics', 'prayer', 'events'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setCategory(cat);
                setSelectedIdx(null);
              }}
              className={`px-4 py-2 text-xs font-semibold border btn-radius transition-colors cursor-pointer ${
                category === cat
                  ? 'bg-[var(--theme-primary)] text-white border-[var(--theme-primary)]'
                  : 'border-[var(--theme-border)] bg-[var(--theme-surface)] hover:border-[var(--theme-primary)]'
              }`}
            >
              {t.galleryCategories[cat]}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((photo, idx) => {
            const title = getLocalizedText(photo.title, locale, t.nav.gallery);
            const caption = getLocalizedText(photo.caption, locale, title);
            return (
              <button
                key={photo.id}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                className="group interactive-card text-left border border-[var(--theme-border)] bg-[var(--theme-canvas)] overflow-hidden card-radius hover:border-[var(--theme-primary)] cursor-pointer"
              >
                <EditorialImage src={photo.imageUrl} alt={title} aspectClass="aspect-[4/3]" />
                <div className="p-4 space-y-1">
                  <p className="font-semibold text-sm text-[var(--theme-primary)] group-hover:text-[var(--theme-secondary)] transition-colors">
                    {title}
                  </p>
                  <p className="text-xs text-[var(--theme-muted)]">{caption}</p>
                  <p className="text-[11px] text-[var(--theme-muted)] tabular-nums-mono pt-1">
                    {formatLocalizedDate(photo.capturedAt, locale)}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <AnimatePresence>
        {selected && selectedIdx !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
            onClick={() => setSelectedIdx(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.18 }}
              className="bg-[var(--theme-canvas)] text-[var(--theme-text)] max-w-3xl w-full card-radius overflow-hidden border border-[var(--theme-border)] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-4 border-b border-[var(--theme-border)] flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <span className="tabular-nums-mono text-[11px] text-[var(--theme-secondary)] font-semibold">
                    {formatLocalizedNumber(selectedIdx + 1, locale)} / {formatLocalizedNumber(items.length, locale)}
                  </span>
                  <h3 className="font-semibold text-sm sm:text-base truncate">{selectedTitle}</h3>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {items.length > 1 && (
                    <>
                      <button
                        type="button"
                        aria-label="Previous photo"
                        onClick={() => setSelectedIdx((selectedIdx - 1 + items.length) % items.length)}
                        className="p-2 border border-[var(--theme-border)] hover:border-[var(--theme-primary)] btn-radius cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Next photo"
                        onClick={() => setSelectedIdx((selectedIdx + 1) % items.length)}
                        className="p-2 border border-[var(--theme-border)] hover:border-[var(--theme-primary)] btn-radius cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    aria-label={t.nav.close}
                    onClick={() => setSelectedIdx(null)}
                    className="p-2 border border-[var(--theme-border)] hover:border-[var(--theme-primary)] btn-radius cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              {selected.imageUrl ? (
                <img src={selected.imageUrl} alt={selectedTitle} className="w-full max-h-[65vh] object-contain bg-black" />
              ) : (
                <EditorialImage
                  src=""
                  alt={selectedTitle}
                  aspectClass="aspect-[16/10]"
                  placeholderHint={selectedTitle}
                  hoverZoom={false}
                />
              )}
              <div className="p-4 text-xs sm:text-sm text-[var(--theme-muted)] flex flex-wrap items-center justify-between gap-2">
                <span>{selectedCaption}</span>
                <span className="tabular-nums-mono text-[11px]">{formatLocalizedDate(selected.capturedAt, locale)}</span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function DownloadsPage({ locale }: { locale: Locale }) {
  const { publicData } = useAppContext();
  const [cat, setCat] = useState<'all' | 'admission' | 'academic' | 'exam' | 'policy' | 'notice'>('all');
  const [search, setSearch] = useState('');
  const [previewDoc, setPreviewDoc] = useState<DocumentRecord | null>(null);
  const [previewText, setPreviewText] = useState('');
  const [loadingPreview, setLoadingPreview] = useState(false);
  const t = dictionary[locale];

  const docs = (publicData?.documents || []).filter((d) => {
    if (cat !== 'all' && d.category !== cat) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      d.title.bn.toLowerCase().includes(q) ||
      d.title.en.toLowerCase().includes(q) ||
      d.description.bn.toLowerCase().includes(q) ||
      d.description.en.toLowerCase().includes(q)
    );
  });

  const openPreview = async (doc: DocumentRecord) => {
    setPreviewDoc(doc);
    setLoadingPreview(true);
    setPreviewText('');
    const descriptionFallback = getLocalizedText(doc.title, locale, t.nav.downloads);
    const description = getLocalizedText(doc.description, locale, descriptionFallback);
    try {
      const res = await fetch(`/api/public/documents/${doc.id}/export`);
      if (res.ok) {
        const text = await res.text();
        setPreviewText(text);
      } else {
        setPreviewText(description);
      }
    } catch {
      setPreviewText(description);
    } finally {
      setLoadingPreview(false);
    }
  };

  return (
    <div>
      <PageBanner
        locale={locale}
        kicker={publicData?.settings?.institutionName[locale] || ''}
        title={t.nav.downloads}
        subtitle={
          locale === 'bn'
            ? 'ভর্তি ফরম, নীতিমালা হ্যান্ডবুক, নম্বর বণ্টন নির্দেশিকা এবং অভিভাবক পুস্তিকা'
            : 'Official handbooks, marks distribution guides, rules, and institutional documents'
        }
        breadcrumbs={[{ label: t.nav.downloads }]}
      />
      <div className="max-w-[1140px] mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {(['all', 'admission', 'academic', 'exam', 'policy', 'notice'] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCat(c)}
                className={`px-3.5 py-1.5 text-xs font-semibold border btn-radius uppercase tracking-wider cursor-pointer transition-colors ${
                  cat === c
                    ? 'bg-[var(--theme-primary)] text-white border-[var(--theme-primary)]'
                    : 'border-[var(--theme-border)] bg-[var(--theme-surface)] hover:border-[var(--theme-primary)]'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[var(--theme-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.common.search}
              className="w-full pl-9 pr-3 py-1.5 border border-[var(--theme-border)] bg-[var(--theme-surface)] text-sm btn-radius"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {docs.map((doc) => (
            <div
              key={doc.id}
              className="interactive-card p-5 border border-[var(--theme-border)] bg-[var(--theme-canvas)] card-radius flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-[var(--theme-muted)]">
                  <span className="inline-flex items-center gap-1 font-semibold text-[var(--theme-primary)] uppercase">
                    <FileText className="w-3.5 h-3.5" />
                    {doc.category}
                  </span>
                  <span className="tabular-nums-mono">{doc.sizeLabel}</span>
                </div>
                <h2 className="font-semibold text-base text-[var(--theme-primary)]">
                  {getLocalizedText(doc.title, locale, t.nav.downloads)}
                </h2>
                <p className="text-xs text-[var(--theme-muted)] leading-relaxed">
                  {getLocalizedText(doc.description, locale, getLocalizedText(doc.title, locale, t.nav.downloads))}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void openPreview(doc)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 border border-[var(--theme-border)] bg-[var(--theme-surface)] hover:border-[var(--theme-primary)] text-xs font-semibold btn-radius cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{locale === 'bn' ? 'প্রিভিউ' : 'Preview'}</span>
                </button>
                <a
                  href={`/api/public/documents/${doc.id}/export`}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 bg-[var(--theme-primary)] text-white hover:bg-[var(--theme-primary-dark)] text-xs font-semibold btn-radius"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{t.common.download}</span>
                  {doc.downloadCount > 0 && (
                    <span className="tabular-nums-mono opacity-85">
                      ({formatLocalizedNumber(doc.downloadCount, locale)})
                    </span>
                  )}
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>

      <AnimatePresence>
        {previewDoc && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPreviewDoc(null)}
            className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl max-h-[82vh] bg-[var(--theme-canvas)] border border-[var(--theme-border)] card-radius shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="px-5 py-4 bg-[var(--theme-primary)] text-white flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[11px] uppercase tracking-wider text-[var(--theme-accent)] font-semibold">
                    {previewDoc.category} · {previewDoc.sizeLabel}
                  </div>
                  <h3 className="font-semibold text-base truncate">
                    {getLocalizedText(previewDoc.title, locale, t.nav.downloads)}
                  </h3>
                </div>
                <button type="button" onClick={() => setPreviewDoc(null)} className="p-1 cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-5 overflow-y-auto text-xs sm:text-sm whitespace-pre-wrap leading-relaxed flex-1 bg-[var(--theme-surface)]">
                {loadingPreview ? t.common.loading : previewText}
              </div>
              <div className="px-5 py-3 border-t border-[var(--theme-border)] flex justify-end gap-2 bg-[var(--theme-canvas)]">
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  className="px-4 py-2 text-xs border border-[var(--theme-border)] btn-radius cursor-pointer"
                >
                  {t.nav.close}
                </button>
                <a
                  href={`/api/public/documents/${previewDoc.id}/export`}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[var(--theme-primary)] text-white text-xs font-semibold btn-radius"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{t.common.download}</span>
                </a>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function PrivacyPolicyPage({ locale }: { locale: Locale }) {
  const { publicData } = useAppContext();
  const t = dictionary[locale];
  const profile = publicData?.profilesByKey?.privacy_policy;
  const data = profile ? ((locale === 'bn' ? profile.dataBn : profile.dataEn) as Record<string, unknown>) : {};
  const paras = Array.isArray(data.paragraphs) ? (data.paragraphs as string[]) : [];

  return (
    <div>
      <PageBanner
        locale={locale}
        kicker={publicData?.settings?.institutionName[locale] || ''}
        title={getLocalizedText(profile?.title, locale, t.footer.privacy)}
        subtitle={getLocalizedText(profile?.subtitle, locale)}
        breadcrumbs={[{ label: t.footer.privacy }]}
      />
      <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-4 text-sm sm:text-base leading-relaxed">
        {paras.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
    </div>
  );
}
