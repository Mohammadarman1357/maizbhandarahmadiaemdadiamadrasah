import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Home } from 'lucide-react';
import { dictionary } from '../i18n/dictionary';

import type { Locale } from '../types';

interface PageBannerProps {
  locale: Locale;
  kicker: string;
  title: string;
  subtitle?: string;
  arabicLine?: string;
  breadcrumbs?: { label: string; to?: string }[];
  bannerImageUrl?: string;
}

export function PageBanner({
  locale,
  kicker,
  title,
  subtitle,
  arabicLine,
  breadcrumbs,
  bannerImageUrl,
}: PageBannerProps) {
  return (
    <section className="bg-[var(--theme-primary)] text-white border-b border-[var(--theme-accent)]/35 relative overflow-hidden">
      {bannerImageUrl && (
        <img
          src={bannerImageUrl}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover opacity-15 pointer-events-none"
        />
      )}
      <div className="islamic-lattice-subtle absolute inset-0 pointer-events-none" />
      <motion.div
        initial={{ opacity: 0.92, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="relative max-w-[1320px] mx-auto px-4 sm:px-6 py-11 lg:py-16 space-y-3.5"
      >
        {breadcrumbs && breadcrumbs.length > 0 && (
          <nav className="flex flex-wrap items-center gap-2 text-xs text-white/75" aria-label="Breadcrumb">
            <Link
              to={`/${locale}`}
              className="inline-flex items-center gap-1 hover:text-white transition-colors"
            >
              <Home className="w-3.5 h-3.5" />
              <span>{dictionary[locale].nav.home}</span>
            </Link>
            {breadcrumbs.map((bc, idx) => (
              <span key={idx} className="inline-flex items-center gap-2">
                <span aria-hidden="true">/</span>
                {bc.to ? (
                  <Link to={bc.to} className="hover:text-white transition-colors">
                    {bc.label}
                  </Link>
                ) : (
                  <span className="text-[var(--theme-accent)] font-medium">{bc.label}</span>
                )}
              </span>
            ))}
          </nav>
        )}
        {arabicLine && (
          <p className="font-arabic text-xl sm:text-2xl text-[var(--theme-accent)] tracking-wide" dir="rtl">
            {arabicLine}
          </p>
        )}
        <div className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-widest text-[var(--theme-accent)]">
          <span className="inline-block w-6 h-[1px] bg-[var(--theme-accent)]/80" aria-hidden="true" />
          <p>{kicker}</p>
        </div>
        <h1 className="font-editorial text-3xl sm:text-4xl lg:text-5xl font-semibold text-white max-w-4xl leading-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm sm:text-base text-white/85 max-w-3xl leading-relaxed">{subtitle}</p>
        )}
      </motion.div>
    </section>
  );
}
