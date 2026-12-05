import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { PageBanner } from '../components/PageBanner';
import { SectionRenderer } from '../components/SectionRenderer';
import { useAppContext } from '../context/AppContext';
import { dictionary } from '../i18n/dictionary';
import { getLocalizedText } from '../i18n/localize';
import { apiRequest } from '../lib/api';
import type { CmsPage, Locale } from '../types';

export function DynamicCustomPage({ locale }: { locale: Locale }) {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const { publicData, loadingPublic } = useAppContext();
  const [loadedPage, setLoadedPage] = useState<CmsPage | null>(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const t = dictionary[locale];

  const isPreview = searchParams.get('preview') === '1';

  useEffect(() => {
    const cleanSlug = (slug || '').toLowerCase();
    if (!cleanSlug) {
      setNotFound(true);
      return;
    }

    if (!isPreview) {
      const cached = publicData?.pages.find((p) => p.slug.toLowerCase() === cleanSlug);
      if (cached) {
        setLoadedPage(cached);
        setPreviewMode(false);
        setNotFound(false);
        return;
      }
    }

    void apiRequest<{ page: CmsPage; previewMode: boolean }>(
      `/api/public/pages/${encodeURIComponent(cleanSlug)}${isPreview ? '?preview=1' : ''}`
    )
      .then((res) => {
        setLoadedPage(res.page);
        setPreviewMode(res.previewMode);
        setNotFound(false);
      })
      .catch(() => {
        setLoadedPage(null);
        setNotFound(true);
      });
  }, [slug, isPreview, publicData]);

  useEffect(() => {
    if (loadedPage) {
      const pageTitle = getLocalizedText(loadedPage.title, locale, slug || t.common.notFoundTitle);
      document.title = getLocalizedText(loadedPage.seo?.title, locale, pageTitle);
    }
  }, [loadedPage, locale, slug, t.common.notFoundTitle]);

  if (loadingPublic && !loadedPage && !notFound) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center text-sm text-[var(--theme-muted)]">
        {t.common.loading}
      </div>
    );
  }

  if (notFound || !loadedPage) {
    return (
      <div className="max-w-[760px] mx-auto px-4 sm:px-6 py-24 text-center space-y-4">
        <p className="tabular-nums-mono text-4xl font-bold text-[var(--theme-primary)]">404</p>
        <h1 className="font-editorial text-3xl font-semibold">{t.common.notFoundTitle}</h1>
        <p className="text-sm text-[var(--theme-muted)]">{t.common.notFoundDesc}</p>
        <Link
          to={`/${locale}`}
          className="inline-flex items-center px-5 py-2.5 bg-[var(--theme-primary)] text-white text-sm font-semibold btn-radius"
        >
          {t.common.backHome}
        </Link>
      </div>
    );
  }

  const sections = (loadedPage.sections || [])
    .filter((s) => previewMode || s.visible)
    .sort((a, b) => a.order - b.order);
  const pageTitle = getLocalizedText(loadedPage.title, locale, slug || t.common.notFoundTitle);

  return (
    <div>
      {previewMode && (
        <div className="bg-[var(--theme-accent)] text-[var(--theme-text)] px-4 py-2 text-center text-xs font-semibold">
          {t.common.previewBanner}
        </div>
      )}
      <PageBanner
        locale={locale}
        kicker={publicData?.settings?.institutionName[locale] || ''}
        title={pageTitle}
        subtitle={getLocalizedText(loadedPage.subtitle, locale)}
        bannerImageUrl={loadedPage.bannerImageUrl}
        breadcrumbs={[{ label: pageTitle }]}
      />
      {sections.map((section, idx) => (
        <SectionRenderer key={section.id} section={section} locale={locale} index={idx} />
      ))}
    </div>
  );
}
