import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SectionRenderer } from '../components/SectionRenderer';
import { useAppContext } from '../context/AppContext';
import { dictionary } from '../i18n/dictionary';
import { apiRequest } from '../lib/api';
import type { CmsPage, Locale } from '../types';

export function HomePage({ locale }: { locale: Locale }) {
  const { publicData, loadingPublic } = useAppContext();
  const [searchParams] = useSearchParams();
  const [previewPage, setPreviewPage] = useState<CmsPage | null>(null);
  const t = dictionary[locale];

  const isPreview = searchParams.get('preview') === '1';

  useEffect(() => {
    if (!isPreview) {
      setPreviewPage(null);
      return;
    }
    void apiRequest<{ page: CmsPage; previewMode: boolean }>('/api/public/pages/home?preview=1')
      .then((res) => {
        if (res.page) setPreviewPage(res.page);
      })
      .catch(() => {});
  }, [isPreview]);

  if (loadingPublic && !publicData) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-sm text-[var(--theme-muted)]">
        {t.common.loading}
      </div>
    );
  }

  const homePage = previewPage || publicData?.pages.find((p) => p.slug === 'home');
  const sections = (homePage?.sections || [])
    .filter((s) => isPreview || s.visible)
    .sort((a, b) => a.order - b.order);

  return (
    <div>
      {isPreview && (
        <div className="bg-[var(--theme-accent)] text-[var(--theme-text)] px-4 py-2 text-center text-xs font-semibold">
          {t.common.previewBanner}
        </div>
      )}

      {sections.map((section, idx) => (
        <SectionRenderer key={section.id} section={section} locale={locale} index={idx} />
      ))}
    </div>
  );
}
