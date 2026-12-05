import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, Calendar, Clock, MapPin, Pin, Search, X } from 'lucide-react';
import { EditorialImage } from '../components/EditorialImage';
import { PageBanner } from '../components/PageBanner';
import { useAppContext } from '../context/AppContext';
import { dictionary, formatLocalizedDate } from '../i18n/dictionary';
import { getLocalizedText } from '../i18n/localize';
import { apiRequest } from '../lib/api';
import type { AnnouncementNotice, EventRecord, Locale, NewsArticleRecord } from '../types';

export function NoticesPage({ locale }: { locale: Locale }) {
  const { publicData } = useAppContext();
  const [filter, setFilter] = useState<'all' | 'general' | 'academic' | 'exam' | 'admission' | 'urgent'>('all');
  const [search, setSearch] = useState('');
  const [selectedNotice, setSelectedNotice] = useState<AnnouncementNotice | null>(null);
  const t = dictionary[locale];

  const items = (publicData?.notices || []).filter((n) => {
    if (filter !== 'all' && n.category !== filter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      n.title.bn.toLowerCase().includes(q) ||
      n.title.en.toLowerCase().includes(q) ||
      n.body.bn.toLowerCase().includes(q) ||
      n.body.en.toLowerCase().includes(q)
    );
  });

  useEffect(() => {
    if (!selectedNotice) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedNotice(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedNotice]);

  return (
    <div>
      <PageBanner
        locale={locale}
        kicker={publicData?.settings?.institutionName[locale] || ''}
        title={t.nav.notices}
        subtitle={
          locale === 'bn'
            ? 'মাদ্রাসার ভর্তি, পরীক্ষা, অভিভাবক সাক্ষাৎ এবং জরুরি নোটিশ বোর্ড'
            : 'Official institutional announcements, exam schedules, and guardian circulars'
        }
        breadcrumbs={[{ label: t.nav.notices }]}
      />
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {(['all', 'urgent', 'admission', 'exam', 'academic', 'general'] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setFilter(c)}
                className={`px-3.5 py-1.5 text-xs font-semibold border btn-radius transition-colors cursor-pointer ${
                  filter === c
                    ? 'bg-[var(--theme-primary)] text-white border-[var(--theme-primary)]'
                    : 'border-[var(--theme-border)] bg-[var(--theme-surface)] hover:border-[var(--theme-primary)]'
                }`}
              >
                {c === 'all' ? (locale === 'bn' ? 'সকল' : 'All') : t.noticeCategories[c]}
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

        <div className="space-y-4">
          {items.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--theme-muted)] border border-[var(--theme-border)] bg-[var(--theme-surface)] card-radius">
              {t.common.noItems}
            </div>
          ) : (
            items.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => setSelectedNotice(n)}
                className={`w-full text-left interactive-card p-5 sm:p-6 border card-radius space-y-2 cursor-pointer block ${
                  n.isImportantHighlight
                    ? 'border-[var(--theme-highlight)]/50 bg-[var(--theme-surface)]'
                    : 'border-[var(--theme-border)] bg-[var(--theme-canvas)] hover:border-[var(--theme-primary)]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`font-semibold uppercase tracking-wider ${
                        n.isImportantHighlight || n.category === 'urgent'
                          ? 'text-[var(--theme-highlight)]'
                          : 'text-[var(--theme-secondary)]'
                      }`}
                    >
                      {t.noticeCategories[n.category] || n.category}
                    </span>
                    {n.isPinned && (
                      <span className="inline-flex items-center gap-1 text-[var(--theme-primary)] font-semibold">
                        <Pin className="w-3.5 h-3.5" />
                        {locale === 'bn' ? 'পিনকৃত' : 'Pinned'}
                      </span>
                    )}
                  </div>
                  <span className="tabular-nums-mono text-[var(--theme-muted)]">
                    {formatLocalizedDate(n.publishedAt, locale)}
                  </span>
                </div>
                <h2 className="font-semibold text-base sm:text-lg text-[var(--theme-primary)]">
                  {getLocalizedText(n.title, locale, t.nav.notices)}
                </h2>
                <p className="text-sm text-[var(--theme-muted)] leading-relaxed">
                  {getLocalizedText(n.body, locale, getLocalizedText(n.title, locale, t.nav.notices))}
                </p>
              </button>
            ))
          )}
        </div>
      </div>

      <AnimatePresence>
        {selectedNotice && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedNotice(null)}
            className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl bg-[var(--theme-canvas)] border border-[var(--theme-border)] card-radius shadow-2xl overflow-hidden"
            >
              <div className="px-6 py-4 bg-[var(--theme-primary)] text-white flex items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <span className="text-[11px] font-semibold uppercase tracking-widest text-[var(--theme-accent)]">
                    {t.noticeCategories[selectedNotice.category] || selectedNotice.category} ·{' '}
                    {formatLocalizedDate(selectedNotice.publishedAt, locale)}
                  </span>
                  <h3 className="font-editorial text-xl font-semibold text-white">
                    {getLocalizedText(selectedNotice.title, locale, t.nav.notices)}
                  </h3>
                </div>
                <button type="button" onClick={() => setSelectedNotice(null)} className="p-1 cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 space-y-5">
                <p className="text-sm sm:text-base leading-relaxed whitespace-pre-line">
                  {getLocalizedText(
                    selectedNotice.body,
                    locale,
                    getLocalizedText(selectedNotice.title, locale, t.nav.notices)
                  )}
                </p>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setSelectedNotice(null)}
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
    </div>
  );
}

export function EventsListPage({ locale }: { locale: Locale }) {
  const { publicData } = useAppContext();
  const [statusFilter, setStatusFilter] = useState<'all' | 'upcoming' | 'past'>('all');
  const [search, setSearch] = useState('');
  const t = dictionary[locale];
  const events = (publicData?.events || []).filter((evt) => {
    if (statusFilter !== 'all' && evt.eventStatus !== statusFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      evt.title.bn.toLowerCase().includes(q) ||
      evt.title.en.toLowerCase().includes(q) ||
      evt.summary.bn.toLowerCase().includes(q) ||
      evt.summary.en.toLowerCase().includes(q)
    );
  });

  return (
    <div>
      <PageBanner
        locale={locale}
        kicker={publicData?.settings?.institutionName[locale] || ''}
        title={t.nav.events}
        breadcrumbs={[{ label: t.nav.events }]}
      />
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {(['all', 'upcoming', 'past'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3.5 py-1.5 text-xs font-semibold border btn-radius transition-colors cursor-pointer ${
                  statusFilter === st
                    ? 'bg-[var(--theme-primary)] text-white border-[var(--theme-primary)]'
                    : 'border-[var(--theme-border)] bg-[var(--theme-surface)] hover:border-[var(--theme-primary)]'
                }`}
              >
                {st === 'all' ? (locale === 'bn' ? 'সকল' : 'All') : st === 'upcoming' ? t.common.upcoming : t.common.past}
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

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {events.map((evt) => (
            <Link
              key={evt.id}
              to={`/${locale}/events/${evt.slug}`}
              className="group interactive-card border border-[var(--theme-border)] bg-[var(--theme-canvas)] hover:border-[var(--theme-primary)] card-radius overflow-hidden flex flex-col"
            >
              <EditorialImage
                src={evt.imageUrl}
                alt={getLocalizedText(evt.title, locale, t.nav.events)}
                aspectClass="aspect-[16/10]"
              />
              <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-[var(--theme-muted)]">
                    <span className="inline-flex items-center gap-1 tabular-nums-mono">
                      <Calendar className="w-3.5 h-3.5 text-[var(--theme-primary)]" />
                      {formatLocalizedDate(evt.eventDate, locale)}
                    </span>
                    <span className="font-medium text-[var(--theme-highlight)]">
                      {evt.eventStatus === 'upcoming' ? t.common.upcoming : t.common.past}
                    </span>
                  </div>
                  <h2 className="font-semibold text-base text-[var(--theme-primary)] group-hover:text-[var(--theme-secondary)] transition-colors">
                    {getLocalizedText(evt.title, locale, t.nav.events)}
                  </h2>
                  <p className="text-xs text-[var(--theme-muted)] line-clamp-3">
                    {getLocalizedText(evt.summary, locale, getLocalizedText(evt.title, locale, t.nav.events))}
                  </p>
                </div>
                <p className="text-xs text-[var(--theme-muted)] flex items-center gap-1.5 pt-2 border-t border-[var(--theme-border)]">
                  <MapPin className="w-3.5 h-3.5 text-[var(--theme-primary)]" />
                  <span>{getLocalizedText(evt.location, locale, t.nav.events)}</span>
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

export function EventDetailPage({ locale }: { locale: Locale }) {
  const { slug } = useParams();
  const { publicData } = useAppContext();
  const [fetched, setFetched] = useState<EventRecord | null>(null);
  const t = dictionary[locale];

  const event = fetched || publicData?.events.find((e) => e.slug === slug);

  useEffect(() => {
    if (!event && slug) {
      void apiRequest<{ item: EventRecord }>(`/api/public/events/${slug}`)
        .then((res) => setFetched(res.item))
        .catch(() => {});
    }
  }, [event, slug]);

  if (!event) {
    return (
      <div className="max-w-[900px] mx-auto px-4 py-20 text-center space-y-4">
        <p className="text-sm text-[var(--theme-muted)]">{t.common.noItems}</p>
        <Link to={`/${locale}/events`} className="text-sm font-semibold text-[var(--theme-primary)]">
          {t.common.back}
        </Link>
      </div>
    );
  }

  const eventTitle = getLocalizedText(event.title, locale, t.nav.events);
  const eventSummary = getLocalizedText(event.summary, locale, eventTitle);

  return (
    <div>
      <PageBanner
        locale={locale}
        kicker={t.nav.events}
        title={eventTitle}
        subtitle={eventSummary}
        breadcrumbs={[
          { label: t.nav.events, to: `/${locale}/events` },
          { label: eventTitle },
        ]}
      />
      <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-6">
        <EditorialImage src={event.imageUrl} alt={eventTitle} aspectClass="aspect-[16/9]" hoverZoom={false} />
        <div className="flex flex-wrap gap-6 text-xs text-[var(--theme-muted)] border-y border-[var(--theme-border)] py-3">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-[var(--theme-primary)]" />
            {formatLocalizedDate(event.eventDate, locale)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-[var(--theme-primary)]" />
            {event.eventTime}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-[var(--theme-primary)]" />
            {getLocalizedText(event.location, locale, t.nav.events)}
          </span>
        </div>
        <p className="text-sm sm:text-base leading-relaxed whitespace-pre-line">
          {getLocalizedText(event.body, locale, eventSummary)}
        </p>
        <Link to={`/${locale}/events`} className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--theme-primary)] hover:underline">
          <ArrowLeft className="w-4 h-4" />
          <span>{t.common.back}</span>
        </Link>
      </div>
    </div>
  );
}

export function NewsListPage({ locale }: { locale: Locale }) {
  const { publicData } = useAppContext();
  const [search, setSearch] = useState('');
  const t = dictionary[locale];
  const news = (publicData?.news || []).filter((item) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      item.title.bn.toLowerCase().includes(q) ||
      item.title.en.toLowerCase().includes(q) ||
      item.summary.bn.toLowerCase().includes(q) ||
      item.summary.en.toLowerCase().includes(q)
    );
  });

  return (
    <div>
      <PageBanner
        locale={locale}
        kicker={publicData?.settings?.institutionName[locale] || ''}
        title={t.nav.news}
        breadcrumbs={[{ label: t.nav.news }]}
      />
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-6">
        <div className="flex justify-end">
          <div className="relative w-full sm:w-72">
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {news.map((item) => (
            <Link
              key={item.id}
              to={`/${locale}/news/${item.slug}`}
              className="group interactive-card border border-[var(--theme-border)] bg-[var(--theme-canvas)] hover:border-[var(--theme-primary)] card-radius overflow-hidden flex flex-col"
            >
              <EditorialImage
                src={item.imageUrl}
                alt={getLocalizedText(item.title, locale, t.nav.news)}
                aspectClass="aspect-[16/10]"
              />
              <div className="p-5 space-y-2 flex-1 flex flex-col justify-between">
                <div className="space-y-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--theme-primary)]">
                    {getLocalizedText(item.category, locale, t.nav.news)}
                  </span>
                  <h2 className="font-semibold text-base text-[var(--theme-primary)] group-hover:text-[var(--theme-secondary)] transition-colors">
                    {getLocalizedText(item.title, locale, t.nav.news)}
                  </h2>
                  <p className="text-xs text-[var(--theme-muted)] line-clamp-3">
                    {getLocalizedText(item.summary, locale, getLocalizedText(item.title, locale, t.nav.news))}
                  </p>
                </div>
                <p className="text-xs text-[var(--theme-muted)] pt-2 border-t border-[var(--theme-border)]">
                  {formatLocalizedDate(item.publishedAt, locale)}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

export function NewsDetailPage({ locale }: { locale: Locale }) {
  const { slug } = useParams();
  const { publicData } = useAppContext();
  const [fetched, setFetched] = useState<NewsArticleRecord | null>(null);
  const t = dictionary[locale];

  const article = fetched || publicData?.news.find((n) => n.slug === slug);

  useEffect(() => {
    if (!article && slug) {
      void apiRequest<{ item: NewsArticleRecord }>(`/api/public/news/${slug}`)
        .then((res) => setFetched(res.item))
        .catch(() => {});
    }
  }, [article, slug]);

  if (!article) {
    return (
      <div className="max-w-[900px] mx-auto px-4 py-20 text-center space-y-4">
        <p className="text-sm text-[var(--theme-muted)]">{t.common.noItems}</p>
        <Link to={`/${locale}/news`} className="text-sm font-semibold text-[var(--theme-primary)]">
          {t.common.back}
        </Link>
      </div>
    );
  }

  const articleTitle = getLocalizedText(article.title, locale, t.nav.news);
  const articleSummary = getLocalizedText(article.summary, locale, articleTitle);

  return (
    <div>
      <PageBanner
        locale={locale}
        kicker={getLocalizedText(article.category, locale, t.nav.news)}
        title={articleTitle}
        subtitle={articleSummary}
        breadcrumbs={[
          { label: t.nav.news, to: `/${locale}/news` },
          { label: articleTitle },
        ]}
      />
      <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-6">
        <EditorialImage src={article.imageUrl} alt={articleTitle} aspectClass="aspect-[16/9]" hoverZoom={false} />
        <div className="flex flex-wrap justify-between gap-2 text-xs text-[var(--theme-muted)] border-y border-[var(--theme-border)] py-3">
          <span>{article.author}</span>
          <span>{formatLocalizedDate(article.publishedAt, locale)}</span>
        </div>
        <p className="text-sm sm:text-base leading-relaxed whitespace-pre-line">
          {getLocalizedText(article.body, locale, articleSummary)}
        </p>
        <Link to={`/${locale}/news`} className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--theme-primary)] hover:underline">
          <ArrowLeft className="w-4 h-4" />
          <span>{t.common.back}</span>
        </Link>
      </div>
    </div>
  );
}
