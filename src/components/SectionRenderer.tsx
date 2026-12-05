import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Calendar,
  ChevronDown,
  Clock,
  Download,
  ExternalLink,
  FileText,
  GraduationCap,
  MapPin,
  Megaphone,
  Phone,
  Pin,
  Search,
  Users,
  X,
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { dictionary, formatLocalizedDate, formatLocalizedNumber } from '../i18n/dictionary';
import {
  getInstitutionName,
  getLocalizedText,
  getProfileContent,
  getSectionContent,
  getSettingsText,
} from '../i18n/localize';
import type { AnnouncementNotice, Locale, SectionData } from '../types';
import { EditorialImage } from './EditorialImage';

gsap.registerPlugin(ScrollTrigger);

function hrefWithLocale(href: string, locale: Locale): string {
  if (!href) return `/${locale}`;
  if (/^https?:\/\//i.test(href) || href.startsWith('/portal')) return href;
  if (href.startsWith('/bn/') || href.startsWith('/en/') || href.startsWith('/ar/')) return href;
  if (href === '/') return `/${locale}`;
  return `/${locale}${href.startsWith('/') ? href : `/${href}`}`;
}

function l3(locale: Locale, bn: string, en: string, ar: string): string {
  return locale === 'bn' ? bn : locale === 'ar' ? ar : en;
}

export function SectionRenderer({
  section,
  locale,
  index = 0,
}: {
  section: SectionData;
  locale: Locale;
  index?: number;
}) {
  const { publicData } = useAppContext();
  const rootRef = useRef<HTMLElement>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [heroStageIdx, setHeroStageIdx] = useState(0);
  const [noticeFilter, setNoticeFilter] = useState<'all' | 'urgent' | 'admission' | 'exam' | 'academic'>('all');
  const [activeNoticeModal, setActiveNoticeModal] = useState<AnnouncementNotice | null>(null);
  const t = dictionary[locale];

  const { data: c, isTranslated: isSectionTranslated } = getSectionContent(section, locale);
  const settings = publicData?.settings;

  useEffect(() => {
    const el = rootRef.current;
    if (!el || section.blockType === 'hero') return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { opacity: 0.94, y: 14 },
        {
          opacity: 1,
          y: 0,
          duration: 0.5,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 90%',
            once: true,
          },
        }
      );
    }, el);
    return () => ctx.revert();
  }, [section.blockType, section.id]);

  useEffect(() => {
    if (!activeNoticeModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveNoticeModal(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeNoticeModal]);

  const bgClass =
    section.backgroundStyle === 'primary'
      ? 'bg-[var(--theme-primary)] text-white'
      : section.backgroundStyle === 'surface'
        ? 'bg-[var(--theme-surface)] text-[var(--theme-text)]'
        : section.backgroundStyle === 'accent'
          ? 'bg-[var(--theme-sage)]/70 text-[var(--theme-text)]'
          : 'bg-[var(--theme-canvas)] text-[var(--theme-text)]';

  // 1. EDITORIAL INSTITUTIONAL HERO BLOCK
  if (section.blockType === 'hero') {
    const eyebrowLabel = isSectionTranslated && c.eyebrowLabel
      ? String(c.eyebrowLabel)
      : l3(
        locale,
        'একটি আদর্শ ইসলামী শিক্ষা প্রতিষ্ঠান',
        'An Ideal Islamic Educational Institution',
        'مؤسسة تعليمية إسلامية نموذجية'
      );
    const headline = isSectionTranslated && c.headline
      ? String(c.headline)
      : getLocalizedText(
        section.title,
        locale,
        'مستقبل مشرق يجمع بين القيم الإسلامية والتعليم الحديث'
      ) ||
      l3(
        locale,
        'ইসলামী মূল্যবোধ ও আধুনিক শিক্ষার সমন্বয়ে আলোকিত ভবিষ্যৎ',
        'An Enlightened Future Through Islamic Values and Modern Education',
        'مستقبل مشرق يجمع بين القيم الإسلامية والتعليم الحديث'
      );
    const subheadline = isSectionTranslated && c.subheadline
      ? String(c.subheadline)
      : getLocalizedText(
        section.subtitle,
        locale,
        'مسيرة تعليمية متكاملة لغرس العلم والأخلاق والانضباط والقيم الإنسانية من الصف التمهيدي (شيشو) حتى مرحلة العالم.'
      ) ||
      l3(
        locale,
        'শিশু থেকে আলিম পর্যন্ত সুশৃঙ্খল শিক্ষার পরিবেশে জ্ঞান, নৈতিকতা, আদর্শ ও মানবিক মূল্যবোধ গড়ে তোলার প্রত্যয়ে আমাদের পথচলা।',
        'Dedicated to nurturing knowledge, ethics, character, and human values within a disciplined educational environment from Shishu through Alim.',
        'مسيرة تعليمية متكاملة لغرس العلم والأخلاق والانضباط والقيم الإنسانية من الصف التمهيدي (شيشو) حتى مرحلة العالم.'
      );
    const locationLine =
      (isSectionTranslated && c.locationLine ? String(c.locationLine) : '') ||
      getSettingsText(settings, 'location', locale);
    const heroImg = section.imageUrl || section.backgroundImageUrl || '';
    const instName = getInstitutionName(settings, locale);
    const quranQuote = getSettingsText(settings, 'tagline', locale);

    const heroStages = [
      {
        label: l3(locale, 'শিশু', 'Shishu', 'التمهيدي'),
        shift: l3(
          locale,
          'মর্নিং শিফ্‌ট (সকাল ৯:০০–১১:৩০)',
          'Morning Shift (9:00–11:30 AM)',
          'الفترة الصباحية (٩:٠٠–١١:٣٠)'
        ),
        note: l3(
          locale,
          'কুরআন ও আদব-আখলাকের পাশাপাশি বাংলা, ইংরেজি ও প্রাথমিক গণিতের আনন্দময় সূচনা।',
          'Joyful foundational literacy in Quran, etiquette, Bengali, English, and numeracy.',
          'بداية تربوية ميسرة في القرآن الكريم والآداب واللغات والحساب الأساسي.'
        ),
        href: '/academics/programs',
      },
      {
        label: l3(locale, 'প্রাথমিক', 'Primary', 'الابتدائي'),
        shift: l3(
          locale,
          'ডে শিফ্‌ট (সকাল ১১:৩০–৪:০০)',
          'Day Shift (11:30 AM–4:00 PM)',
          'الفترة النهارية (١١:٣٠–٤:٠٠)'
        ),
        note: l3(
          locale,
          'প্রথম থেকে পঞ্চম শ্রেণি — এনসিটিবি ও ইবতেদায়ী কিতাবের সমন্বিত শিক্ষাক্রম।',
          'Classes 1–5 pairing NCTB curricula with Ebtedayee Quran, Fiqh, and Arabic.',
          'من الصف الأول إلى الخامس — منهج متوازن يجمع بين المقررات الوطنية والعلوم الشرعية والعربية.'
        ),
        href: '/academics/programs',
      },
      {
        label: l3(locale, 'মাধ্যমিক', 'Secondary', 'الثانوي (الداخل)'),
        shift: l3(
          locale,
          'ষষ্ঠ – দশম শ্রেণি (দাখিল)',
          'Classes 6–10 (Dakhil)',
          'الصفوف ٦–١٠ (الداخل)'
        ),
        note: l3(
          locale,
          'কুরআন-হাদীস, ফিকহ ও তাসাওফের পাশাপাশি আরবী, উর্দু, ফার্সী, বিজ্ঞান ও মানবিক।',
          'Quran, Hadith, Fiqh & Tasawwuf alongside Arabic, Urdu, Persian, sciences, and math.',
          'القرآن والحديث والفقه والتصوف إلى جانب العربية والأردية والفارسية والعلوم والرياضيات.'
        ),
        href: '/academics/programs',
      },
      {
        label: l3(locale, 'আলিম', 'Alim', 'مرحلة العالم'),
        shift: l3(
          locale,
          'প্রতিষ্ঠাতার আদর্শিক রূপরেখা',
          'Founder’s Progression Vision',
          'رؤية المؤسس التطويرية'
        ),
        note: l3(
          locale,
          'ফোরকানিয়া ও ইবতেদায়ী থেকে দাখিল এবং পর্যায়ক্রমে আলিয়া/আলিম পর্যায়ে উন্নয়নের লক্ষ্য।',
          'Progressive pathway extending active Dakhil scholarship toward Alia & Alim studies.',
          'مسار تصاعدي يمتد من التأسيس والابتدائي والداخل نحو الدراسات العليا (العالم).'
        ),
        href: '/about/founder',
      },
    ];
    const activeStage = heroStages[heroStageIdx] || heroStages[0];

    return (
      <section
        ref={rootRef}
        className="relative bg-[var(--theme-canvas)] text-[var(--theme-text)] overflow-hidden border-b border-[var(--theme-border)]"
      >
        <div className="islamic-lattice-light absolute inset-0 pointer-events-none" />
        <div className="relative max-w-[1320px] mx-auto px-4 sm:px-6 py-11 sm:py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Editorial Institutional Message */}
          <motion.div
            initial={{ opacity: 0.95, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm font-semibold tracking-wide text-[var(--theme-secondary)]">
              <span className="inline-block w-8 h-[1.5px] bg-[var(--theme-accent)]" aria-hidden="true" />
              <span>{eyebrowLabel}</span>
            </div>

            <h1 className="font-editorial text-3xl sm:text-4xl lg:text-[3.2rem] font-bold leading-[1.22] text-[var(--theme-primary)]">
              {headline}
            </h1>

            <p className="text-base sm:text-lg text-[var(--theme-muted)] leading-relaxed max-w-2xl">
              {subheadline}
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              {section.ctaPrimary && (
                <Link
                  to={hrefWithLocale(section.ctaPrimary.href, locale)}
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 bg-[var(--theme-secondary)] text-white font-semibold text-sm hover:bg-[var(--theme-primary)] transition-colors duration-200 btn-radius shadow-sm"
                >
                  <span>
                    {getLocalizedText(section.ctaPrimary.label, locale, t.home.applyCta)}
                  </span>
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </Link>
              )}
              {section.ctaSecondary && (
                <Link
                  to={hrefWithLocale(section.ctaSecondary.href, locale)}
                  className="inline-flex items-center gap-2 px-6 py-3.5 border border-[var(--theme-primary)] text-[var(--theme-primary)] bg-[var(--theme-surface)] font-semibold text-sm hover:bg-[var(--theme-primary)] hover:text-white transition-colors duration-200 btn-radius"
                >
                  <span>
                    {getLocalizedText(section.ctaSecondary.label, locale, t.home.learnMore)}
                  </span>
                </Link>
              )}
            </div>

            {/* Interactive Academic Continuum Selector (Shishu -> Alim) */}
            <div className="pt-5 border-t border-[var(--theme-border)] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label={l3(locale, 'শিক্ষা স্তরসমূহ', 'Academic Levels', 'المراحل التعليمية')}>
                  <GraduationCap className="w-4 h-4 text-[var(--theme-accent)] me-1.5 shrink-0" />
                  {heroStages.map((st, idx) => {
                    const selected = heroStageIdx === idx;
                    return (
                      <button
                        key={st.label}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => setHeroStageIdx(idx)}
                        className={`relative px-2.5 py-1 text-xs sm:text-sm font-semibold transition-colors cursor-pointer btn-radius ${selected
                          ? 'text-[var(--theme-primary)] bg-[var(--theme-sage)]'
                          : 'text-[var(--theme-muted)] hover:text-[var(--theme-primary)]'
                          }`}
                      >
                        <span>{st.label}</span>
                        {selected && (
                          <motion.span
                            layoutId="hero-stage-bar"
                            transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                            className="absolute left-1.5 right-1.5 bottom-0 h-[2px] bg-[var(--theme-accent)]"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
                {locationLine && (
                  <span className="text-xs text-[var(--theme-muted)] inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[var(--theme-highlight)] shrink-0" />
                    <span>{locationLine}</span>
                  </span>
                )}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={heroStageIdx}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18 }}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[var(--theme-muted)] bg-[var(--theme-surface)]/80 border border-[var(--theme-border)] px-3.5 py-2.5 card-radius"
                >
                  <div>
                    <span className="font-semibold text-[var(--theme-primary)] me-1.5">{activeStage.shift}:</span>
                    <span>{activeStage.note}</span>
                  </div>
                  <Link
                    to={hrefWithLocale(activeStage.href, locale)}
                    className="inline-flex items-center gap-1 font-semibold text-[var(--theme-secondary)] hover:underline shrink-0"
                  >
                    <span>{t.common.readMore}</span>
                    <ArrowRight className="w-3 h-3 rtl:rotate-180" />
                  </Link>
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>

          {/* Right Column: Dignified Rounded-Rectangle Institutional Showcase Frame */}
          <motion.div
            initial={{ opacity: 0.95, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.48, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-5"
          >
            <div className="relative rounded-2xl bg-[var(--theme-primary)] text-white p-4 sm:p-5 border border-[var(--theme-accent)]/45 shadow-xl overflow-hidden">
              <div className="islamic-lattice-subtle absolute inset-0 pointer-events-none" />

              {heroImg ? (
                <div className="relative z-10 space-y-3">
                  <div className="rounded-xl overflow-hidden border border-[var(--theme-accent)]/40 bg-[var(--theme-primary-dark)]">
                    <EditorialImage
                      src={heroImg}
                      alt={instName || headline}
                      aspectClass="aspect-[4/3]"
                      priority
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-white/90">
                    <span className="font-medium text-[var(--theme-accent)]">{instName}</span>
                    {settings?.phone && (
                      <a
                        href={`tel:${settings.phone.replace(/[^+\d]/g, '')}`}
                        className="tabular-nums-mono text-white/85 hover:text-white"
                      >
                        {settings.phone}
                      </a>
                    )}
                  </div>
                </div>
              ) : (
                <div className="relative z-10 rounded-xl bg-[var(--theme-canvas)] text-[var(--theme-text)] border border-[var(--theme-accent)]/50 p-6 sm:p-8 flex flex-col justify-between min-h-[340px] sm:min-h-[370px]">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-3 border-b border-[var(--theme-border)] pb-3">
                      <span className="text-[11px] font-semibold uppercase tracking-widest text-[var(--theme-secondary)]">
                        {l3(locale, 'প্রতিষ্ঠান পরিচিতি', 'Institutional Crest', 'هوية المؤسسة')}
                      </span>
                      <span className="text-[11px] font-medium text-[var(--theme-accent)] tabular-nums-mono">
                        {l3(locale, 'গামরীতলা · ফটিকছড়ি', 'Fatikchhari · Chattogram', 'فاتيكشاري · شاتوغرام')}
                      </span>
                    </div>

                    {settings?.bismillahArabic && (
                      <p className="font-arabic text-xl sm:text-2xl text-[var(--theme-primary)] text-center pt-1" dir="rtl">
                        {settings.bismillahArabic}
                      </p>
                    )}

                    <div className="text-center space-y-2 py-2">
                      {settings?.arabicName && (
                        <p className="font-arabic text-sm sm:text-base text-[var(--theme-secondary)]" dir="rtl">
                          {settings.arabicName}
                        </p>
                      )}
                      <p className="font-editorial text-xl sm:text-2xl font-bold text-[var(--theme-primary)] leading-snug">
                        {instName}
                      </p>
                      <p className="text-xs text-[var(--theme-muted)]">{locationLine}</p>
                    </div>

                    {quranQuote && (
                      <blockquote className="p-3.5 rounded-lg bg-[var(--theme-sage)]/65 border border-[var(--theme-border)] text-xs sm:text-sm text-[var(--theme-primary)] text-center font-medium leading-relaxed">
                        {quranQuote}
                      </blockquote>
                    )}
                  </div>

                  <div className="mt-5 pt-3 border-t border-[var(--theme-border)] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--theme-muted)]">
                    <span>
                      {l3(
                        locale,
                        'অফিসিয়াল ক্যাম্পাস ছবি মিডিয়া লাইব্রেরি থেকে যুক্তযোগ্য',
                        'Official campus photo replaceable via Media Library',
                        'يمكن استبدال صورة الحرم المدرسي عبر مكتبة الوسائط'
                      )}
                    </span>
                    {settings?.phone && (
                      <a
                        href={`tel:${settings.phone.replace(/[^+\d]/g, '')}`}
                        dir="ltr"
                        className="tabular-nums-mono font-semibold text-[var(--theme-primary)] hover:text-[var(--theme-secondary)]"
                      >
                        {settings.phone}
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </section>
    );
  }

  // CUSTOM SECTION: EDUCATIONAL JOURNEY (SHISHU TO ALIM)
  if (section.blockType === 'custom_section' && c.variant === 'educational_journey') {
    const stages = [
      {
        num: formatLocalizedNumber('01', locale),
        tag: l3(locale, 'মর্নিং শিফ্‌ট · মৌখিক ভর্তি', 'Morning Shift · Oral Assessment', 'الفترة الصباحية · تقييم شفهي'),
        title: l3(locale, 'শিশু ও কে.জি স্তর', 'Shishu Level', 'المرحلة التمهيدية (شيشو)'),
        desc: l3(
          locale,
          'সকাল ৯:০০টা–১১:৩০টা। কোমলমতি শিশুদের ধারণক্ষমতা অনুযায়ী কুরআন, আদব-আখলাক, বাংলা, ইংরেজি ও প্রাথমিক গণিতের আনন্দময় সূচনা।',
          '9:00–11:30 AM. Warm foundational learning in Quranic literacy, etiquette, Bengali, English, and numeracy tailored for young learners.',
          '٩:٠٠–١١:٣٠ صباحاً. تعليم تأسيسي رفيق في القرآن الكريم والآداب واللغات والحساب بما يتناسب مع قدرات الأطفال.'
        ),
        accentColor: 'border-t-[var(--theme-highlight)]',
        numColor: 'text-[var(--theme-highlight)]',
        href: '/academics/programs',
      },
      {
        num: formatLocalizedNumber('02', locale),
        tag: l3(locale, 'ডে শিফ্‌ট · প্রথম – পঞ্চম শ্রেণি', 'Day Shift · Classes 1 – 5', 'الفترة النهارية · الصفوف ١–٥'),
        title: l3(locale, 'প্রাথমিক (ইবতেদায়ী)', 'Primary (Ebtedayee)', 'المرحلة الابتدائية'),
        desc: l3(
          locale,
          'সকাল ১১:৩০টা–বিকাল ৪:০০টা। এনসিটিবি অনুমোদিত পাঠ্যপুস্তক ও মাদ্রাসার নির্ধারিত কিতাবের সমন্বয়ে আল-কুরআন, ফিকহ, আরবী, বাংলা, ইংরেজী, গণিত ও বিজ্ঞান।',
          '11:30 AM–4:00 PM. Balanced primary curriculum pairing NCTB textbooks with Quran, Fiqh, Arabic, Bengali, English, mathematics, and science.',
          '١١:٣٠ صباحاً–٤:٠٠ عصراً. منهج متكامل يجمع بين الكتب الوطنية المعتمدة والقرآن والفقه والعربية والرياضيات والعلوم.'
        ),
        accentColor: 'border-t-[var(--theme-secondary)]',
        numColor: 'text-[var(--theme-secondary)]',
        href: '/academics/programs',
      },
      {
        num: formatLocalizedNumber('03', locale),
        tag: l3(locale, 'ডে শিফ্‌ট · ষষ্ঠ – দশম শ্রেণি', 'Day Shift · Classes 6 – 10', 'الفترة النهارية · الصفوف ٦–١٠'),
        title: l3(locale, 'মাধ্যমিক (দাখিল)', 'Secondary (Dakhil)', 'المرحلة الثانوية (الداخل)'),
        desc: l3(
          locale,
          'কুরআন-হাদীস, ইজমা, কিয়াস ও তাসাওফ ভিত্তিক শিক্ষার পাশাপাশি আরবী, উর্দু, ফার্সী, বাংলা, ইংরেজী, গণিত ও বিজ্ঞানে পূর্ণাঙ্গ মাধ্যমিক প্রস্তুতি।',
          'Secondary scholarship uniting Quran, Hadith, Ijma, Qiyas, and Tasawwuf alongside Arabic, Urdu, Persian, Bengali, English, math, and science.',
          'دراسة ثانوية شاملة تجمع بين القرآن والحديث والفقه والتصوف مع العربية والأردية والفارسية والعلوم الحديثة.'
        ),
        accentColor: 'border-t-[var(--theme-primary)]',
        numColor: 'text-[var(--theme-primary)]',
        href: '/academics/programs',
      },
      {
        num: formatLocalizedNumber('04', locale),
        tag: l3(locale, 'প্রতিষ্ঠাতার আদর্শ ও লক্ষ্য', 'Institutional Progression Vision', 'رؤية المؤسس التطويرية'),
        title: l3(locale, 'আলিম ও আলিয়া রূপরেখা', 'Alim Progression', 'مسار مرحلة العالم'),
        desc: l3(
          locale,
          'প্রতিষ্ঠালগ্নের ফোরকানিয়া ও ইবতেদায়ী থেকে দাখিল পর্যন্ত ধারাবাহিক অগ্রগতির পর পর্যায়ক্রমে আলিয়া/আলিম পর্যায়ে উন্নীত করার প্রাতিষ্ঠানিক লক্ষ্য।',
          'Continuing the Founder’s vision from founding Furqania and Ebtedayee roots through active Dakhil classes toward full Alia / Alim scholarship.',
          'استمرار رؤية المؤسس من الجذور التأسيسية والابتدائية والداخل نحو الدراسات العليا في مرحلة العالم.'
        ),
        accentColor: 'border-t-[var(--theme-accent)]',
        numColor: 'text-[var(--theme-primary)]',
        href: '/about/founder',
      },
    ];

    return (
      <section ref={rootRef} className={`${bgClass} border-b border-[var(--theme-border)] py-14 lg:py-20`}>
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--theme-border)] pb-6">
            <div className="space-y-2 max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-[var(--theme-secondary)]">
                {l3(locale, 'শিক্ষা স্তরসমূহ · শিশু থেকে আলিম', 'Academic Continuum · Shishu to Alim', 'السلم التعليمي · من التمهيدي إلى العالم')}
              </p>
              <h2 className="font-editorial text-2xl sm:text-4xl font-semibold text-[var(--theme-primary)]">
                {getLocalizedText(section.title, locale, t.home.programsHeading)}
              </h2>
              <p className="text-sm sm:text-base text-[var(--theme-muted)] leading-relaxed">
                {getLocalizedText(section.subtitle, locale, t.home.programsSubtitle)}
              </p>
            </div>
            <Link
              to={hrefWithLocale('/academics/programs', locale)}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--theme-secondary)] hover:text-[var(--theme-primary)] shrink-0"
            >
              <span>{t.home.viewAllPrograms}</span>
              <ArrowRight className="w-4 h-4 rtl:rotate-180" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {stages.map((st) => (
              <Link
                key={st.num}
                to={hrefWithLocale(st.href, locale)}
                className={`group interactive-card p-6 bg-[var(--theme-canvas)] border border-[var(--theme-border)] border-t-3 ${st.accentColor} card-radius flex flex-col justify-between gap-5`}
              >
                <div className="space-y-3">
                  <div className="flex items-baseline justify-between gap-2 border-b border-[var(--theme-border)]/60 pb-2.5">
                    <span className={`tabular-nums-mono text-lg font-bold ${st.numColor}`}>
                      {st.num}
                    </span>
                    <span className="text-[11px] font-medium text-[var(--theme-muted)] text-end">
                      {st.tag}
                    </span>
                  </div>
                  <h3 className="font-editorial text-xl font-bold text-[var(--theme-primary)] group-hover:text-[var(--theme-secondary)] transition-colors">
                    {st.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[var(--theme-muted)] leading-relaxed">
                    {st.desc}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--theme-secondary)] pt-2 border-t border-[var(--theme-border)]">
                  <span>{t.common.readMore}</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 rtl:rotate-180 transition-transform" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    );
  }

  // CUSTOM SECTION: ABOUT THE MADRASAH & HERITAGE
  if (section.blockType === 'custom_section' && c.variant === 'about_heritage') {
    const historyProfile = publicData?.profilesByKey?.history_heritage;
    const { data: hData } = getProfileContent(historyProfile, locale);
    const paras = Array.isArray(hData.paragraphs) ? (hData.paragraphs as string[]) : [];
    const teacherCount = (publicData?.teachers || []).length;
    const boardCount = (publicData?.managementMembers || []).filter((m) => m.boardType === 'central_board').length;
    const committeeCount = (publicData?.managementMembers || []).filter((m) => m.boardType === 'managing_committee').length;

    return (
      <section ref={rootRef} className={`${bgClass} border-b border-[var(--theme-border)] py-14 lg:py-20`}>
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-7 space-y-5">
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-widest text-[var(--theme-secondary)]">
                  {l3(locale, 'মাদ্রাসার ঐতিহ্য ও লক্ষ্য', 'Institutional Heritage & Mission', 'تراث المدرسة ورسالتها')}
                </p>
                <h2 className="font-editorial text-2xl sm:text-4xl font-semibold text-[var(--theme-primary)]">
                  {getLocalizedText(section.title, locale, dictionary.ar.nav.aboutHistory)}
                </h2>
                <p className="text-sm sm:text-base text-[var(--theme-muted)]">
                  {getLocalizedText(section.subtitle, locale, getSettingsText(settings, 'location', locale))}
                </p>
              </div>

              <div className="space-y-4 text-sm sm:text-base leading-relaxed text-[var(--theme-text)]" dir={locale === 'ar' && !historyProfile?.arVerified ? 'ltr' : undefined}>
                {paras.slice(0, 2).map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <blockquote className="p-4 bg-[var(--theme-surface)] border border-[var(--theme-border)] card-radius text-xs sm:text-sm text-[var(--theme-primary)] leading-relaxed">
                  {getSettingsText(settings, 'tagline', locale)}
                </blockquote>
                <blockquote className="p-4 bg-[var(--theme-surface)] border border-[var(--theme-border)] card-radius text-xs sm:text-sm text-[var(--theme-primary)] leading-relaxed">
                  {getSettingsText(settings, 'description', locale)}
                </blockquote>
              </div>

              <div className="pt-2 flex flex-wrap gap-3">
                <Link
                  to={hrefWithLocale('/about', locale)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[var(--theme-primary)] text-white text-xs sm:text-sm font-semibold btn-radius hover:bg-[var(--theme-secondary)] transition-colors"
                >
                  <span>{l3(locale, 'প্রতিষ্ঠানের সম্পূর্ণ পরিচিতি', 'Full Institutional Profile', 'الملف الكامل للمؤسسة')}</span>
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </Link>
                <Link
                  to={hrefWithLocale('/about/founder', locale)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 border border-[var(--theme-border)] bg-[var(--theme-surface)] text-[var(--theme-primary)] text-xs sm:text-sm font-semibold btn-radius hover:border-[var(--theme-primary)] transition-colors"
                >
                  <span>{t.nav.founderMessage}</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="p-6 sm:p-8 bg-[var(--theme-primary)] text-white card-radius border border-[var(--theme-accent)]/40 space-y-5 relative overflow-hidden">
                <div className="islamic-lattice-subtle absolute inset-0 pointer-events-none opacity-65" />
                <div className="relative z-10 space-y-5">
                  <div className="space-y-1 border-b border-white/15 pb-4">
                    <span className="text-[11px] font-semibold uppercase tracking-widest text-[var(--theme-accent)]">
                      {l3(locale, 'চতুর্মাত্রিক শিক্ষা সমন্বয়', 'Four-Dimensional Stewardship', 'الشراكة التربوية الرباعية')}
                    </span>
                    <h3 className="font-editorial text-xl sm:text-2xl font-semibold text-white">
                      {l3(
                        locale,
                        'পরিচালনা কমিটি · অভিভাবক · শিক্ষার্থী · শিক্ষক',
                        'Committee · Guardians · Students · Teachers',
                        'اللجنة الإدارية · أولياء الأمور · الطلاب · المعلمون'
                      )}
                    </h3>
                  </div>

                  <dl className="divide-y divide-white/15 text-xs sm:text-sm space-y-3">
                    <div className="pt-1 flex justify-between gap-4">
                      <dt className="text-white/75">{l3(locale, 'শিক্ষাবর্ষ', 'Academic Year', 'العام الدراسي')}</dt>
                      <dd className="font-semibold text-end">
                        {l3(locale, '১ জানুয়ারি – ৩১ ডিসেম্বর', 'Jan 1 – Dec 31', '١ يناير – ٣١ ديسمبر')}
                      </dd>
                    </div>
                    <div className="pt-3 flex justify-between gap-4">
                      <dt className="text-white/75">{l3(locale, 'সাপ্তাহিক সময়সূচি', 'Weekly Hours', 'الجدول الأسبوعي')}</dt>
                      <dd className="font-semibold text-end">
                        {l3(locale, 'শনি–বুধ (৯:০০–৪:০০) · বৃহঃ (৯:০০–১:৩৫)', 'Sat–Wed · Thu Half-Day', 'السبت–الأربعاء · الخميس نصف دوام')}
                      </dd>
                    </div>
                    <div className="pt-3 flex justify-between gap-4">
                      <dt className="text-white/75">{l3(locale, 'সমন্বয় মাধ্যম', 'Daily Coordination', 'وسيلة المتابعة')}</dt>
                      <dd className="font-semibold text-end">
                        {l3(locale, 'মাদ্রাসা ডায়েরী ও মান যাচাই', 'Student Diary & Man Jachai', 'مذكرة المدرسة والتقييم المستمر')}
                      </dd>
                    </div>
                  </dl>

                  <p className="text-xs text-white/80 leading-relaxed pt-2 border-t border-white/15">
                    {getSettingsText(settings, 'founderAttribution', locale)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Confirmed Institutional Records Band */}
          <div className="grid grid-cols-2 lg:grid-cols-4 border border-[var(--theme-border)] bg-[var(--theme-surface)] card-radius divide-y lg:divide-y-0 lg:divide-x divide-[var(--theme-border)]">
            <div className="p-5 space-y-1">
              <div className="tabular-nums-mono text-2xl sm:text-3xl font-bold text-[var(--theme-primary)]">
                {formatLocalizedNumber(teacherCount || 17, locale)}
              </div>
              <div className="text-xs font-semibold text-[var(--theme-secondary)]">
                {l3(locale, 'তালিকাভুক্ত শিক্ষকমণ্ডলী', 'Listed Faculty Members', 'أعضاء الهيئة التدريسية')}
              </div>
            </div>
            <div className="p-5 space-y-1">
              <div className="tabular-nums-mono text-2xl sm:text-3xl font-bold text-[var(--theme-primary)]">
                {formatLocalizedNumber(boardCount || 9, locale)}
              </div>
              <div className="text-xs font-semibold text-[var(--theme-secondary)]">
                {l3(locale, 'কেন্দ্রীয় পরিচালনা পর্ষদ', 'Central Management Board', 'مجلس الإدارة المركزي')}
              </div>
            </div>
            <div className="p-5 space-y-1">
              <div className="tabular-nums-mono text-2xl sm:text-3xl font-bold text-[var(--theme-primary)]">
                {formatLocalizedNumber(committeeCount || 10, locale)}
              </div>
              <div className="text-xs font-semibold text-[var(--theme-secondary)]">
                {l3(locale, 'মাদ্রাসা ম্যানেজিং কমিটি', 'Managing Committee Members', 'أعضاء لجنة الإدارة')}
              </div>
            </div>
            <div className="p-5 space-y-1">
              <div className="tabular-nums-mono text-2xl sm:text-3xl font-bold text-[var(--theme-primary)]">
                {l3(locale, '২৫ + ৭৫', '25 + 75', '٢٥ + ٧٥')}
              </div>
              <div className="text-xs font-semibold text-[var(--theme-secondary)]">
                {l3(locale, 'মান যাচাই ও লিখিত পরীক্ষা (১০০)', 'Man Jachai + Written Standard', 'التقييم المستمر والاختبار التحريري (١٠٠)')}
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // CUSTOM SECTION: ACADEMIC ENVIRONMENT, FACULTY & MANAGEMENT BOARDS PREVIEW
  if (section.blockType === 'custom_section' && c.variant === 'faculty_governance_preview') {
    const teachers = publicData?.teachers || [];
    const centralCount = (publicData?.managementMembers || []).filter(
      (m) => m.boardType === 'central_board'
    ).length;
    const committeeCount = (publicData?.managementMembers || []).filter(
      (m) => m.boardType === 'managing_committee'
    ).length;

    return (
      <section ref={rootRef} className={`${bgClass} border-b border-[var(--theme-border)] py-14 lg:py-20`}>
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1.5 max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-[var(--theme-secondary)]">
                {l3(locale, 'শিক্ষকমণ্ডলী ও পরিচালনা পর্ষদ', 'Faculty & Institutional Governance', 'الهيئة التدريسية والحوكمة المؤسسية')}
              </p>
              <h2 className="font-editorial text-2xl sm:text-4xl font-semibold text-[var(--theme-primary)]">
                {getLocalizedText(section.title, locale, t.nav.teachers)}
              </h2>
              <p className="text-sm sm:text-base text-[var(--theme-muted)]">
                {getLocalizedText(section.subtitle, locale, t.nav.management)}
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                to={hrefWithLocale('/academics/teachers', locale)}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[var(--theme-secondary)] text-white text-xs font-semibold btn-radius hover:bg-[var(--theme-primary)] transition-colors"
              >
                <span>{t.nav.teachers}</span>
                <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
              </Link>
              <Link
                to={hrefWithLocale('/about/management', locale)}
                className="inline-flex items-center gap-1.5 px-4 py-2 border border-[var(--theme-border)] bg-[var(--theme-canvas)] text-[var(--theme-primary)] text-xs font-semibold btn-radius hover:border-[var(--theme-primary)] transition-colors"
              >
                <span>{t.nav.management}</span>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 border border-[var(--theme-border)] bg-[var(--theme-canvas)] card-radius overflow-hidden">
              <div className="px-5 py-3.5 bg-[var(--theme-sage)]/55 border-b border-[var(--theme-border)] flex items-center justify-between">
                <span className="text-xs sm:text-sm font-semibold text-[var(--theme-primary)] inline-flex items-center gap-2">
                  <Users className="w-4 h-4 text-[var(--theme-secondary)]" />
                  {l3(
                    locale,
                    `সম্মানিত শিক্ষকমণ্ডলী (মোট ${formatLocalizedNumber(teachers.length, locale)} জন)`,
                    `Faculty Directory (${teachers.length} Listed Faculty Members)`,
                    `دليل المعلمين (${formatLocalizedNumber(teachers.length, locale)} معلماً)`
                  )}
                </span>
                <Link
                  to={hrefWithLocale('/academics/teachers', locale)}
                  className="text-xs font-semibold text-[var(--theme-secondary)] hover:underline"
                >
                  {l3(locale, 'সকল তালিকা দেখুন', 'Full Directory', 'الدليل الكامل')}
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-start border-collapse text-xs sm:text-sm">
                  <thead className="bg-[var(--theme-surface)] border-b border-[var(--theme-border)] text-[11px] uppercase tracking-wider text-[var(--theme-muted)]">
                    <tr>
                      <th className="py-2.5 px-4 w-14">{t.common.serial}</th>
                      <th className="py-2.5 px-4">{t.common.name}</th>
                      <th className="py-2.5 px-4">{t.common.designation}</th>
                      <th className="py-2.5 px-4">{t.common.qualification}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--theme-border)]">
                    {teachers.slice(0, 6).map((tch) => (
                      <tr key={tch.id} className="hover:bg-[var(--theme-surface)]/80 transition-colors">
                        <td className="py-2.5 px-4 tabular-nums-mono font-semibold text-[var(--theme-primary)]">
                          {getLocalizedText(tch.serial, locale, formatLocalizedNumber(tch.serial.en, locale))}
                        </td>
                        <td className="py-2.5 px-4 font-medium">{getLocalizedText(tch.name, locale)}</td>
                        <td className="py-2.5 px-4 text-[var(--theme-muted)]">{getLocalizedText(tch.designation, locale)}</td>
                        <td className="py-2.5 px-4 text-[var(--theme-muted)]">{getLocalizedText(tch.qualifications, locale)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="lg:col-span-4 space-y-4">
              <div className="p-5 bg-[var(--theme-sage)]/55 border border-[var(--theme-border)] card-radius space-y-3">
                <h3 className="font-editorial text-lg font-semibold text-[var(--theme-primary)]">
                  {l3(locale, 'পরিচালনা পর্ষদ কাঠামো', 'Governance Structure', 'هيكل الحوكمة والإدارة')}
                </h3>
                <ul className="space-y-2 text-xs sm:text-sm text-[var(--theme-text)]">
                  <li className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--theme-border)]">
                    <span>{t.nav.centralBoard}</span>
                    <span className="tabular-nums-mono font-bold text-[var(--theme-primary)]">
                      {formatLocalizedNumber(centralCount, locale)}
                    </span>
                  </li>
                  <li className="flex items-center justify-between gap-2">
                    <span>{t.nav.managingCommittee}</span>
                    <span className="tabular-nums-mono font-bold text-[var(--theme-primary)]">
                      {formatLocalizedNumber(committeeCount, locale)}
                    </span>
                  </li>
                </ul>
                <Link
                  to={hrefWithLocale('/about/management', locale)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--theme-secondary)] hover:underline pt-1"
                >
                  <span>{l3(locale, 'সদস্যবৃন্দের তালিকা', 'View Board Members', 'عرض أعضاء المجالس')}</span>
                  <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                </Link>
              </div>

              <div className="p-5 bg-[var(--theme-canvas)] border border-[var(--theme-border)] card-radius space-y-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--theme-highlight)]">
                  {l3(locale, 'মূল্যায়ন পদ্ধতি', 'Assessment Standard', 'معايير التقييم')}
                </span>
                <h3 className="font-editorial text-lg font-semibold text-[var(--theme-primary)]">
                  {l3(locale, 'মান যাচাই (২৫ + ৭৫ = ১০০)', 'Man Jachai (25 + 75 = 100)', 'التقييم المستمر والاختبار (٢٥ + ٧٥ = ١٠٠)')}
                </h3>
                <p className="text-xs text-[var(--theme-muted)] leading-relaxed">
                  {l3(
                    locale,
                    'নিয়মিত উপস্থিতি, পোষাক ও আচরণ, পরিচ্ছন্নতা, বাড়ির কাজ এবং মৌখিক উপস্থাপনার ওপর ভিত্তি করে ধারাবাহিক মূল্যায়ন।',
                    'Evaluating attendance, uniform conduct, cleanliness, homework, and oral presentation in every class test.',
                    'تقييم الانتظام والمظهر والسلوك والنظافة والواجبات المنزلية والعرض الشفهي في كل اختبار.'
                  )}
                </p>
                <Link
                  to={hrefWithLocale('/academics/marks-distribution', locale)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--theme-secondary)] hover:underline pt-1"
                >
                  <span>{t.nav.marksDistribution}</span>
                  <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // CUSTOM SECTION: ADMISSION INFORMATION PATHWAY
  if (section.blockType === 'custom_section' && c.variant === 'admissions_pathway') {
    const admProfile = publicData?.profilesByKey?.admission_rules;
    const { data: aData, isTranslated: isAdmTranslated } = getProfileContent(admProfile, locale);
    const testItems = Array.isArray(aData.admissionTestItems) ? (aData.admissionTestItems as string[]) : [];
    const newItems = Array.isArray(aData.newAdmissionItems) ? (aData.newAdmissionItems as string[]) : [];

    const steps = [
      {
        num: formatLocalizedNumber('01', locale),
        title: l3(locale, 'আবেদন ও তথ্য প্রদান', 'Application & Guidelines', 'التقديم والإرشادات'),
      },
      {
        num: formatLocalizedNumber('02', locale),
        title: l3(locale, '১০০ নম্বরের মূল্যায়ন', '100-Mark Assessment', 'تقييم من ١٠٠ درجة'),
      },
      {
        num: formatLocalizedNumber('03', locale),
        title: l3(locale, 'ভর্তি ও ট্র্যাকিং যাচাই', 'Enrollment & Tracking', 'التسجيل ومتابعة الطلب'),
      },
    ];

    return (
      <section ref={rootRef} className={`${bgClass} border-b border-[var(--theme-border)] py-14 lg:py-20`}>
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 space-y-6">
          {/* 3-Step Admission Flow Header */}
          <div className="grid grid-cols-1 sm:grid-cols-3 border border-[var(--theme-border)] bg-[var(--theme-surface)] card-radius divide-y sm:divide-y-0 sm:divide-x divide-[var(--theme-border)]">
            {steps.map((st) => (
              <div key={st.num} className="px-5 py-4 flex items-center gap-3">
                <span className="tabular-nums-mono text-base font-bold text-[var(--theme-secondary)]">
                  {st.num}
                </span>
                <span className="text-xs sm:text-sm font-semibold text-[var(--theme-primary)]">
                  {st.title}
                </span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-7 p-6 sm:p-8 bg-[var(--theme-surface)] border border-[var(--theme-border)] card-radius space-y-5 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[var(--theme-highlight)]">
                  <Megaphone className="w-4 h-4 shrink-0" />
                  <span>{l3(locale, 'ভর্তি নির্দেশিকা', 'Admissions Policy', 'سياسة القبول')}</span>
                </div>
                <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[var(--theme-primary)]">
                  {getLocalizedText(section.title, locale, t.admissions.title)}
                </h2>
                <p className="text-sm text-[var(--theme-muted)] leading-relaxed">
                  {getLocalizedText(section.subtitle, locale, t.admissions.subtitle)}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2" dir={locale === 'ar' && !isAdmTranslated ? 'ltr' : undefined}>
                  <div className="p-4 bg-[var(--theme-canvas)] border border-[var(--theme-border)] card-radius space-y-2">
                    <h3 className="font-semibold text-sm text-[var(--theme-primary)]">
                      {String(aData.newAdmissionTitle || l3(locale, 'নতুন ভর্তি', 'New Admission', 'القبول الجديد'))}
                    </h3>
                    <ul className="space-y-1.5 text-xs text-[var(--theme-muted)] leading-relaxed">
                      {newItems.map((it, idx) => (
                        <li key={idx}>{it}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-4 bg-[var(--theme-canvas)] border border-[var(--theme-border)] card-radius space-y-2">
                    <h3 className="font-semibold text-sm text-[var(--theme-primary)]">
                      {String(aData.admissionTestTitle || l3(locale, 'ভর্তি পরীক্ষার নিয়মাবলী', 'Admission Test Rules', 'قواعد اختبار القبول'))}
                    </h3>
                    <ul className="space-y-1.5 text-xs text-[var(--theme-muted)] leading-relaxed">
                      {testItems.map((it, idx) => (
                        <li key={idx}>{it}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  to={hrefWithLocale('/admissions/rules', locale)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[var(--theme-secondary)] text-white text-xs sm:text-sm font-semibold btn-radius hover:bg-[var(--theme-primary)] transition-colors"
                >
                  <span>{t.home.admissionReqBtn}</span>
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </Link>
                <Link
                  to={hrefWithLocale('/admissions/apply', locale)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 border border-[var(--theme-primary)] text-[var(--theme-primary)] text-xs sm:text-sm font-semibold btn-radius hover:bg-[var(--theme-primary)] hover:text-white transition-colors"
                >
                  <span>{t.home.admissionApplyBtn}</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 p-6 sm:p-8 bg-[var(--theme-sage)]/75 border border-[var(--theme-border)] card-radius flex flex-col justify-between space-y-5">
              <div className="space-y-3">
                <span className="text-xs font-semibold uppercase tracking-widest text-[var(--theme-secondary)]">
                  {l3(locale, 'অভিভাবক ও ভর্তি সহায়তা', 'Guardian & Admission Desk', 'مكتب القبول وأولياء الأمور')}
                </span>
                <h3 className="font-editorial text-2xl font-semibold text-[var(--theme-primary)]">
                  {l3(
                    locale,
                    'সরাসরি যোগাযোগ ও আবেদন যাচাই',
                    'Office Hours & Application Tracking',
                    'ساعات العمل ومتابعة الطلب'
                  )}
                </h3>
                <p className="text-xs sm:text-sm text-[var(--theme-muted)] leading-relaxed">
                  {l3(
                    locale,
                    'প্রত্যেক বৃহস্পতিবার সকাল ১১:০০টা থেকে ১২:০০টার মধ্যে অভিভাবকগণ প্রতিষ্ঠান প্রধানের সাথে সাক্ষাৎ করতে পারবেন। অনলাইন আবেদনের পর প্রাপ্ত ট্র্যাকিং আইডি দিয়ে অবস্থান যাচাই করা যায়।',
                    'Guardians may meet the Head of Institution every Thursday from 11:00 AM to 12:00 PM. Submitted online applications can be tracked directly with your tracking ID.',
                    'يمكن لأولياء الأمور لقاء رئيس المؤسسة كل يوم خميس من الساعة ١١:٠٠ صباحاً حتى ١٢:٠٠ ظهراً. كما يمكن متابعة طلبات القبول عبر رمز المتابعة.'
                  )}
                </p>
                <div className="p-4 bg-[var(--theme-surface)] border border-[var(--theme-border)] card-radius space-y-2 text-xs">
                  <div className="flex items-center gap-2 font-semibold text-[var(--theme-primary)]">
                    <Clock className="w-4 h-4 text-[var(--theme-secondary)] shrink-0" />
                    <span>{getSettingsText(settings, 'officeHours', locale)}</span>
                  </div>
                  <div className="flex items-center gap-2 tabular-nums-mono text-[var(--theme-text)]" dir="ltr">
                    <Phone className="w-4 h-4 text-[var(--theme-secondary)] shrink-0" />
                    <span>
                      {[settings?.phone, ...(settings?.secondaryPhones || [])].filter(Boolean).join(' · ')}
                    </span>
                  </div>
                </div>
              </div>

              <Link
                to={hrefWithLocale('/admissions', locale)}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-[var(--theme-primary)] text-white text-xs sm:text-sm font-semibold btn-radius hover:bg-[var(--theme-secondary)] transition-colors"
              >
                <span>{t.admissions.trackTitle}</span>
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // 2. STATISTICS / PILLARS BLOCK
  if (section.blockType === 'statistics') {
    const items =
      ((c.stats || c.items) as {
        number?: string;
        value?: string;
        label?: string;
        title?: string;
        description?: string;
        detail?: string;
      }[]) || [];
    return (
      <section ref={rootRef} className={`${bgClass} border-b border-[var(--theme-border)] py-14 lg:py-16`}>
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 space-y-8">
          <div className="max-w-3xl space-y-2">
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[var(--theme-primary)]">
              {getLocalizedText(section.title, locale)}
            </h2>
            {getLocalizedText(section.subtitle, locale) && (
              <p className="text-sm sm:text-base text-[var(--theme-muted)]">{getLocalizedText(section.subtitle, locale)}</p>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {items.map((item, idx) => (
              <div
                key={idx}
                className="interactive-card p-6 border border-[var(--theme-border)] bg-[var(--theme-surface)] text-[var(--theme-text)] card-radius space-y-2"
              >
                <span className="tabular-nums-mono text-xl sm:text-2xl font-bold text-[var(--theme-primary)] block">
                  {item.number || item.value}
                </span>
                <h3 className="font-semibold text-base">{item.title || item.label}</h3>
                {(item.description || item.detail) && (
                  <p className="text-xs sm:text-sm text-[var(--theme-muted)] leading-relaxed">
                    {item.description || item.detail}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  // 3. PROFILE STATEMENT / EDITORIAL LEADERSHIP BLOCK
  if (section.blockType === 'profile_statement') {
    const profileKey = String(c.profileKey || '');
    const linkedProfile = profileKey ? publicData?.profilesByKey?.[profileKey] : undefined;
    const { data: profData, isTranslated: profTranslated } = getProfileContent(linkedProfile, locale);
    const pData = linkedProfile ? profData : c;

    const speakerName = String(
      pData.speakerName || getLocalizedText(linkedProfile?.subtitle, locale).split('·')[0]?.trim() || c.speakerName || ''
    );
    const designation = String(
      pData.designation ||
      (Array.isArray(pData.signatureLines) ? (pData.signatureLines as string[]).slice(-2).join(' · ') : '') ||
      c.designation ||
      ''
    );
    const paragraphs = Array.isArray(pData.paragraphs)
      ? (pData.paragraphs as string[])
      : Array.isArray(c.paragraphs)
        ? (c.paragraphs as string[])
        : [];
    const closingQuote = String(pData.bottomQuote || pData.closingQuote || c.closingQuote || '');
    const portrait = section.imageUrl || linkedProfile?.portraitUrl;

    return (
      <section ref={rootRef} className={`${bgClass} border-b border-[var(--theme-border)] py-14 lg:py-20`}>
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className={portrait ? 'lg:col-span-8 space-y-5' : 'lg:col-span-12 space-y-5 max-w-4xl'}>
            <div className="space-y-2 border-b border-[var(--theme-border)] pb-4">
              <p className="text-xs font-semibold uppercase tracking-widest text-[var(--theme-secondary)]">
                {getLocalizedText(section.subtitle, locale)}
              </p>
              <h2 className="font-editorial text-2xl sm:text-4xl font-semibold text-[var(--theme-primary)]">
                {getLocalizedText(section.title, locale)}
              </h2>
              {(speakerName || designation) && (
                <div className="pt-1">
                  {speakerName && <p className="font-semibold text-base">{speakerName}</p>}
                  {designation && <p className="text-xs text-[var(--theme-muted)]">{designation}</p>}
                </div>
              )}
            </div>

            <div className="space-y-4 text-sm sm:text-base leading-relaxed" dir={locale === 'ar' && !profTranslated ? 'ltr' : undefined}>
              {paragraphs.map((para, i) => (
                <p key={i} className={i === 0 ? 'editorial-dropcap' : ''}>{para}</p>
              ))}
            </div>

            {closingQuote && (
              <blockquote className="p-5 border border-[var(--theme-accent)]/45 bg-[var(--theme-surface)] text-sm font-medium italic text-[var(--theme-primary)] card-radius">
                {closingQuote}
              </blockquote>
            )}

            {section.ctaPrimary && (
              <div className="pt-2">
                <Link
                  to={hrefWithLocale(section.ctaPrimary.href, locale)}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--theme-secondary)] hover:text-[var(--theme-primary)] hover:underline"
                >
                  <span>{getLocalizedText(section.ctaPrimary.label, locale, t.common.readMore)}</span>
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </Link>
              </div>
            )}
          </div>

          {portrait && (
            <div className="lg:col-span-4">
              <div className="border border-[var(--theme-border)] p-2 bg-[var(--theme-surface)] card-radius">
                <EditorialImage src={portrait} alt={speakerName || getLocalizedText(section.title, locale)} aspectClass="aspect-[3/4]" />
              </div>
            </div>
          )}
        </div>
      </section>
    );
  }

  // 4. MANAGEMENT DIRECTORY BLOCK
  if (section.blockType === 'management_directory') {
    const members = publicData?.managementMembers || [];
    const filterBoard = String(c.boardType || 'both');
    const central = members.filter((m) => m.boardType === 'central_board');
    const committee = members.filter((m) => m.boardType === 'managing_committee');

    const renderTable = (rows: typeof members, heading: string) => (
      <div className="space-y-3">
        <h3 className="font-editorial text-xl sm:text-2xl font-semibold text-[var(--theme-primary)]">
          {heading}
        </h3>
        <div className="overflow-x-auto border border-[var(--theme-border)] bg-[var(--theme-surface)] card-radius">
          <table className="w-full text-start border-collapse text-sm">
            <thead className="bg-[var(--theme-sage)]/55 border-b border-[var(--theme-border)] text-xs uppercase tracking-wider text-[var(--theme-primary)]">
              <tr>
                <th className="py-3 px-4 w-16">{t.common.serial}</th>
                <th className="py-3 px-4">{t.common.name}</th>
                <th className="py-3 px-4">{t.common.designation}</th>
                <th className="py-3 px-4 w-44">{t.common.mobile}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--theme-border)]">
              {rows.map((m) => (
                <tr key={m.id} className="hover:bg-[var(--theme-canvas)]/75 transition-colors">
                  <td className="py-3 px-4 tabular-nums-mono font-semibold text-[var(--theme-primary)]">
                    {getLocalizedText(m.serial, locale, formatLocalizedNumber(m.serial.en, locale))}
                  </td>
                  <td className="py-3 px-4 font-medium">
                    <span>{getLocalizedText(m.name, locale)}</span>
                    {m.hasDiscrepancy && (
                      <span
                        title={m.verificationNote || t.home.verificationBanner}
                        className="ms-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--theme-highlight)]"
                      >
                        <AlertTriangle className="w-3 h-3" />
                        {l3(locale, 'যাচাইযোগ্য', 'Verify', 'قيد التحقق')}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-[var(--theme-muted)]">{getLocalizedText(m.designation, locale)}</td>
                  <td className="py-3 px-4 tabular-nums-mono" dir="ltr">
                    {getLocalizedText(m.phone, locale) !== '—' ? (
                      <a href={`tel:${m.phone.en.replace(/[^+\d]/g, '')}`} className="hover:text-[var(--theme-secondary)]">
                        {getLocalizedText(m.phone, locale)}
                      </a>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );

    return (
      <section ref={rootRef} className={`${bgClass} border-b border-[var(--theme-border)] py-14 lg:py-18`}>
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 space-y-8">
          <div className="max-w-3xl space-y-2">
            <h2 className="font-editorial text-2xl sm:text-4xl font-semibold text-[var(--theme-primary)]">
              {getLocalizedText(section.title, locale, t.nav.management)}
            </h2>
            <p className="text-sm sm:text-base text-[var(--theme-muted)]">{getLocalizedText(section.subtitle, locale)}</p>
          </div>
          {(filterBoard === 'both' || filterBoard === 'central_board') &&
            renderTable(central, l3(locale, 'কেন্দ্রীয় পরিচালনা পর্ষদ (সদস্য ০১–০৯)', 'Central Management Board (Members 01–09)', 'مجلس الإدارة المركزي (الأعضاء ١–٩)'))}
          {(filterBoard === 'both' || filterBoard === 'managing_committee') &&
            renderTable(committee, l3(locale, 'ম্যানেজিং কমিটি (সদস্য ০১–১০)', 'Managing Committee (Members 01–10)', 'لجنة الإدارة (الأعضاء ١–١٠)'))}
        </div>
      </section>
    );
  }

  // 5. TEACHERS DIRECTORY BLOCK
  if (section.blockType === 'teachers_directory') {
    const teachers = publicData?.teachers || [];
    const filtered = teachers.filter((tch) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        tch.name.bn.toLowerCase().includes(q) ||
        tch.name.en.toLowerCase().includes(q) ||
        (tch.name.ar || '').toLowerCase().includes(q) ||
        tch.designation.bn.toLowerCase().includes(q) ||
        tch.designation.en.toLowerCase().includes(q) ||
        tch.qualifications.bn.toLowerCase().includes(q) ||
        tch.qualifications.en.toLowerCase().includes(q)
      );
    });

    return (
      <section ref={rootRef} className={`${bgClass} border-b border-[var(--theme-border)] py-14 lg:py-18`}>
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <h2 className="font-editorial text-2xl sm:text-4xl font-semibold text-[var(--theme-primary)]">
                {getLocalizedText(section.title, locale, t.nav.teachers)}
              </h2>
              <p className="text-sm text-[var(--theme-muted)]">{getLocalizedText(section.subtitle, locale)}</p>
            </div>
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-[var(--theme-muted)] absolute start-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.common.search}
                className="w-full ps-9 pe-3 py-2 border border-[var(--theme-border)] bg-[var(--theme-surface)] text-sm btn-radius focus:outline-none focus:border-[var(--theme-secondary)]"
              />
            </div>
          </div>

          <div className="overflow-x-auto border border-[var(--theme-border)] bg-[var(--theme-surface)] card-radius">
            <table className="w-full text-start border-collapse text-sm">
              <thead className="bg-[var(--theme-sage)]/55 border-b border-[var(--theme-border)] text-xs uppercase tracking-wider text-[var(--theme-primary)]">
                <tr>
                  <th className="py-3 px-4 w-16">{t.common.serial}</th>
                  <th className="py-3 px-4">{t.common.name}</th>
                  <th className="py-3 px-4">{t.common.designation}</th>
                  <th className="py-3 px-4">{t.common.qualification}</th>
                  <th className="py-3 px-4 w-44">{t.common.mobile}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--theme-border)]">
                {filtered.map((tch) => (
                  <tr key={tch.id} className="hover:bg-[var(--theme-canvas)]/75 transition-colors">
                    <td className="py-3 px-4 tabular-nums-mono font-semibold text-[var(--theme-primary)]">
                      {getLocalizedText(tch.serial, locale, formatLocalizedNumber(tch.serial.en, locale))}
                    </td>
                    <td className="py-3 px-4 font-medium">
                      <span>{getLocalizedText(tch.name, locale)}</span>
                      {tch.hasDiscrepancy && (
                        <span
                          title={tch.verificationNote || t.home.verificationBanner}
                          className="ms-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--theme-highlight)]"
                        >
                          <AlertTriangle className="w-3 h-3" />
                          {l3(locale, 'যাচাইযোগ্য', 'Verify', 'قيد التحقق')}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">{getLocalizedText(tch.designation, locale)}</td>
                    <td className="py-3 px-4 text-[var(--theme-muted)]">{getLocalizedText(tch.qualifications, locale)}</td>
                    <td className="py-3 px-4 tabular-nums-mono" dir="ltr">
                      <a
                        href={`tel:${tch.phone.en.replace(/[^+\d]/g, '')}`}
                        className="inline-flex items-center gap-1.5 hover:text-[var(--theme-secondary)]"
                      >
                        <Phone className="w-3.5 h-3.5 text-[var(--theme-secondary)]" />
                        <span>{getLocalizedText(tch.phone, locale)}</span>
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    );
  }

  // 6. DATA TABLE BLOCK
  if (section.blockType === 'data_table') {
    const profileKey = String(c.profileKey || 'marks_distribution');
    const profile = publicData?.profilesByKey?.[profileKey];
    const { data: pData } = getProfileContent(profile, locale);
    const rows = (pData.rows as { component?: string; marks?: string; description?: string; grade?: string; range?: string }[]) || [];
    const formulaText = String(pData.formulaSummary || '');
    const gradingNotes = (pData.gradingScale as string[]) || [];
    const attendanceBonus = String(pData.attendanceBonus || '');

    return (
      <section ref={rootRef} className={`${bgClass} border-b border-[var(--theme-border)] py-14 lg:py-16`}>
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 space-y-6">
          <div className="max-w-3xl space-y-2">
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[var(--theme-primary)]">
              {getLocalizedText(section.title, locale, t.nav.marksDistribution)}
            </h2>
            <p className="text-sm text-[var(--theme-muted)]">{getLocalizedText(section.subtitle, locale)}</p>
          </div>
          {formulaText && (
            <div className="p-4 border border-[var(--theme-secondary)]/30 bg-[var(--theme-sage)]/55 text-sm font-medium card-radius">
              {formulaText}
            </div>
          )}
          {rows.length > 0 && (
            <div className="overflow-x-auto border border-[var(--theme-border)] bg-[var(--theme-surface)] card-radius">
              <table className="w-full text-start border-collapse text-sm">
                <thead className="bg-[var(--theme-sage)]/55 border-b border-[var(--theme-border)] text-xs uppercase tracking-wider text-[var(--theme-primary)]">
                  <tr>
                    <th className="py-3 px-4">{l3(locale, 'পরীক্ষার অংশ', 'Assessment Component', 'عنصر التقييم')}</th>
                    <th className="py-3 px-4 w-44">{l3(locale, 'নম্বর / মান', 'Weight / Marks', 'الدرجة')}</th>
                    <th className="py-3 px-4">{l3(locale, 'বিবরণ', 'Details', 'التفاصيل')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--theme-border)]">
                  {rows.map((r, i) => (
                    <tr key={i} className="hover:bg-[var(--theme-canvas)]/70 transition-colors">
                      <td className="py-3 px-4 font-semibold">{r.component || r.grade}</td>
                      <td className="py-3 px-4 tabular-nums-mono text-[var(--theme-primary)] font-semibold">
                        {r.marks || r.range}
                      </td>
                      <td className="py-3 px-4 text-[var(--theme-muted)]">{r.description || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {gradingNotes.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {gradingNotes.map((g, idx) => (
                <div key={idx} className="p-3.5 border border-[var(--theme-border)] bg-[var(--theme-surface)] text-sm font-medium card-radius">
                  {g}
                </div>
              ))}
            </div>
          )}
          {attendanceBonus && (
            <p className="p-4 border border-[var(--theme-accent)]/45 bg-[var(--theme-surface)] text-xs sm:text-sm text-[var(--theme-muted)] card-radius">
              {attendanceBonus}
            </p>
          )}
        </div>
      </section>
    );
  }

  // 7. ANNOUNCEMENTS & NOTICES BLOCK (WITH FILTER TABS & QUICK PREVIEW MODAL)
  if (section.blockType === 'announcements_notices') {
    const allNotices = publicData?.notices || [];
    const filteredNotices = allNotices
      .filter((n) => noticeFilter === 'all' || n.category === noticeFilter)
      .slice(0, 6);
    const news = (publicData?.news || []).slice(0, 3);

    return (
      <section ref={rootRef} className={`${bgClass} border-b border-[var(--theme-border)] py-14 lg:py-18`}>
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--theme-border)] pb-3">
              <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[var(--theme-primary)]">
                {t.home.noticeBoard}
              </h2>
              <Link to={`/${locale}/notices`} className="text-xs font-semibold text-[var(--theme-secondary)] hover:underline">
                {t.home.allNotices} →
              </Link>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(['all', 'urgent', 'admission', 'exam', 'academic'] as const).map((cat) => {
                const active = noticeFilter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setNoticeFilter(cat)}
                    className={`px-3 py-1 text-xs font-semibold border btn-radius transition-colors cursor-pointer ${active
                      ? 'bg-[var(--theme-primary)] text-white border-[var(--theme-primary)]'
                      : 'border-[var(--theme-border)] bg-[var(--theme-surface)] text-[var(--theme-muted)] hover:border-[var(--theme-secondary)] hover:text-[var(--theme-primary)]'
                      }`}
                  >
                    {cat === 'all' ? l3(locale, 'সকল', 'All', 'الكل') : t.noticeCategories[cat]}
                  </button>
                );
              })}
            </div>

            <div className="space-y-3">
              {filteredNotices.length === 0 ? (
                <div className="p-6 border border-[var(--theme-border)] bg-[var(--theme-surface)] card-radius text-xs text-[var(--theme-muted)] text-center">
                  {t.common.noItems}
                </div>
              ) : (
                filteredNotices.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => setActiveNoticeModal(n)}
                    className={`w-full text-start interactive-card p-4 border card-radius cursor-pointer block ${n.isImportantHighlight
                      ? 'border-[var(--theme-highlight)]/45 bg-[var(--theme-surface)]'
                      : 'border-[var(--theme-border)] bg-[var(--theme-surface)] hover:border-[var(--theme-secondary)]'
                      }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                      <span
                        className={`font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 ${n.isImportantHighlight || n.category === 'urgent'
                          ? 'text-[var(--theme-highlight)]'
                          : 'text-[var(--theme-secondary)]'
                          }`}
                      >
                        {n.isPinned && <Pin className="w-3 h-3" />}
                        {t.noticeCategories[n.category] || n.category}
                      </span>
                      <span className="text-[var(--theme-muted)] tabular-nums-mono">
                        {formatLocalizedDate(n.publishedAt, locale)}
                      </span>
                    </div>
                    <h3 className="font-semibold text-sm sm:text-base text-[var(--theme-primary)]">{getLocalizedText(n.title, locale)}</h3>
                    <p className="text-xs sm:text-sm text-[var(--theme-muted)] mt-1 line-clamp-2">{getLocalizedText(n.body, locale)}</p>
                  </button>
                ))
              )}
            </div>
          </div>

          <div className="lg:col-span-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[var(--theme-border)] pb-3">
              <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[var(--theme-primary)]">
                {getLocalizedText(section.title, locale, t.nav.news)}
              </h2>
              <Link to={`/${locale}/news`} className="text-xs font-semibold text-[var(--theme-secondary)] hover:underline">
                {t.home.allNews} →
              </Link>
            </div>
            <div className="space-y-4">
              {news.map((item) => (
                <Link
                  key={item.id}
                  to={`/${locale}/news/${item.slug}`}
                  className="group interactive-card grid grid-cols-12 gap-4 p-4 border border-[var(--theme-border)] bg-[var(--theme-surface)] hover:border-[var(--theme-secondary)] card-radius"
                >
                  <div className="col-span-4">
                    <EditorialImage
                      src={item.imageUrl}
                      alt={getLocalizedText(item.title, locale)}
                      aspectClass="aspect-[4/3]"
                    />
                  </div>
                  <div className="col-span-8 flex flex-col justify-between py-0.5">
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--theme-secondary)]">
                        {getLocalizedText(item.category, locale)}
                      </span>
                      <h3 className="font-semibold text-sm sm:text-base text-[var(--theme-primary)] group-hover:text-[var(--theme-secondary)] transition-colors line-clamp-2 mt-0.5">
                        {getLocalizedText(item.title, locale)}
                      </h3>
                    </div>
                    <div className="flex items-center justify-between text-xs text-[var(--theme-muted)]">
                      <span>{formatLocalizedDate(item.publishedAt, locale)}</span>
                      <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 rtl:rotate-180 transition-all text-[var(--theme-secondary)]" />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>

        <AnimatePresence>
          {activeNoticeModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setActiveNoticeModal(null)}
              className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 8 }}
                transition={{ duration: 0.18 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-2xl bg-[var(--theme-canvas)] text-[var(--theme-text)] border border-[var(--theme-border)] card-radius shadow-2xl overflow-hidden"
              >
                <div className="px-6 py-4 bg-[var(--theme-primary)] text-white flex items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <span className="text-[11px] font-semibold uppercase tracking-widest text-[var(--theme-accent)]">
                      {t.noticeCategories[activeNoticeModal.category] || activeNoticeModal.category} ·{' '}
                      {formatLocalizedDate(activeNoticeModal.publishedAt, locale)}
                    </span>
                    <h3 className="font-editorial text-xl font-semibold text-white">
                      {getLocalizedText(activeNoticeModal.title, locale)}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveNoticeModal(null)}
                    aria-label={t.nav.close}
                    className="p-1.5 text-white/80 hover:text-white cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="p-6 space-y-5">
                  <p className="text-sm sm:text-base leading-relaxed whitespace-pre-line">
                    {getLocalizedText(activeNoticeModal.body, locale)}
                  </p>
                  <div className="pt-3 border-t border-[var(--theme-border)] flex flex-wrap items-center justify-between gap-3">
                    <Link
                      to={`/${locale}/notices`}
                      onClick={() => setActiveNoticeModal(null)}
                      className="text-xs font-semibold text-[var(--theme-secondary)] hover:underline"
                    >
                      {t.home.allNotices} →
                    </Link>
                    <button
                      type="button"
                      onClick={() => setActiveNoticeModal(null)}
                      className="px-4 py-2 bg-[var(--theme-primary)] text-white text-xs font-semibold btn-radius cursor-pointer"
                    >
                      {t.nav.close}
                    </button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    );
  }

  // 8. EVENTS LIST BLOCK
  if (section.blockType === 'events_list') {
    const events = (publicData?.events || []).slice(0, 3);
    return (
      <section ref={rootRef} className={`${bgClass} border-b border-[var(--theme-border)] py-14 lg:py-16`}>
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[var(--theme-primary)]">
                {getLocalizedText(section.title, locale, t.nav.events)}
              </h2>
              <p className="text-sm text-[var(--theme-muted)]">{getLocalizedText(section.subtitle, locale)}</p>
            </div>
            <Link to={`/${locale}/events`} className="text-xs font-semibold text-[var(--theme-secondary)] hover:underline">
              {t.home.allEvents} →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {events.map((evt) => (
              <Link
                key={evt.id}
                to={`/${locale}/events/${evt.slug}`}
                className="group interactive-card border border-[var(--theme-border)] bg-[var(--theme-surface)] overflow-hidden hover:border-[var(--theme-secondary)] card-radius flex flex-col"
              >
                <EditorialImage
                  src={evt.imageUrl}
                  alt={getLocalizedText(evt.title, locale)}
                  aspectClass="aspect-[16/10]"
                />
                <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-[var(--theme-muted)]">
                      <span className="inline-flex items-center gap-1 tabular-nums-mono">
                        <Calendar className="w-3.5 h-3.5 text-[var(--theme-secondary)]" />
                        {formatLocalizedDate(evt.eventDate, locale)}
                      </span>
                      <span className="font-medium text-[var(--theme-highlight)]">
                        {evt.eventStatus === 'upcoming' ? t.common.upcoming : t.common.past}
                      </span>
                    </div>
                    <h3 className="font-semibold text-base text-[var(--theme-primary)] group-hover:text-[var(--theme-secondary)] transition-colors">
                      {getLocalizedText(evt.title, locale)}
                    </h3>
                    <p className="text-xs text-[var(--theme-muted)] line-clamp-2">{getLocalizedText(evt.summary, locale)}</p>
                  </div>
                  <p className="text-xs text-[var(--theme-muted)] flex items-center gap-1.5 pt-2 border-t border-[var(--theme-border)]">
                    <MapPin className="w-3.5 h-3.5 text-[var(--theme-secondary)]" />
                    <span>{getLocalizedText(evt.location, locale)}</span>
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    );
  }

  // 9. DOWNLOADABLE DOCUMENTS BLOCK
  if (section.blockType === 'downloadable_documents') {
    const docs = publicData?.documents || [];
    return (
      <section ref={rootRef} className={`${bgClass} border-b border-[var(--theme-border)] py-14 lg:py-16`}>
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[var(--theme-primary)]">
                {getLocalizedText(section.title, locale, t.nav.downloads)}
              </h2>
              <p className="text-sm text-[var(--theme-muted)]">{getLocalizedText(section.subtitle, locale)}</p>
            </div>
            <Link to={`/${locale}/downloads`} className="text-xs font-semibold text-[var(--theme-secondary)] hover:underline">
              {l3(locale, 'সকল ডকুমেন্ট', 'All Documents', 'جميع المستندات')} →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {docs.map((doc) => (
              <div
                key={doc.id}
                className="interactive-card p-5 border border-[var(--theme-border)] bg-[var(--theme-surface)] card-radius flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-[var(--theme-muted)]">
                    <span className="inline-flex items-center gap-1 font-semibold text-[var(--theme-secondary)] uppercase">
                      <FileText className="w-3.5 h-3.5" />
                      {doc.category}
                    </span>
                    <span className="tabular-nums-mono">{doc.sizeLabel}</span>
                  </div>
                  <h3 className="font-semibold text-base text-[var(--theme-primary)]">{getLocalizedText(doc.title, locale)}</h3>
                  <p className="text-xs text-[var(--theme-muted)] leading-relaxed">{getLocalizedText(doc.description, locale)}</p>
                </div>
                <a
                  href={`/api/public/documents/${doc.id}/export`}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 border border-[var(--theme-secondary)] text-[var(--theme-secondary)] hover:bg-[var(--theme-secondary)] hover:text-white transition-colors text-xs font-semibold btn-radius"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{t.common.download}</span>
                  {doc.downloadCount > 0 && (
                    <span className="tabular-nums-mono opacity-75">
                      ({formatLocalizedNumber(doc.downloadCount, locale)})
                    </span>
                  )}
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  // 10. IMAGE GALLERY BLOCK
  if (section.blockType === 'image_gallery') {
    const photos = (publicData?.gallery || []).slice(0, 4);
    return (
      <section ref={rootRef} className={`${bgClass} border-b border-[var(--theme-border)] py-14 lg:py-16`}>
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[var(--theme-primary)]">
                {getLocalizedText(section.title, locale, t.nav.gallery)}
              </h2>
              <p className="text-sm text-[var(--theme-muted)]">{getLocalizedText(section.subtitle, locale)}</p>
            </div>
            <Link to={`/${locale}/gallery`} className="text-xs font-semibold text-[var(--theme-secondary)] hover:underline">
              {t.home.viewGallery} →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {photos.map((g) => (
              <Link
                key={g.id}
                to={`/${locale}/gallery`}
                className="group interactive-card border border-[var(--theme-border)] bg-[var(--theme-canvas)] overflow-hidden card-radius flex flex-col"
              >
                <EditorialImage
                  src={g.imageUrl}
                  alt={getLocalizedText(g.title, locale)}
                  aspectClass="aspect-[4/3]"
                  placeholderHint={l3(locale, 'অফিসিয়াল ছবি আপলোডযোগ্য', 'Upload official photo', 'صورة قابلة للرفع من لوحة الإدارة')}
                />
                <figcaption className="p-4 space-y-1">
                  <p className="font-semibold text-sm text-[var(--theme-primary)] group-hover:text-[var(--theme-secondary)] transition-colors">
                    {getLocalizedText(g.title, locale)}
                  </p>
                  <p className="text-xs text-[var(--theme-muted)] leading-relaxed">{getLocalizedText(g.caption, locale)}</p>
                </figcaption>
              </Link>
            ))}
          </div>
        </div>
      </section>
    );
  }

  // 11. FAQ ACCORDION BLOCK
  if (section.blockType === 'faq_accordion') {
    const items = (c.items as { question?: string; title?: string; answer?: string; body?: string }[]) || [];
    return (
      <section ref={rootRef} className={`${bgClass} border-b border-[var(--theme-border)] py-14 lg:py-16`}>
        <div className="max-w-[1000px] mx-auto px-4 sm:px-6 space-y-6">
          <div className="space-y-2">
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[var(--theme-primary)]">
              {getLocalizedText(section.title, locale)}
            </h2>
            <p className="text-sm text-[var(--theme-muted)]">{getLocalizedText(section.subtitle, locale)}</p>
          </div>
          <div className="divide-y divide-[var(--theme-border)] border border-[var(--theme-border)] bg-[var(--theme-surface)] card-radius overflow-hidden">
            {items.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={idx}>
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-start font-semibold text-sm sm:text-base hover:bg-[var(--theme-canvas)]/70 transition-colors cursor-pointer"
                  >
                    <span>{item.question || item.title}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 text-[var(--theme-secondary)] transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="px-5 pb-4 text-sm text-[var(--theme-muted)] leading-relaxed whitespace-pre-line">
                          {item.answer || item.body}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  // 12. SACRED QUOTES & TESTIMONIALS BLOCK
  if (section.blockType === 'sacred_quotes_testimonials') {
    const quotes = (c.quotes as { text?: string; source?: string; arabic?: string }[]) || [];
    return (
      <section ref={rootRef} className={`${bgClass} border-b border-[var(--theme-border)] py-14 lg:py-16`}>
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-7 text-center">
          <div className="space-y-1.5">
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[var(--theme-primary)]">
              {getLocalizedText(section.title, locale)}
            </h2>
            {getLocalizedText(section.subtitle, locale) && (
              <p className="text-sm text-[var(--theme-muted)]">{getLocalizedText(section.subtitle, locale)}</p>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-start">
            {quotes.map((q, idx) => (
              <blockquote
                key={idx}
                className="interactive-card p-6 border border-[var(--theme-border)] border-t-2 border-t-[var(--theme-accent)] bg-[var(--theme-surface)] card-radius flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  {q.arabic && (
                    <p className="font-arabic text-xl text-[var(--theme-primary)]" dir="rtl">
                      {q.arabic}
                    </p>
                  )}
                  <p className="text-sm sm:text-base leading-relaxed font-medium text-[var(--theme-text)]">{q.text}</p>
                </div>
                {q.source && (
                  <footer className="text-xs text-[var(--theme-secondary)] font-semibold pt-2 border-t border-[var(--theme-border)]">
                    — {q.source}
                  </footer>
                )}
              </blockquote>
            ))}
          </div>
        </div>
      </section>
    );
  }

  // 13. VIDEO EMBED BLOCK
  if (section.blockType === 'video_embed') {
    const embedUrl = String(c.embedUrl || '');
    return (
      <section ref={rootRef} className={`${bgClass} border-b border-[var(--theme-border)] py-14 lg:py-16`}>
        <div className="max-w-[1000px] mx-auto px-4 sm:px-6 space-y-6">
          <div className="space-y-1.5">
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[var(--theme-primary)]">
              {getLocalizedText(section.title, locale)}
            </h2>
            <p className="text-sm text-[var(--theme-muted)]">{getLocalizedText(section.subtitle, locale)}</p>
          </div>
          {embedUrl ? (
            <div className="aspect-video border border-[var(--theme-border)] overflow-hidden card-radius bg-black">
              <iframe
                src={embedUrl}
                title={getLocalizedText(section.title, locale)}
                className="w-full h-full"
                allowFullScreen
              />
            </div>
          ) : (
            <div className="p-8 border border-[var(--theme-border)] bg-[var(--theme-surface)] text-center text-sm text-[var(--theme-muted)] card-radius">
              {l3(locale, 'ভিডিও লিংক অ্যাডমিন সিএমএস থেকে যুক্ত করুন।', 'Configure video embed URL in Admin CMS.', 'أضف رابط الفيديو من لوحة إدارة المحتوى.')}
            </div>
          )}
        </div>
      </section>
    );
  }

  // 14. CTA BANNER BLOCK
  if (section.blockType === 'cta') {
    const body = String(c.description || c.body || getLocalizedText(section.subtitle, locale) || '');
    return (
      <section ref={rootRef} className="bg-[var(--theme-primary)] text-white py-14 lg:py-18 relative overflow-hidden border-b border-[var(--theme-accent)]/35">
        <div className="islamic-lattice-subtle absolute inset-0 pointer-events-none" />
        <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <h2 className="font-editorial text-2xl sm:text-4xl font-semibold text-white">
              {getLocalizedText(section.title, locale, t.home.applyCta)}
            </h2>
            {body && <p className="text-sm sm:text-base text-white/90 leading-relaxed">{body}</p>}
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            {section.ctaPrimary && (
              <Link
                to={hrefWithLocale(section.ctaPrimary.href, locale)}
                className="inline-flex items-center gap-2 px-6 py-3 bg-[var(--theme-secondary)] text-white border border-[var(--theme-accent)]/40 font-semibold text-sm btn-radius hover:bg-white hover:text-[var(--theme-primary)] transition-colors"
              >
                <span>{getLocalizedText(section.ctaPrimary.label, locale, t.home.applyCta)}</span>
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </Link>
            )}
            {section.ctaSecondary && (
              <Link
                to={hrefWithLocale(section.ctaSecondary.href, locale)}
                className="inline-flex items-center gap-2 px-6 py-3 border border-white/45 text-white font-semibold text-sm btn-radius hover:bg-white/10 transition-colors"
              >
                <span>{getLocalizedText(section.ctaSecondary.label, locale, t.nav.contact)}</span>
              </Link>
            )}
          </div>
        </div>
      </section>
    );
  }

  // 15. LEADERSHIP TRIPTYCH CUSTOM SECTION
  if (section.blockType === 'custom_section' && c.variant === 'leadership_triptych') {
    const cards = [
      {
        key: 'founder_message',
        href: '/about/founder',
        role: t.nav.founderMessage,
        profile: publicData?.profilesByKey?.founder_message,
      },
      {
        key: 'president_statement',
        href: '/about/president',
        role: t.nav.presidentMessage,
        profile: publicData?.profilesByKey?.president_statement,
      },
      {
        key: 'head_statement',
        href: '/about/head-of-institution',
        role: t.nav.principalMessage,
        profile: publicData?.profilesByKey?.head_statement,
      },
    ];
    const [leadCard, ...companionCards] = cards;
    const { data: leadData, isTranslated: leadTranslated } = getProfileContent(leadCard.profile, locale);
    const leadParas = Array.isArray(leadData.paragraphs) ? (leadData.paragraphs as string[]) : [];
    const leadEpigraph = String(leadData.poemEpigraph || '');

    return (
      <section ref={rootRef} className={`${bgClass} border-b border-[var(--theme-border)] py-14 lg:py-20`}>
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 space-y-8">
          <div className="max-w-3xl space-y-2">
            <h2 className="font-editorial text-2xl sm:text-4xl font-semibold text-[var(--theme-primary)]">
              {getLocalizedText(section.title, locale, l3(locale, 'নেতৃত্বের বাণী', 'Leadership Messages', 'كلمات القيادة'))}
            </h2>
            <p className="text-sm sm:text-base text-[var(--theme-muted)]">{getLocalizedText(section.subtitle, locale)}</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Lead Editorial Card: Founder's Message */}
            <article className="lg:col-span-6 interactive-card p-6 sm:p-8 border border-[var(--theme-border)] border-t-3 border-t-[var(--theme-accent)] bg-[var(--theme-surface)] card-radius flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-widest text-[var(--theme-highlight)]">
                  {leadCard.role}
                </p>
                <h3 className="font-editorial text-2xl font-semibold leading-snug text-[var(--theme-primary)]">
                  {getLocalizedText(leadCard.profile?.subtitle, locale, leadCard.role)}
                </h3>
                {leadEpigraph && (
                  <p className="p-3 bg-[var(--theme-sage)]/55 border border-[var(--theme-border)] font-editorial italic text-sm text-[var(--theme-primary)] card-radius line-clamp-2" dir={locale === 'ar' && !leadTranslated ? 'ltr' : undefined}>
                    {leadEpigraph}
                  </p>
                )}
                {leadParas[0] && (
                  <p className="text-xs sm:text-sm text-[var(--theme-muted)] leading-relaxed line-clamp-5" dir={locale === 'ar' && !leadTranslated ? 'ltr' : undefined}>
                    {leadParas[0]}
                  </p>
                )}
              </div>
              <Link
                to={hrefWithLocale(leadCard.href, locale)}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[var(--theme-secondary)] hover:text-[var(--theme-primary)] hover:underline pt-3 border-t border-[var(--theme-border)]"
              >
                <span>{t.common.readMore}</span>
                <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
              </Link>
            </article>

            {/* Companion Leadership Cards */}
            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-6">
              {companionCards.map((card) => {
                const { data, isTranslated } = getProfileContent(card.profile, locale);
                const paras = Array.isArray(data.paragraphs) ? (data.paragraphs as string[]) : [];
                return (
                  <article
                    key={card.key}
                    className="interactive-card p-6 border border-[var(--theme-border)] border-t-2 border-t-[var(--theme-secondary)] bg-[var(--theme-surface)] card-radius flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-widest text-[var(--theme-secondary)]">
                        {card.role}
                      </p>
                      <h3 className="font-editorial text-xl font-semibold leading-snug text-[var(--theme-primary)]">
                        {getLocalizedText(card.profile?.subtitle, locale, card.role)}
                      </h3>
                      {paras[0] && (
                        <p className="text-xs sm:text-sm text-[var(--theme-muted)] leading-relaxed line-clamp-3" dir={locale === 'ar' && !isTranslated ? 'ltr' : undefined}>
                          {paras[0]}
                        </p>
                      )}
                    </div>
                    <Link
                      to={hrefWithLocale(card.href, locale)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--theme-secondary)] hover:text-[var(--theme-primary)] hover:underline pt-2 border-t border-[var(--theme-border)]"
                    >
                      <span>{t.common.readMore}</span>
                      <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                    </Link>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    );
  }

  // 16. HANDBOOK LINKS CUSTOM SECTION
  if (section.blockType === 'custom_section' && c.variant === 'handbook_links') {
    const handbookLinks = [
      {
        title: t.nav.marksDistribution,
        desc: l3(locale, 'শ্রেণি অভীক্ষা ২৫ + ৭৫ = ১০০, অর্ধবার্ষিক ও বার্ষিক মূল্যায়ন।', 'Class assessment 25 + 75 = 100, Half-Yearly & Annual breakdown.', 'التقييم الصفي ٢٥ + ٧٥ = ١٠٠، والامتحانات النصفية والسنوية.'),
        href: '/academics/marks-distribution',
      },
      {
        title: t.nav.institutionalRules,
        desc: l3(locale, 'শিক্ষাবর্ষ, সময়সূচি, পোষাক, সমাবেশ ও শৃঙ্খলা নীতিমালা।', 'Academic calendar, shifts, uniforms, daily assembly & health.', 'التقويم الدراسي والفترات والزي الرسمي والانضباط اليومي.'),
        href: '/academics/rules',
      },
      {
        title: t.nav.guardianGuidelines,
        desc: l3(locale, 'বছরে ৩ বার সমাবেশ, বৃহস্পতিবার সাক্ষাৎ, টিফিন ও ১১টি নির্দেশনা।', 'Tri-annual assemblies, Thursday meetings, tiffin & 11 family steps.', 'اجتماعات أولياء الأمور، لقاء الخميس، وإرشادات الأسرة.'),
        href: '/campus-life/guardian-guidelines',
      },
      {
        title: t.nav.studentInstructions,
        desc: l3(locale, 'শিক্ষার্থীদের ১২টি নির্দেশনা ও শ্রেণিকক্ষের ১২টি আদব-শৃঙ্খলা।', '12 core student obligations and 12 classroom etiquette rules.', '١٢ توجيهاً للطلاب و١٢ قاعدة لآداب الفصل والانضباط.'),
        href: '/campus-life/student-instructions',
      },
    ];
    return (
      <section ref={rootRef} className="bg-[var(--theme-primary)] text-white border-b border-[var(--theme-accent)]/35 py-14 lg:py-16 relative overflow-hidden">
        <div className="islamic-lattice-subtle absolute inset-0 pointer-events-none" />
        <div className="relative max-w-[1320px] mx-auto px-4 sm:px-6 space-y-8">
          <div className="max-w-3xl space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[var(--theme-accent)]">
              <BookOpen className="w-4 h-4" />
              <span>{l3(locale, 'মাদ্রাসা ডায়েরী ও নীতিমালা', 'Institutional Handbook', 'دليل المدرسة واللوائح')}</span>
            </div>
            <h2 className="font-editorial text-2xl sm:text-4xl font-semibold text-white">
              {getLocalizedText(section.title, locale, l3(locale, 'প্রাতিষ্ঠানিক নির্দেশিকা', 'Institutional Guidelines', 'الإرشادات المؤسسية'))}
            </h2>
            <p className="text-sm sm:text-base text-white/80">{getLocalizedText(section.subtitle, locale)}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {handbookLinks.map((hl) => (
              <Link
                key={hl.href}
                to={hrefWithLocale(hl.href, locale)}
                className="group p-5 border border-white/20 bg-white/8 hover:bg-white/14 transition-colors card-radius flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <h3 className="font-semibold text-base text-[var(--theme-accent)]">{hl.title}</h3>
                  <p className="text-xs text-white/85 leading-relaxed">{hl.desc}</p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                  <span>{t.common.readMore}</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 rtl:rotate-180 transition-transform" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    );
  }

  // GENERIC RICH TEXT / CUSTOM SECTION FALLBACK
  const paragraphs = Array.isArray(c.paragraphs)
    ? (c.paragraphs as string[])
    : typeof c.body === 'string'
      ? [c.body]
      : [];
  const htmlBody = typeof c.html === 'string' ? c.html : '';
  const listItems = Array.isArray(c.items) ? (c.items as string[]) : [];

  return (
    <section
      ref={rootRef}
      key={`${section.id}-${index}`}
      className={`${bgClass} border-b border-[var(--theme-border)] py-14 lg:py-16`}
    >
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className={section.imageUrl ? 'lg:col-span-7 space-y-5' : 'lg:col-span-12 max-w-4xl space-y-5'}>
          <div className="space-y-1.5">
            {getLocalizedText(section.subtitle, locale) && (
              <p className="text-xs font-semibold uppercase tracking-widest text-[var(--theme-secondary)]">
                {getLocalizedText(section.subtitle, locale)}
              </p>
            )}
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[var(--theme-primary)]">
              {getLocalizedText(section.title, locale)}
            </h2>
          </div>

          {paragraphs.map((p, idx) => (
            <p key={idx} className="text-sm sm:text-base leading-relaxed">
              {p}
            </p>
          ))}

          {listItems.length > 0 && (
            <ul className="space-y-2 text-sm sm:text-base list-disc ps-5">
              {listItems.map((li, i) => (
                <li key={i} className="leading-relaxed">
                  {typeof li === 'string' ? li : JSON.stringify(li)}
                </li>
              ))}
            </ul>
          )}

          {htmlBody && (
            <div
              className="prose prose-sm sm:prose-base max-w-none"
              dangerouslySetInnerHTML={{ __html: htmlBody }}
            />
          )}

          {(section.ctaPrimary || section.ctaSecondary) && (
            <div className="flex flex-wrap gap-3 pt-2">
              {section.ctaPrimary && (
                <Link
                  to={hrefWithLocale(section.ctaPrimary.href, locale)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[var(--theme-secondary)] text-white text-sm font-semibold btn-radius hover:bg-[var(--theme-primary)] transition-colors"
                >
                  <span>{getLocalizedText(section.ctaPrimary.label, locale, t.common.readMore)}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              )}
              {section.ctaSecondary && (
                <Link
                  to={hrefWithLocale(section.ctaSecondary.href, locale)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 border border-[var(--theme-border)] text-sm font-semibold btn-radius hover:border-[var(--theme-primary)]"
                >
                  <span>{getLocalizedText(section.ctaSecondary.label, locale, t.common.readMore)}</span>
                </Link>
              )}
            </div>
          )}
        </div>

        {section.imageUrl && (
          <div className="lg:col-span-5">
            <EditorialImage src={section.imageUrl} alt={getLocalizedText(section.title, locale)} aspectClass="aspect-[4/3]" />
          </div>
        )}
      </div>
    </section>
  );
}