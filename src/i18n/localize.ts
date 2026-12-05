import type { BilingualText, InstitutionalProfileModule, Locale, SectionData, SiteSettings } from '../types';
import { dictionary } from './dictionary';

const AR_ROUTE_LABELS: Record<string, string> = {
  '/': dictionary.ar.nav.home,
  '/about': dictionary.ar.nav.about,
  '/about/history': dictionary.ar.nav.aboutHistory,
  '/about/central-board': dictionary.ar.nav.centralBoard,
  '/about/managing-committee': dictionary.ar.nav.managingCommittee,
  '/about/management': dictionary.ar.nav.management,
  '/about/founder': dictionary.ar.nav.founderMessage,
  '/about/president': dictionary.ar.nav.presidentMessage,
  '/about/head-of-institution': dictionary.ar.nav.principalMessage,
  '/academics': dictionary.ar.nav.academics,
  '/academics/programs': dictionary.ar.nav.academicsPrograms,
  '/academics/teachers': dictionary.ar.nav.teachers,
  '/academics/marks-distribution': dictionary.ar.nav.marksDistribution,
  '/academics/rules': dictionary.ar.nav.institutionalRules,
  '/admissions': dictionary.ar.nav.admissions,
  '/admissions/rules': dictionary.ar.nav.admissionsInfo,
  '/admissions/apply': dictionary.ar.nav.admissionsApply,
  '/campus-life': dictionary.ar.nav.campusLife,
  '/campus-life/guardian-guidelines': dictionary.ar.nav.guardianGuidelines,
  '/campus-life/student-instructions': dictionary.ar.nav.studentInstructions,
  '/campus-life/classroom-discipline': dictionary.ar.nav.classroomDiscipline,
  '/campus-life/parent-guidance': dictionary.ar.nav.parentGuidance,
  '/notices': dictionary.ar.nav.notices,
  '/events': dictionary.ar.nav.events,
  '/news': dictionary.ar.nav.news,
  '/gallery': dictionary.ar.nav.gallery,
  '/downloads': dictionary.ar.nav.downloads,
  '/contact': dictionary.ar.nav.contact,
  '/privacy-policy': dictionary.ar.footer.privacy,
  '/portal': dictionary.ar.nav.portal,
};

export const AR_SETTINGS_FALLBACK = {
  location: 'غامريتالا، فاتيكشاري، شاتوغرام',
  address: 'المدرسة الأحمدية الإمدادية بمائجبهندار · غامريتالا، فاتيكشاري، شاتوغرام.',
  officeHours: 'السبت–الأربعاء · ٩:٠٠–١١:٣٠ صباحاً (الفترة الصباحية)، ١١:٣٠–٤:٠٠ عصراً (الفترة النهارية) | الخميس · ٩:٠٠–١:٣٥',
  tagline: '«اقرأ باسم ربك الذي خلق»... القرآن الكريم',
  description: '«طلب العلم فريضة على كل مسلم ومسلمة»... الحديث الشريف',
  founderAttribution:
    'المؤسس | سجادة نشين دربار غوث الأعظم الحاج حضرت مولانا شاه صوفي سيد إمداد الحق المائجبنداري (مد ظله العالي)',
  announcement: 'العام الدراسي من ١ يناير إلى ٣١ ديسمبر · الدراسة مستمرة من الصف التمهيدي (شيشو) حتى الصف العاشر (الداخل)',
  copyright: 'المدرسة الأحمدية الإمدادية بمائجبهندار. جميع الحقوق محفوظة.',
  seoTitle: 'المدرسة الأحمدية الإمدادية بمائجبهندار | غامريتالا، فاتيكشاري، شاتوغرام',
  seoDescription:
    'المؤسسة التعليمية الإسلامية النموذجية التي تجمع بين التربية الروحية والتصوف والعلوم الشرعية والتعليم الحديث.',
};

/**
 * Resolves localized text cleanly across 'bn', 'en', and 'ar'.
 * Never publishes unverified Arabic CMS text when arVerified === false.
 */
export function getLocalizedText(
  field: Partial<BilingualText> | undefined | null,
  locale: Locale,
  fallback = ''
): string {
  const selected =
    locale === 'ar'
      ? field?.arVerified === true
        ? field.ar
        : undefined
      : field?.[locale];
  const candidates = [selected, field?.en, field?.bn, fallback];
  return candidates.find((candidate) => typeof candidate === 'string' && candidate.trim().length > 0) || '';
}

export function getNavLocalizedLabel(
  label: Partial<BilingualText> | undefined,
  href: string,
  locale: Locale
): string {
  if (locale !== 'ar') return getLocalizedText(label, locale);
  if (label?.ar && label.ar.trim().length > 0 && label.arVerified === true) {
    return label.ar;
  }
  const cleanHref = href.replace(/^\/(bn|en|ar)/, '') || '/';
  return label?.en || label?.bn || AR_ROUTE_LABELS[cleanHref] || '';
}

export function getInstitutionName(settings: SiteSettings | undefined, locale: Locale): string {
  if (!settings) {
    if (locale === 'bn') return 'মাইজভাণ্ডার আহ্‌মদিয়া এমদাদীয়া মাদ্রাসা';
    if (locale === 'ar') return 'المدرسة الاحمدية الامدادية بمائجبهندار';
    return 'Maizbhandar Ahmadia Emdadia Madrasah';
  }
  if (locale === 'ar') {
    return settings.arabicName || 'المدرسة الاحمدية الامدادية بمائجبهندار';
  }
  return settings.institutionName?.[locale] || settings.institutionName?.en || '';
}

export function getSettingsText(
  settings: SiteSettings | undefined,
  key: 'location' | 'address' | 'officeHours' | 'tagline' | 'description' | 'founderAttribution' | 'announcement' | 'copyright',
  locale: Locale
): string {
  const field = settings?.[key];
  if (locale !== 'ar') return getLocalizedText(field, locale);
  return getLocalizedText(field, 'ar', AR_SETTINGS_FALLBACK[key]);
}

export function getSectionContent(
  section: SectionData,
  locale: Locale
): { data: Record<string, unknown>; isTranslated: boolean } {
  if (locale === 'bn') return { data: section.content?.bn || {}, isTranslated: true };
  if (locale === 'en') return { data: section.content?.en || {}, isTranslated: true };
  if (section.content?.ar && section.content.arVerified === true && Object.keys(section.content.ar).length > 0) {
    return { data: section.content.ar, isTranslated: true };
  }
  return { data: section.content?.en || section.content?.bn || {}, isTranslated: false };
}

export function getProfileContent(
  profile: InstitutionalProfileModule | undefined,
  locale: Locale
): { data: Record<string, unknown>; isTranslated: boolean } {
  if (!profile) return { data: {}, isTranslated: true };
  if (locale === 'bn') return { data: profile.dataBn || {}, isTranslated: true };
  if (locale === 'en') return { data: profile.dataEn || {}, isTranslated: true };
  if (profile.dataAr && profile.arVerified === true && Object.keys(profile.dataAr).length > 0) {
    return { data: profile.dataAr, isTranslated: true };
  }
  return { data: profile.dataEn || profile.dataBn || {}, isTranslated: false };
}
