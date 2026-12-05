import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUp } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { AR_SETTINGS_FALLBACK, getInstitutionName, getLocalizedText } from '../i18n/localize';
import type { Locale } from '../types';
import { Footer } from './Footer';
import { Header } from './Header';

const ROUTE_SEO_TITLE_MAP: Record<string, { bn: string; en: string; ar: string }> = {
  '': {
    bn: 'মাইজভাণ্ডার আহ্‌মদিয়া এমদাদীয়া মাদ্রাসা | গামরীতলা, ফটিকছড়ি, চট্টগ্রাম',
    en: 'Maizbhandar Ahmadia Emdadia Madrasah | Gamritala, Fatikchhari, Chattogram',
    ar: 'المدرسة الاحمدية الامدادية بمائجبهندار | غامريتالا، فاتيكشاري، شاتوغرام',
  },
  '/about': {
    bn: 'আমাদের সম্পর্কে',
    en: 'About Us',
    ar: 'عن المدرسة',
  },
  '/about/history': {
    bn: 'ইতিহাস ও ঐতিহ্য',
    en: 'History & Heritage',
    ar: 'التاريخ والتراث',
  },
  '/about/central-board': {
    bn: 'কেন্দ্রীয় পরিচালনা পর্ষদ',
    en: 'Central Management Board',
    ar: 'مجلس الإدارة المركزي',
  },
  '/about/managing-committee': {
    bn: 'ম্যানেজিং কমিটি',
    en: 'Managing Committee',
    ar: 'لجنة الإدارة',
  },
  '/about/management': {
    bn: 'পরিচালনা পর্ষদ ও কমিটি',
    en: 'Management Boards',
    ar: 'مجالس الإدارة واللجان',
  },
  '/about/founder': {
    bn: 'প্রতিষ্ঠাতার বাণী',
    en: "Founder's Message",
    ar: 'كلمة المؤسس',
  },
  '/about/president': {
    bn: 'সভাপতির বক্তব্য',
    en: "President's Statement",
    ar: 'بيان رئيس المجلس',
  },
  '/about/head-of-institution': {
    bn: 'প্রতিষ্ঠান প্রধানের বক্তব্য',
    en: "Head of Institution's Message",
    ar: 'كلمة مدير المدرسة',
  },
  '/academics': {
    bn: 'শিক্ষা ব্যবস্থা ও পাঠদান',
    en: 'Academic Overview',
    ar: 'النظام التعليمي والتدريس',
  },
  '/academics/programs': {
    bn: 'একাডেমিক বিভাগসমূহ',
    en: 'Academic Programs & Divisions',
    ar: 'الأقسام والمناهج الدراسية',
  },
  '/academics/teachers': {
    bn: 'শিক্ষকমণ্ডলী',
    en: 'Teachers & Staff Directory',
    ar: 'الهيئة التدريسية',
  },
  '/academics/marks-distribution': {
    bn: 'নম্বর বণ্টন ও মূল্যায়ন',
    en: 'Marks Distribution & Evaluation',
    ar: 'توزيع الدرجات والتقييم',
  },
  '/academics/rules': {
    bn: 'প্রতিষ্ঠান পরিচালনার নিয়মাবলী',
    en: 'Institutional Rules & Bylaws',
    ar: 'لوائح إدارة المؤسسة',
  },
  '/admissions': {
    bn: 'ভর্তি তথ্য ও অনলাইন আবেদন',
    en: 'Admissions & Status Tracker',
    ar: 'القبول ومتابعة الطلب',
  },
  '/admissions/rules': {
    bn: 'ভর্তি ও পরীক্ষার নিয়মাবলী',
    en: 'Admission & Examination Rules',
    ar: 'قواعد القبول والامتحانات',
  },
  '/admissions/apply': {
    bn: 'অনলাইন ভর্তি আবেদন',
    en: 'Online Admission Application',
    ar: 'التقديم الإلكتروني للقبول',
  },
  '/campus-life': {
    bn: 'ছাত্র-অভিভাবক ও পরিবেশ',
    en: 'Student & Parent Guidance',
    ar: 'شؤون الطلاب وأولياء الأمور',
  },
  '/campus-life/guardian-guidelines': {
    bn: 'অভিভাবকদের জ্ঞাতব্য',
    en: 'Guardian Guidelines',
    ar: 'إرشادات أولياء الأمور',
  },
  '/campus-life/student-instructions': {
    bn: 'ছাত্র-ছাত্রীদের প্রতি নির্দেশনা',
    en: 'Student Instructions',
    ar: 'توجيهات للطلاب والطالبات',
  },
  '/campus-life/classroom-discipline': {
    bn: 'শ্রেণিকক্ষে আদব ও শৃঙ্খলা',
    en: 'Classroom Discipline',
    ar: 'آداب الفصل والانضباط',
  },
  '/campus-life/parent-guidance': {
    bn: 'পিতা-মাতার প্রতি নির্দেশনা',
    en: 'Guidance for Parents',
    ar: 'إرشادات للوالدين',
  },
  '/notices': {
    bn: 'নোটিশ বোর্ড',
    en: 'Official Notices',
    ar: 'الإعلانات الرسمية',
  },
  '/events': {
    bn: 'অনুষ্ঠান ও কর্মসূচি',
    en: 'Institutional Events',
    ar: 'الفعاليات والأنشطة',
  },
  '/news': {
    bn: 'সংবাদ ও প্রতিবেদন',
    en: 'News & Reports',
    ar: 'الأخبار والتقارير',
  },
  '/gallery': {
    bn: 'ক্যাম্পাস গ্যালারি',
    en: 'Campus Photo Gallery',
    ar: 'معرض صور الحرم المدرسي',
  },
  '/downloads': {
    bn: 'ডাউনলোড কেন্দ্র',
    en: 'Downloads & Handbooks',
    ar: 'مركز التنزيلات والكتيبات',
  },
  '/contact': {
    bn: 'যোগাযোগ ও ক্যাম্পাস ঠিকানা',
    en: 'Contact & Campus Directory',
    ar: 'التواصل وعنوان المدرسة',
  },
  '/privacy-policy': {
    bn: 'গোপনীয়তা নীতি',
    en: 'Privacy Policy',
    ar: 'سياسة الخصوصية',
  },
};

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.content = content;
}

