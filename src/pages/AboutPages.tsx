import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AlertTriangle, ArrowRight, LayoutGrid, Phone, Search, Table as TableIcon } from 'lucide-react';
import { EditorialImage } from '../components/EditorialImage';
import { PageBanner } from '../components/PageBanner';
import { useAppContext } from '../context/AppContext';
import { dictionary } from '../i18n/dictionary';
import { getLocalizedText } from '../i18n/localize';
import type { InstitutionalProfileModule, Locale, ManagementMember } from '../types';

function AboutSubNav({ locale }: { locale: Locale }) {
  const t = dictionary[locale];
  const location = useLocation();
  const items = [
    { label: t.nav.aboutHistory, to: `/${locale}/about/history` },
    { label: t.nav.founderMessage, to: `/${locale}/about/founder` },
    { label: t.nav.presidentMessage, to: `/${locale}/about/president` },
    { label: t.nav.principalMessage, to: `/${locale}/about/head-of-institution` },
    { label: t.nav.centralBoard, to: `/${locale}/about/central-board` },
    { label: t.nav.managingCommittee, to: `/${locale}/about/managing-committee` },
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

function renderProfileStatementPage({
  locale,
  profile,
  kicker,
  breadcrumbLabel,
}: {
  locale: Locale;
  profile?: InstitutionalProfileModule;
  kicker: string;
  breadcrumbLabel: string;
}) {
  const t = dictionary[locale];
  const data = profile
    ? ((locale === 'bn' ? profile.dataBn : profile.dataEn) as Record<string, unknown>)
    : {};
  const salutation = String(data.salutation || '');
  const poemEpigraph = String(data.poemEpigraph || '');
  const paragraphs = Array.isArray(data.paragraphs) ? (data.paragraphs as string[]) : [];
  const signatureLines = Array.isArray(data.signatureLines) ? (data.signatureLines as string[]) : [];
  const bottomQuote = String(data.bottomQuote || '');

  return (
    <div>
      <PageBanner
        locale={locale}
        kicker={kicker}
        title={getLocalizedText(profile?.title, locale, breadcrumbLabel)}
        subtitle={getLocalizedText(profile?.subtitle, locale)}
        breadcrumbs={[
          { label: t.nav.about, to: `/${locale}/about` },
          { label: breadcrumbLabel },
        ]}
      />
      <AboutSubNav locale={locale} />
      <div className="max-w-[1140px] mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-8">
        {profile?.verificationStatus === 'pending_verification' && (
          <div className="p-3.5 border border-amber-300 bg-amber-50 text-amber-950 text-xs sm:text-sm flex items-start gap-2.5 card-radius">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
            <span>{t.home.verificationBanner}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className={profile?.portraitUrl ? 'lg:col-span-8 space-y-5 max-w-3xl' : 'lg:col-span-12 space-y-5 max-w-3xl'}>
            {salutation && (
              <p className="font-semibold text-base sm:text-lg text-[var(--theme-primary)]">{salutation}</p>
            )}
            {poemEpigraph && (
              <blockquote className="p-4 sm:p-5 border border-[var(--theme-accent)]/45 bg-[var(--theme-surface)] font-editorial text-lg italic text-[var(--theme-primary)] card-radius">
                {poemEpigraph}
              </blockquote>
            )}
            <div className="space-y-4 text-sm sm:text-base leading-relaxed">
              {paragraphs.map((p, idx) => (
                <p key={idx} className={idx === 0 ? 'editorial-dropcap' : ''}>{p}</p>
              ))}
            </div>
            {signatureLines.length > 0 && (
              <div className="pt-4 border-t border-[var(--theme-border)] space-y-0.5 text-sm font-semibold">
                {signatureLines.map((line, i) => (
                  <p key={i} className={i === 0 ? 'text-[var(--theme-muted)] font-normal' : ''}>
                    {line}
                  </p>
                ))}
              </div>
            )}
          </div>

          {profile?.portraitUrl && (
            <div className="lg:col-span-4 space-y-3">
              <div className="p-2 border border-[var(--theme-border)] bg-[var(--theme-surface)] card-radius">
                <EditorialImage
                  src={profile.portraitUrl}
                  alt={getLocalizedText(
                    profile.subtitle,
                    locale,
                    getLocalizedText(profile.title, locale, breadcrumbLabel)
                  )}
                  aspectClass="aspect-[3/4]"
                />
              </div>
              <p className="text-xs text-center text-[var(--theme-muted)]">
                {getLocalizedText(
                  profile.subtitle,
                  locale,
                  getLocalizedText(profile.title, locale, breadcrumbLabel)
                )}
              </p>
            </div>
          )}
        </div>

        {bottomQuote && (
          <blockquote className="p-5 border border-[var(--theme-border)] bg-[var(--theme-surface)] text-center text-sm sm:text-base font-medium italic card-radius max-w-3xl">
            {bottomQuote}
          </blockquote>
        )}
      </div>
    </div>
  );
}

function InteractiveMembersDirectory({
  members,
  locale,
  title,
}: {
  members: ManagementMember[];
  locale: Locale;
  title?: string;
}) {
  const t = dictionary[locale];
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');

  const filtered = members.filter((m) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      m.name.bn.toLowerCase().includes(q) ||
      m.name.en.toLowerCase().includes(q) ||
      m.designation.bn.toLowerCase().includes(q) ||
      m.designation.en.toLowerCase().includes(q) ||
      m.phone.en.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {title ? (
          <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[var(--theme-primary)]">{title}</h2>
        ) : (
          <p className="text-sm text-[var(--theme-muted)]">
            {locale === 'bn'
              ? `তালিকাভুক্ত সদস্য: ${filtered.length} জন`
              : `Showing ${filtered.length} members`}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[var(--theme-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.common.search}
              className="w-full pl-9 pr-3 py-1.5 border border-[var(--theme-border)] bg-[var(--theme-surface)] text-xs sm:text-sm btn-radius"
            />
          </div>
          <div className="inline-flex border border-[var(--theme-border)] bg-[var(--theme-surface)] p-0.5 btn-radius">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-label="Table view"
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
              aria-label="Card view"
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
                <th className="py-3 px-4 w-48">{t.common.mobile}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--theme-border)]">
              {filtered.map((m) => (
                <tr key={m.id} className="hover:bg-[var(--theme-canvas)]/70 transition-colors">
                  <td className="py-3.5 px-4 tabular-nums-mono font-semibold text-[var(--theme-primary)]">
                    {m.serial[locale]}
                  </td>
                  <td className="py-3.5 px-4 font-medium">
                    <span>{m.name[locale]}</span>
                    {m.hasDiscrepancy && (
                      <span
                        title={m.verificationNote || ''}
                        className="ml-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--theme-highlight)]"
                      >
                        <AlertTriangle className="w-3 h-3" />
                        {locale === 'bn' ? 'যাচাইযোগ্য' : 'Verify'}
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-[var(--theme-muted)]">{m.designation[locale]}</td>
                  <td className="py-3.5 px-4 tabular-nums-mono">
                    {m.phone[locale] !== '—' ? (
                      <a
                        href={`tel:${m.phone.en.replace(/[^+\d]/g, '')}`}
                        className="inline-flex items-center gap-1.5 hover:text-[var(--theme-primary)]"
                      >
                        <Phone className="w-3.5 h-3.5 text-[var(--theme-primary)]" />
                        <span>{m.phone[locale]}</span>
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
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((m) => (
            <article
              key={m.id}
              className="interactive-card p-5 border border-[var(--theme-border)] bg-[var(--theme-surface)] card-radius flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="tabular-nums-mono font-bold text-[var(--theme-primary)]">
                    #{m.serial[locale]}
                  </span>
                  {m.hasDiscrepancy && (
                    <span
                      title={m.verificationNote || ''}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--theme-highlight)]"
                    >
                      <AlertTriangle className="w-3 h-3" />
                      {locale === 'bn' ? 'যাচাইযোগ্য' : 'Verify'}
                    </span>
                  )}
                </div>
                <h3 className="font-semibold text-base text-[var(--theme-primary)]">{m.name[locale]}</h3>
                <p className="text-xs sm:text-sm text-[var(--theme-muted)]">{m.designation[locale]}</p>
              </div>
              <div className="pt-2.5 border-t border-[var(--theme-border)] text-xs tabular-nums-mono">
                {m.phone[locale] !== '—' ? (
                  <a
                    href={`tel:${m.phone.en.replace(/[^+\d]/g, '')}`}
                    className="inline-flex items-center gap-1.5 font-semibold text-[var(--theme-secondary)] hover:text-[var(--theme-primary)]"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>{m.phone[locale]}</span>
                  </a>
                ) : (
                  <span className="text-[var(--theme-muted)]">—</span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export function AboutOverviewPage({ locale }: { locale: Locale }) {
  const { publicData } = useAppContext();
  const t = dictionary[locale];
  const history = publicData?.profilesByKey?.history_heritage;
  const paras = history
    ? (((locale === 'bn' ? history.dataBn : history.dataEn).paragraphs as string[]) || [])
    : [];

  const links = [
    {
      title: t.nav.aboutHistory,
      desc: locale === 'bn' ? 'প্রতিষ্ঠা, ইতিহাস ও শাজরাভিত্তিক আধ্যাত্মিক শিক্ষাদর্শ' : 'Founding history and institutional mission',
      to: `/${locale}/about/history`,
    },
    {
      title: t.nav.founderMessage,
      desc: locale === 'bn' ? 'প্রতিষ্ঠাতার বাণী ও দিকনির্দেশনা' : 'Founding statement and spiritual legacy',
      to: `/${locale}/about/founder`,
    },
    {
      title: t.nav.presidentMessage,
      desc: locale === 'bn' ? 'সভাপতির বাণী ও সার্বিক ব্যবস্থাপনা দৃষ্টিভঙ্গি' : 'Message from the Committee President',
      to: `/${locale}/about/president`,
    },
    {
      title: t.nav.principalMessage,
      desc: locale === 'bn' ? 'প্রতিষ্ঠান প্রধানের একাডেমিক ও প্রশাসনিক বক্তব্য' : 'Head of Institution statement',
      to: `/${locale}/about/head-of-institution`,
    },
    {
      title: t.nav.centralBoard,
      desc: locale === 'bn' ? '৯ সদস্য বিশিষ্ট কেন্দ্রীয় পরিচালনা পর্ষদ' : '9-member Central Management Board',
      to: `/${locale}/about/central-board`,
    },
    {
      title: t.nav.managingCommittee,
      desc: locale === 'bn' ? '১০ সদস্য বিশিষ্ট মাদ্রাসা ম্যানেজিং কমিটি' : '10-member Managing Committee',
      to: `/${locale}/about/managing-committee`,
    },
  ];

  return (
    <div>
      <PageBanner
        locale={locale}
        kicker={getLocalizedText(publicData?.settings?.location, locale, t.nav.about)}
        arabicLine={publicData?.settings?.arabicName}
        title={getLocalizedText(publicData?.settings?.institutionName, locale, t.nav.about)}
        subtitle={getLocalizedText(publicData?.settings?.founderAttribution, locale)}
        breadcrumbs={[{ label: t.nav.about }]}
      />
      <AboutSubNav locale={locale} />
      <div className="max-w-[1140px] mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-10">
        <div className="space-y-4 text-sm sm:text-base leading-relaxed max-w-3xl">
          {paras.map((p, idx) => (
            <p key={idx} className={idx === 0 ? 'editorial-dropcap' : ''}>{p}</p>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {links.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="group interactive-card p-5 border border-[var(--theme-border)] bg-[var(--theme-surface)] hover:border-[var(--theme-primary)] card-radius flex flex-col justify-between gap-3"
            >
              <div className="space-y-1">
                <span className="font-semibold text-base text-[var(--theme-primary)] group-hover:text-[var(--theme-secondary)] transition-colors block">
                  {item.title}
                </span>
                <span className="text-xs text-[var(--theme-muted)] block">{item.desc}</span>
              </div>
              <ArrowRight className="w-4 h-4 text-[var(--theme-secondary)] group-hover:translate-x-0.5 transition-transform" />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AboutHistoryPage({ locale }: { locale: Locale }) {
  const { publicData } = useAppContext();
  const t = dictionary[locale];
  const history = publicData?.profilesByKey?.history_heritage;
  const paras = history
    ? (((locale === 'bn' ? history.dataBn : history.dataEn).paragraphs as string[]) || [])
    : [];

  return (
    <div>
      <PageBanner
        locale={locale}
        kicker={t.nav.about}
        title={getLocalizedText(history?.title, locale, t.nav.aboutHistory)}
        subtitle={getLocalizedText(history?.subtitle, locale)}
        breadcrumbs={[
          { label: t.nav.about, to: `/${locale}/about` },
          { label: t.nav.aboutHistory },
        ]}
      />
      <AboutSubNav locale={locale} />
      <div className="max-w-[900px] mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-5 text-sm sm:text-base leading-relaxed">
        {paras.map((p, i) => (
          <p key={i} className={i === 0 ? 'editorial-dropcap' : ''}>{p}</p>
        ))}
      </div>
    </div>
  );
}

export function CentralBoardPage({ locale }: { locale: Locale }) {
  const { publicData } = useAppContext();
  const t = dictionary[locale];
  const members = (publicData?.managementMembers || []).filter((m) => m.boardType === 'central_board');

  return (
    <div>
      <PageBanner
        locale={locale}
        kicker={publicData?.settings?.institutionName[locale] || ''}
        title={t.nav.centralBoard}
        subtitle={
          locale === 'bn'
            ? 'মাইজভাণ্ডার আহ্‌মদিয়া এমদাদীয়া মাদ্রাসা পরিচালনাকারী ৯ সদস্য বিশিষ্ট কেন্দ্রীয় পরিচালনা বোর্ড'
            : 'Nine-member Central Management Board of Maizbhandar Ahmadia Emdadia Madrasah'
        }
        breadcrumbs={[
          { label: t.nav.about, to: `/${locale}/about` },
          { label: t.nav.centralBoard },
        ]}
      />
      <AboutSubNav locale={locale} />
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-6">
        <InteractiveMembersDirectory members={members} locale={locale} />
      </div>
    </div>
  );
}

export function ManagingCommitteePage({ locale }: { locale: Locale }) {
  const { publicData } = useAppContext();
  const t = dictionary[locale];
  const members = (publicData?.managementMembers || []).filter((m) => m.boardType === 'managing_committee');

  return (
    <div>
      <PageBanner
        locale={locale}
        kicker={publicData?.settings?.institutionName[locale] || ''}
        title={t.nav.managingCommittee}
        subtitle={
          locale === 'bn'
            ? 'মাইজভাণ্ডার আহ্‌মদিয়া এমদাদীয়া মাদ্রাসার ১০ সদস্য বিশিষ্ট মাদ্রাসা পরিচালনা কমিটি'
            : 'Ten-member Managing Committee of Maizbhandar Ahmadia Emdadia Madrasah'
        }
        breadcrumbs={[
          { label: t.nav.about, to: `/${locale}/about` },
          { label: t.nav.managingCommittee },
        ]}
      />
      <AboutSubNav locale={locale} />
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-6">
        <InteractiveMembersDirectory members={members} locale={locale} />
      </div>
    </div>
  );
}

export function ManagementBoardsPage({ locale }: { locale: Locale }) {
  const { publicData } = useAppContext();
  const t = dictionary[locale];
  const central = (publicData?.managementMembers || []).filter((m) => m.boardType === 'central_board');
  const committee = (publicData?.managementMembers || []).filter((m) => m.boardType === 'managing_committee');

  return (
    <div>
      <PageBanner
        locale={locale}
        kicker={t.nav.about}
        title={t.nav.management}
        subtitle={
          locale === 'bn'
            ? 'কেন্দ্রীয় পরিচালনা পর্ষদ (০১–০৯) এবং মাদ্রাসা পরিচালনা কমিটি (০১–১০)'
            : 'Central Management Board (01–09) and Managing Committee (01–10)'
        }
        breadcrumbs={[
          { label: t.nav.about, to: `/${locale}/about` },
          { label: t.nav.management },
        ]}
      />
      <AboutSubNav locale={locale} />
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-12">
        <section>
          <InteractiveMembersDirectory members={central} locale={locale} title={t.nav.centralBoard} />
        </section>
        <section>
          <InteractiveMembersDirectory members={committee} locale={locale} title={t.nav.managingCommittee} />
        </section>
      </div>
    </div>
  );
}

export function FounderMessagePage({ locale }: { locale: Locale }) {
  const { publicData } = useAppContext();
  return renderProfileStatementPage({
    locale,
    profile: publicData?.profilesByKey?.founder_message,
    kicker: locale === 'bn' ? 'প্রতিষ্ঠাতা ও শাজরা আদর্শ' : 'Institutional Founder',
    breadcrumbLabel: dictionary[locale].nav.founderMessage,
  });
}

export function PresidentMessagePage({ locale }: { locale: Locale }) {
  const { publicData } = useAppContext();
  return renderProfileStatementPage({
    locale,
    profile: publicData?.profilesByKey?.president_statement,
    kicker: locale === 'bn' ? 'পরিচালনা কমিটি' : 'Managing Committee',
    breadcrumbLabel: dictionary[locale].nav.presidentMessage,
  });
}

export function HeadStatementPage({ locale }: { locale: Locale }) {
  const { publicData } = useAppContext();
  return renderProfileStatementPage({
    locale,
    profile: publicData?.profilesByKey?.head_statement,
    kicker: locale === 'bn' ? 'প্রশাসনিক নেতৃত্ব' : 'Academic Leadership',
    breadcrumbLabel: dictionary[locale].nav.principalMessage,
  });
}
