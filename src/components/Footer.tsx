import { Link } from 'react-router-dom';
import { ArrowUp, Clock, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { dictionary } from '../i18n/dictionary';
import { getInstitutionName, getNavLocalizedLabel, getSettingsText } from '../i18n/localize';
import type { Locale, NavItemNode } from '../types';

function resolveHref(href: string, locale: Locale, isExternal: boolean): string {
  if (isExternal || /^https?:\/\//i.test(href)) return href;
  if (href === '/portal' || href.startsWith('/portal')) return href;
  if (href === '/' || href === '') return `/${locale}`;
  if (href.startsWith('/bn/') || href.startsWith('/en/') || href.startsWith('/ar/')) return href;
  return `/${locale}${href.startsWith('/') ? href : `/${href}`}`;
}

export function Footer({ locale }: { locale: Locale }) {
  const { publicData } = useAppContext();
  const t = dictionary[locale];
  const settings = publicData?.settings;

  const footerItems: NavItemNode[] = (publicData?.navigation || []).filter(
    (n) => n.location === 'footer' && n.visible
  );
  const groupOne = footerItems.filter((n) => !n.groupKey || n.groupKey === 'institution');
  const groupTwo = footerItems.filter((n) => n.groupKey === 'academics' || n.groupKey === 'guidance');

  const logoSrc = settings?.alternateLogoUrl || settings?.primaryLogoUrl;
  const phoneList = [settings?.phone, ...(settings?.secondaryPhones || [])].filter(Boolean) as string[];

  return (
    <footer className="bg-[var(--theme-primary)] text-white border-t border-[var(--theme-accent)]/35 relative overflow-hidden">
      <div className="islamic-lattice-subtle absolute inset-0 pointer-events-none opacity-60" />
      <div className="relative max-w-[1320px] mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        {/* Identity Column */}
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            {logoSrc ? (
              <img
                src={logoSrc}
                alt={getInstitutionName(settings, locale)}
                className="w-11 h-11 object-contain bg-white/95 p-1 card-radius shrink-0"
              />
            ) : (
              <div className="w-11 h-11 btn-radius bg-white/10 border border-[var(--theme-accent)]/45 flex items-center justify-center shrink-0">
                <span className="font-arabic text-xl font-bold text-[var(--theme-accent)]">م</span>
              </div>
            )}
            <div>
              {settings?.arabicName && locale !== 'ar' && (
                <p className="font-arabic text-sm text-[var(--theme-accent)]" dir="rtl">
                  {settings.arabicName}
                </p>
              )}
              <p className="font-semibold text-base text-white leading-snug">
                {getInstitutionName(settings, locale)}
              </p>
            </div>
          </div>
          <p className="text-xs text-white/80 leading-relaxed">
            {getSettingsText(settings, 'founderAttribution', locale)}
          </p>
          <div className="pt-2 border-t border-white/15 space-y-1 text-xs text-white/75">
            <p className="italic">{getSettingsText(settings, 'tagline', locale)}</p>
          </div>
        </div>

        {/* Dynamic Footer Group 1 */}
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-widest text-[var(--theme-accent)] mb-4">
            {t.footer.quickLinks}
          </h3>
          <ul className="space-y-2.5 text-sm">
            {groupOne.map((item) => (
              <li key={item.id}>
                <Link
                  to={resolveHref(item.href, locale, item.isExternal)}
                  className="text-white/85 hover:text-[var(--theme-accent)] hover:underline underline-offset-4 transition-colors"
                >
                  {getNavLocalizedLabel(item.label, item.href, locale)}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Dynamic Footer Group 2 */}
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-widest text-[var(--theme-accent)] mb-4">
            {t.footer.academicsLinks}
          </h3>
          <ul className="space-y-2.5 text-sm">
            {groupTwo.map((item) => (
              <li key={item.id}>
                <Link
                  to={resolveHref(item.href, locale, item.isExternal)}
                  className="text-white/85 hover:text-[var(--theme-accent)] hover:underline underline-offset-4 transition-colors"
                >
                  {getNavLocalizedLabel(item.label, item.href, locale)}
                </Link>
              </li>
            ))}
            <li>
              <Link
                to={`/${locale}/privacy-policy`}
                className="text-white/85 hover:text-[var(--theme-accent)] hover:underline underline-offset-4 transition-colors"
              >
                {t.footer.privacy}
              </Link>
            </li>
          </ul>
        </div>

        {/* Address, Phones & Portal Access */}
        <div className="space-y-4">
          <h3 className="text-xs font-semibold uppercase tracking-widest text-[var(--theme-accent)]">
            {t.contact.officeDetails}
          </h3>
          <div className="space-y-2.5 text-xs text-white/85 leading-relaxed">
            <p className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-[var(--theme-accent)] shrink-0 mt-0.5" />
              <span>{getSettingsText(settings, 'address', locale)}</span>
            </p>
            <p className="flex items-start gap-2">
              <Clock className="w-4 h-4 text-[var(--theme-accent)] shrink-0 mt-0.5" />
              <span>{getSettingsText(settings, 'officeHours', locale)}</span>
            </p>
            {phoneList.length > 0 && (
              <div className="flex items-start gap-2 tabular-nums-mono" dir="ltr">
                <Phone className="w-4 h-4 text-[var(--theme-accent)] shrink-0 mt-0.5" />
                <div className="flex flex-wrap gap-x-2 gap-y-1">
                  {phoneList.map((ph, idx) => (
                    <a
                      key={idx}
                      href={`tel:${ph.replace(/[^+\d]/g, '')}`}
                      className="hover:text-[var(--theme-accent)] transition-colors"
                    >
                      {ph}
                      {idx < phoneList.length - 1 ? ' ·' : ''}
                    </a>
                  ))}
                </div>
              </div>
            )}
            {settings?.email && (
              <p className="flex items-start gap-2">
                <Mail className="w-4 h-4 text-[var(--theme-accent)] shrink-0 mt-0.5" />
                <a href={`mailto:${settings.email}`} className="hover:text-[var(--theme-accent)] transition-colors">
                  {settings.email}
                </a>
              </p>
            )}
          </div>
          <Link
            to="/portal"
            className="inline-flex items-center gap-2 px-4 py-2 bg-[var(--theme-secondary)] hover:bg-white/15 border border-white/20 text-xs font-semibold text-white transition-colors btn-radius"
          >
            <ShieldCheck className="w-4 h-4 text-[var(--theme-accent)]" />
            <span>{t.common.portalSignIn}</span>
          </Link>
        </div>
      </div>

      <div className="relative border-t border-white/15 bg-black/20">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/75">
          <p>
            &copy; {new Date().getFullYear()} {getSettingsText(settings, 'copyright', locale)}
          </p>
          <div className="flex items-center gap-5">
            <Link to={`/${locale}/privacy-policy`} className="hover:text-[var(--theme-accent)] transition-colors">
              {t.footer.privacy}
            </Link>
            <Link to="/portal" className="hover:text-[var(--theme-accent)] transition-colors">
              {t.footer.portalAccess}
            </Link>
            <span>
              <h2>Developed by Mohammad Arman</h2>
            </span>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center gap-1 hover:text-[var(--theme-accent)] transition-colors cursor-pointer"
            >
              <span>{locale === 'bn' ? 'উপরে ফিরুন' : locale === 'ar' ? 'الأعلى' : 'Top'}</span>
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