function upsertLink(selector: string, rel: string, href: string, hreflang?: string) {
  let el = document.querySelector<HTMLLinkElement>(selector);
  if (!el) {
    el = document.createElement('link');
    el.rel = rel;
    if (hreflang) el.hreflang = hreflang;
    document.head.appendChild(el);
  }
  el.href = href;
}

export function PublicLayout({ locale }: { locale: Locale }) {
  const { publicData } = useAppContext();
  const location = useLocation();
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setShowScrollTop(window.scrollY > 460);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';

    const settings = publicData?.settings;
    const instName = getInstitutionName(settings, locale);
    const origin = window.location.origin;
    const subPath = location.pathname.replace(/^\/(bn|en|ar)/, '') || '';
    const canonicalHref = `${origin}/${locale}${subPath}`;

    const routeSeo = ROUTE_SEO_TITLE_MAP[subPath];
    const baseSeoTitle = getLocalizedText(settings?.seoDefaults?.title, locale, AR_SETTINGS_FALLBACK.seoTitle);
    const pageTitle = routeSeo
      ? subPath === ''
        ? routeSeo[locale]
        : `${routeSeo[locale]} | ${instName}`
      : baseSeoTitle || instName;

    document.title = pageTitle;

    const desc =
      getLocalizedText(settings?.seoDefaults?.description, locale, AR_SETTINGS_FALLBACK.seoDescription) ||
      getLocalizedText(settings?.description, locale, AR_SETTINGS_FALLBACK.description);

    if (desc) {
      upsertMeta('name', 'description', desc);
      upsertMeta('property', 'og:description', desc);
      upsertMeta('name', 'twitter:description', desc);
    }

    upsertMeta('property', 'og:title', pageTitle);
    upsertMeta('property', 'og:url', canonicalHref);
    upsertMeta('property', 'og:type', 'website');
    upsertMeta(
      'property',
      'og:locale',
      locale === 'bn' ? 'bn_BD' : locale === 'ar' ? 'ar_SA' : 'en_US'
    );
    upsertMeta('name', 'twitter:title', pageTitle);
    if (settings?.seoDefaults?.ogImageUrl) {
      upsertMeta('property', 'og:image', settings.seoDefaults.ogImageUrl);
    }

    if (settings?.seoDefaults?.googleSiteVerification) {
      upsertMeta('name', 'google-site-verification', settings.seoDefaults.googleSiteVerification);
    }

    upsertLink('link[rel="canonical"]', 'canonical', canonicalHref);
    for (const altLocale of ['bn', 'en', 'ar'] as const) {
      upsertLink(
        `link[rel="alternate"][hreflang="${altLocale}"]`,
        'alternate',
        `${origin}/${altLocale}${subPath}`,
        altLocale
      );
    }
    upsertLink(
      'link[rel="alternate"][hreflang="x-default"]',
      'alternate',
      `${origin}/bn${subPath}`,
      'x-default'
    );

    // JSON-LD EducationalOrganization structured data using verified institutional details only
    const jsonLdId = 'maem-jsonld-org';
    let scriptEl = document.getElementById(jsonLdId) as HTMLScriptElement | null;
    if (!scriptEl) {
      scriptEl = document.createElement('script');
      scriptEl.id = jsonLdId;
      scriptEl.type = 'application/ld+json';
      document.head.appendChild(scriptEl);
    }
    const phones = [settings?.phone, ...(settings?.secondaryPhones || [])].filter(Boolean);
    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'EducationalOrganization',
      name: instName,
      alternateName: [
        settings?.institutionName?.bn,
        settings?.institutionName?.en,
        settings?.arabicName,
      ].filter(Boolean),
      url: canonicalHref,
      address: {
        '@type': 'PostalAddress',
        streetAddress: getLocalizedText(settings?.location, locale, AR_SETTINGS_FALLBACK.location),
        addressLocality: 'Fatikchhari',
        addressRegion: 'Chattogram',
        addressCountry: 'BD',
      },
      telephone: phones,
      ...(settings?.email ? { email: settings.email } : {}),
    };
    scriptEl.textContent = JSON.stringify(jsonLd);
  }, [locale, publicData, location.pathname]);

  return (
    <div dir={locale === 'ar' ? 'rtl' : 'ltr'} className="min-h-screen flex flex-col theme-canvas-bg">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:start-2 focus:z-[100] focus:px-4 focus:py-2 focus:bg-[var(--theme-primary)] focus:text-white btn-radius"
      >
        {locale === 'bn'
          ? 'মূল বিষয়বস্তুতে যান'
          : locale === 'ar'
          ? 'انتقل إلى المحتوى الرئيسي'
          : 'Skip to main content'}
      </a>
      <Header locale={locale} />
      <main id="main-content" className="flex-1">
        <Outlet />
      </main>
      <Footer locale={locale} />

      <AnimatePresence>
        {showScrollTop && (
          <motion.button
            type="button"
            initial={{ opacity: 0, scale: 0.9, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 8 }}
            transition={{ duration: 0.18 }}
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label={
              locale === 'bn' ? 'পৃষ্ঠার শুরুতে যান' : locale === 'ar' ? 'العودة إلى الأعلى' : 'Back to top'
            }
            className="fixed bottom-6 end-6 z-40 w-11 h-11 bg-[var(--theme-primary)] text-white border border-[var(--theme-accent)]/60 shadow-lg flex items-center justify-center hover:bg-[var(--theme-secondary)] transition-colors btn-radius cursor-pointer"
          >
            <ArrowUp className="w-4 h-4" />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
