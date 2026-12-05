
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Globe,
  Menu,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { dictionary } from '../i18n/dictionary';
import {
  getInstitutionName,
  getNavLocalizedLabel,
  getSettingsText,
} from '../i18n/localize';
import type { Locale, NavItemNode } from '../types';

function resolveLocalizedHref(
  href: string,
  locale: Locale,
  isExternal: boolean
): string {
  if (isExternal || /^https?:\/\//i.test(href)) return href;
  if (href === '/portal' || href.startsWith('/portal')) return href;
  if (href === '/' || href === '') return `/${locale}`;
  if (/^\/(bn|en|ar)(\/|$)/.test(href)) return href;

  const clean = href.startsWith('/') ? href : `/${href}`;
  return `/${locale}${clean}`;
}

const LOCALE_OPTIONS: {
  code: Locale;
  label: string;
  native: string;
}[] = [
    { code: 'bn', label: 'Bangla', native: 'বাংলা' },
    { code: 'en', label: 'English', native: 'English' },
    { code: 'ar', label: 'Arabic', native: 'العربية' },
  ];

export function Header({ locale }: { locale: Locale }) {
  const { publicData, user, activeMode, toggleLocalThemeMode } =
    useAppContext();

  const location = useLocation();
  const t = dictionary[locale];
  const isRtl = locale === 'ar';

  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileExpandedId, setMobileExpandedId] = useState<string | null>(null);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const hamburgerBtnRef = useRef<HTMLButtonElement>(null);
  const drawerCloseBtnRef = useRef<HTMLButtonElement>(null);
  const langMenuRef = useRef<HTMLDivElement>(null);

  // Scroll state
  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };

    onScroll();

    window.addEventListener('scroll', onScroll, { passive: true });

    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close menus after route changes
  useEffect(() => {
    setOpenDropdown(null);
    setMobileOpen(false);
    setMobileExpandedId(null);
    setLangMenuOpen(false);
  }, [location.pathname]);

  // Escape key handling
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenDropdown(null);
        setLangMenuOpen(false);

        if (mobileOpen) {
          setMobileOpen(false);
          hamburgerBtnRef.current?.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);

    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  // Close language dropdown on outside click
  useEffect(() => {
    if (!langMenuOpen) return;

    const onClickOutside = (e: MouseEvent) => {
      if (
        langMenuRef.current &&
        !langMenuRef.current.contains(e.target as Node)
      ) {
        setLangMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', onClickOutside);

    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [langMenuOpen]);

  // Body scroll locking
  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden';

      requestAnimationFrame(() => {
        drawerCloseBtnRef.current?.focus();
      });
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  // Public settings and navigation
  const settings = publicData?.settings;

  const allNavigation: NavItemNode[] = publicData?.navigation || [];

  // Desktop navigation: preserve the existing header navigation filter.
  const headerNav: NavItemNode[] = allNavigation.filter(
    (item) => item.location === 'header' && item.visible !== false
  );
  if (!headerNav.some((item) => item.href.includes('/results'))) {
    headerNav.push({
      id: 'public-results-nav',
      location: 'header',
      label: {
        bn: 'ফলাফল',
        en: 'Results',
        ar: 'النتائج',
        arVerified: true,
      },
      href: '/results',
      isExternal: false,
      order: 900,
      visible: true,
    });
  }

  // Mobile navigation:
  // Use header items first. If the location field is missing or inconsistent,
  // fall back to visible non-footer navigation items.
  const mobileNav: NavItemNode[] =
    headerNav.length > 0
      ? headerNav
      : allNavigation.filter((item) => {
        const itemLocation = String(item.location || '').toLowerCase();

        return (
          item.visible !== false &&
          itemLocation !== 'footer' &&
          itemLocation !== 'footer-menu'
        );
      });

  const subPath = location.pathname.replace(/^\/(bn|en|ar)/, '') || '';

  const buildSwitchPath = (target: Locale) =>
    `/${target}${subPath}${location.search}${location.hash}`;

  const institutionTitle = getInstitutionName(settings, locale);
  const locationText = getSettingsText(settings, 'location', locale);

  const logoSrc =
    activeMode === 'dark' && settings?.alternateLogoUrl
      ? settings.alternateLogoUrl
      : settings?.primaryLogoUrl;

  // Active route helper
  const isItemActive = (item: NavItemNode) => {
    const resolvedHref = resolveLocalizedHref(
      item.href,
      locale,
      item.isExternal
    );

    const childActive = Boolean(
      item.children?.some((child) => {
        const childHref = resolveLocalizedHref(
          child.href,
          locale,
          child.isExternal
        );

        return (
          location.pathname === childHref ||
          location.pathname.startsWith(`${childHref}/`)
        );
      })
    );

    if (item.href === '/') {
      return (
        location.pathname === `/${locale}` ||
        location.pathname === `/${locale}/`
      );
    }

    return (
      location.pathname === resolvedHref ||
      location.pathname.startsWith(`${resolvedHref}/`) ||
      childActive
    );
  };

  const closeMobileDrawer = () => {
    setMobileOpen(false);
    setMobileExpandedId(null);
    hamburgerBtnRef.current?.focus();
  };

  return (
    <header
      className={`sticky top-0 z-50 border-b border-[var(--theme-border)] transition-shadow duration-200 ${scrolled
        ? 'bg-[var(--theme-surface)]/98 backdrop-blur-md shadow-sm'
        : 'bg-[var(--theme-surface)]/95 backdrop-blur-md'
        }`}
    >
      {/* Main Navigation Row */}
      <div
        className={`mx-auto flex max-w-[1320px] items-center justify-between gap-3 px-4 transition-all duration-200 sm:gap-4 sm:px-6 ${scrolled ? 'h-16 lg:h-17' : 'h-16 lg:h-20'
          }`}
      >
        {/* Madrasah Logo & Name */}
        <Link
          to={`/${locale}`}
          className="group flex min-w-0 items-center gap-2.5 sm:gap-3"
        >
          {logoSrc ? (
            <img
              src={logoSrc}
              alt={institutionTitle}
              className="h-9 w-9 shrink-0 border border-[var(--theme-border)] bg-white object-contain p-0.5 transition-transform duration-200 group-hover:scale-105 lg:h-11 lg:w-11 card-radius"
            />
          ) : (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-[var(--theme-accent)]/45 bg-[var(--theme-primary)] text-white transition-transform duration-200 group-hover:scale-105 lg:h-11 lg:w-11 btn-radius">
              <span className="font-arabic text-lg font-bold text-[var(--theme-accent)] lg:text-xl">
                م
              </span>
            </div>
          )}

          <div className="min-w-0">
            <span className="block truncate text-sm font-semibold leading-snug text-[var(--theme-primary)] transition-colors group-hover:text-[var(--theme-secondary)] sm:text-base">
              {institutionTitle}
            </span>

            {locationText && (
              <span className="hidden truncate text-[11px] text-[var(--theme-muted)] xl:block">
                {locationText}
              </span>
            )}
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav
          className="hidden items-center gap-0.5 lg:flex"
          aria-label="Main Navigation"
        >
          {headerNav.map((item) => {
            const hasChildren = Boolean(
              item.children && item.children.length > 0
            );

            const resolvedHref = resolveLocalizedHref(
              item.href,
              locale,
              item.isExternal
            );

            const itemLabel = getNavLocalizedLabel(
              item.label,
              item.href,
              locale
            );

            const active = isItemActive(item);

            if (!hasChildren) {
              return item.isExternal ? (
                <a
                  key={item.id}
                  href={resolvedHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="whitespace-nowrap px-3 py-2 text-sm font-medium text-[var(--theme-text)] transition-colors hover:text-[var(--theme-secondary)]"
                >
                  {itemLabel}
                </a>
              ) : (
                <Link
                  key={item.id}
                  to={resolvedHref}
                  className={`relative whitespace-nowrap px-3 py-2 text-sm font-medium transition-colors ${active
                    ? 'font-semibold text-[var(--theme-primary)]'
                    : 'text-[var(--theme-text)] hover:text-[var(--theme-secondary)]'
                    }`}
                >
                  <span>{itemLabel}</span>

                  {active && (
                    <motion.span
                      layoutId="header-active-nav"
                      transition={{
                        type: 'spring',
                        stiffness: 420,
                        damping: 34,
                      }}
                      className="absolute -bottom-0.5 start-3 end-3 h-[2px] bg-[var(--theme-accent)]"
                    />
                  )}
                </Link>
              );
            }

            const isDropdownOpen = openDropdown === item.id;
            const wideDropdown = (item.children?.length || 0) > 4;

            return (
              <div
                key={item.id}
                className="relative"
                onMouseEnter={() => setOpenDropdown(item.id)}
                onMouseLeave={() =>
                  setOpenDropdown((current) =>
                    current === item.id ? null : current
                  )
                }
              >
                <button
                  type="button"
                  onClick={() =>
                    setOpenDropdown((current) =>
                      current === item.id ? null : item.id
                    )
                  }
                  aria-expanded={isDropdownOpen}
                  className={`relative inline-flex cursor-pointer items-center gap-1 whitespace-nowrap px-3 py-2 text-sm font-medium transition-colors ${active
                    ? 'font-semibold text-[var(--theme-primary)]'
                    : 'text-[var(--theme-text)] hover:text-[var(--theme-secondary)]'
                    }`}
                >
                  <span>{itemLabel}</span>

                  <ChevronDown
                    className={`h-3.5 w-3.5 opacity-70 transition-transform duration-200 ${isDropdownOpen
                      ? 'rotate-180 text-[var(--theme-secondary)]'
                      : ''
                      }`}
                  />

                  {active && (
                    <motion.span
                      layoutId="header-active-nav"
                      transition={{
                        type: 'spring',
                        stiffness: 420,
                        damping: 34,
                      }}
                      className="absolute -bottom-0.5 start-3 end-3 h-[2px] bg-[var(--theme-accent)]"
                    />
                  )}
                </button>

                <AnimatePresence>
                  {isDropdownOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 4 }}
                      transition={{
                        duration: 0.16,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className={`absolute start-0 top-full z-50 pt-1.5 ${wideDropdown ? 'w-[440px]' : 'w-68'
                        }`}
                    >
                      <div className="overflow-hidden border border-[var(--theme-border)] bg-[var(--theme-surface)] shadow-xl card-radius">
                        <div className="flex items-center justify-between border-b border-[var(--theme-border)] bg-[var(--theme-sage)]/50 px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--theme-primary)]">
                          <span>{itemLabel}</span>

                          <Link
                            to={resolvedHref}
                            onClick={() => setOpenDropdown(null)}
                            className="text-[var(--theme-secondary)] hover:underline"
                          >
                            {locale === 'bn'
                              ? 'মূল পাতা'
                              : locale === 'ar'
                                ? 'نظرة عامة'
                                : 'Overview'}{' '}
                            →
                          </Link>
                        </div>

                        <div
                          className={`p-1.5 ${wideDropdown
                            ? 'grid grid-cols-2 gap-1'
                            : 'space-y-0.5'
                            }`}
                        >
                          {item.children!.map((child) => {
                            const childHref = resolveLocalizedHref(
                              child.href,
                              locale,
                              child.isExternal
                            );

                            const childLabel = getNavLocalizedLabel(
                              child.label,
                              child.href,
                              locale
                            );

                            const childIsActive =
                              location.pathname === childHref;

                            return child.isExternal ? (
                              <a
                                key={child.id}
                                href={childHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => setOpenDropdown(null)}
                                className="group/item flex items-center justify-between px-3 py-2 text-xs text-[var(--theme-text)] transition-colors hover:bg-[var(--theme-sage)]/60 hover:text-[var(--theme-primary)] sm:text-sm btn-radius"
                              >
                                <span>{childLabel}</span>

                                <ChevronRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover/item:opacity-70 rtl:rotate-180" />
                              </a>
                            ) : (
                              <Link
                                key={child.id}
                                to={childHref}
                                onClick={() => setOpenDropdown(null)}
                                className={`group/item flex items-center justify-between px-3 py-2 text-xs transition-colors sm:text-sm btn-radius ${childIsActive
                                  ? 'bg-[var(--theme-sage)] font-semibold text-[var(--theme-primary)]'
                                  : 'text-[var(--theme-text)] hover:bg-[var(--theme-sage)]/60 hover:text-[var(--theme-primary)]'
                                  }`}
                              >
                                <span>{childLabel}</span>

                                <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-0 transition-opacity group-hover/item:opacity-70 rtl:rotate-180" />
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </nav>

        {/* Header Actions */}
        <div className="flex shrink-0 items-center gap-2">
          {/* Desktop Theme Toggle */}
          <button
            type="button"
            onClick={toggleLocalThemeMode}
            aria-label={
              activeMode === 'dark'
                ? 'Switch to light mode'
                : 'Switch to dark mode'
            }
            className="hidden min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center border border-[var(--theme-border)] text-[var(--theme-text)] transition-colors hover:border-[var(--theme-secondary)] hover:text-[var(--theme-secondary)] lg:flex btn-radius"
          >
            {activeMode === 'dark' ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          {/* Language Selector */}
          <div className="relative" ref={langMenuRef}>
            <button
              type="button"
              onClick={() => setLangMenuOpen((value) => !value)}
              aria-label="Select Language"
              aria-expanded={langMenuOpen}
              aria-haspopup="menu"
              className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-1.5 border border-[var(--theme-border)] px-2.5 py-1.5 text-xs font-semibold text-[var(--theme-text)] transition-colors hover:border-[var(--theme-secondary)] hover:text-[var(--theme-secondary)] lg:min-h-[40px] lg:min-w-0 lg:px-3 btn-radius"
            >
              <Globe className="h-5 w-5 lg:h-3.5 lg:w-3.5" />

              <span className="hidden lg:inline">
                {LOCALE_OPTIONS.find((item) => item.code === locale)?.native}
              </span>

              <ChevronDown className="hidden h-3 w-3 opacity-70 lg:inline" />
            </button>

            <AnimatePresence>
              {langMenuOpen && (
                <motion.div
                  role="menu"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={{ duration: 0.14 }}
                  className="absolute end-0 top-full z-50 mt-1.5 w-44 border border-[var(--theme-border)] bg-[var(--theme-surface)] p-1 shadow-xl card-radius"
                >
                  {LOCALE_OPTIONS.map((opt) => {
                    const isCurrent = opt.code === locale;

                    return (
                      <Link
                        key={opt.code}
                        to={buildSwitchPath(opt.code)}
                        role="menuitem"
                        onClick={() => setLangMenuOpen(false)}
                        className={`flex items-center justify-between px-3 py-2 text-xs transition-colors btn-radius ${isCurrent
                          ? 'bg-[var(--theme-sage)] font-semibold text-[var(--theme-primary)]'
                          : 'text-[var(--theme-text)] hover:bg-[var(--theme-sage)]/50'
                          }`}
                      >
                        <span>{opt.native}</span>

                        <span className="text-[10px] uppercase text-[var(--theme-muted)]">
                          {isCurrent ? (
                            <Check className="h-3.5 w-3.5 text-[var(--theme-primary)]" />
                          ) : (
                            opt.code
                          )}
                        </span>
                      </Link>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Desktop Apply Now */}
          <Link
            to={`/${locale}/admissions/apply`}
            className="hidden min-h-[40px] items-center rounded-md bg-[var(--theme-secondary)] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--theme-primary)] lg:inline-flex btn-radius"
          >
            {t.nav.applyNow}
          </Link>

          {/* Mobile Hamburger */}
          <button
            ref={hamburgerBtnRef}
            type="button"
            onClick={() => {
              setMobileOpen((value) => !value);
              setMobileExpandedId(null);
            }}
            className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center border border-[var(--theme-border)] text-[var(--theme-text)] lg:hidden btn-radius"
            aria-label={mobileOpen ? t.nav.close : t.nav.menu}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation-drawer"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div
            className="fixed inset-0 z-[60] lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label={t.nav.menu}
          >
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={closeMobileDrawer}
              className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
            />

            {/* Drawer Panel */}
            <motion.div
              id="mobile-navigation-drawer"
              initial={{ x: isRtl ? '-100%' : '100%' }}
              animate={{ x: 0 }}
              exit={{ x: isRtl ? '-100%' : '100%' }}
              transition={{
                duration: 0.22,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="fixed inset-y-0 end-0 flex h-dvh w-full max-w-sm flex-col border-s border-[var(--theme-border)] bg-[var(--theme-surface)] text-[var(--theme-text)] shadow-2xl"
            >
              {/* Drawer Header */}
              <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--theme-border)] bg-[var(--theme-canvas)] px-4 py-3.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center bg-[var(--theme-primary)] text-white btn-radius">
                    <span className="font-arabic text-base font-bold text-[var(--theme-accent)]">
                      م
                    </span>
                  </div>

                  <span className="truncate text-sm font-semibold text-[var(--theme-primary)]">
                    {institutionTitle}
                  </span>
                </div>

                <button
                  ref={drawerCloseBtnRef}
                  type="button"
                  onClick={closeMobileDrawer}
                  aria-label={t.nav.close}
                  className="flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center border border-[var(--theme-border)] btn-radius"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Main Mobile Navigation */}
              <nav
                className="min-h-0 w-full flex-1 overflow-y-auto overscroll-contain px-4 py-3"
                aria-label="Mobile Navigation"
              >
                {mobileNav.length > 0 ? (
                  <div className="space-y-1">
                    {mobileNav.map((item) => {
                      const resolvedHref = resolveLocalizedHref(
                        item.href,
                        locale,
                        item.isExternal
                      );

                      const itemLabel = getNavLocalizedLabel(
                        item.label,
                        item.href,
                        locale
                      );

                      const hasChildren = Boolean(
                        item.children && item.children.length > 0
                      );

                      const isExpanded = mobileExpandedId === item.id;
                      const isActive = isItemActive(item);

                      return (
                        <div
                          key={item.id}
                          className="border-b border-[var(--theme-border)]/70 pb-1 last:border-b-0"
                        >
                          <div className="flex min-h-[44px] items-center justify-between gap-1.5">
                            {item.isExternal ? (
                              <a
                                href={resolvedHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={closeMobileDrawer}
                                className="flex-1 px-2.5 py-2 text-sm font-semibold text-[var(--theme-primary)] btn-radius"
                              >
                                {itemLabel}
                              </a>
                            ) : (
                              <Link
                                to={resolvedHref}
                                onClick={closeMobileDrawer}
                                className={`flex-1 px-2.5 py-2 text-sm font-semibold transition-colors btn-radius ${isActive
                                  ? 'bg-[var(--theme-sage)] text-[var(--theme-primary)]'
                                  : 'text-[var(--theme-primary)] hover:bg-[var(--theme-sage)]/45'
                                  }`}
                              >
                                {itemLabel}
                              </Link>
                            )}

                            {/* Independent Submenu Toggle */}
                            {hasChildren && (
                              <button
                                type="button"
                                onClick={() =>
                                  setMobileExpandedId((current) =>
                                    current === item.id ? null : item.id
                                  )
                                }
                                aria-expanded={isExpanded}
                                aria-controls={`mobile-submenu-${item.id}`}
                                aria-label={
                                  isExpanded
                                    ? 'Collapse section'
                                    : 'Expand section'
                                }
                                className="flex min-h-[40px] min-w-[44px] cursor-pointer items-center justify-center text-[var(--theme-muted)] transition-colors hover:text-[var(--theme-primary)] btn-radius"
                              >
                                <ChevronDown
                                  className={`h-4 w-4 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''
                                    }`}
                                />
                              </button>
                            )}
                          </div>

                          {/* Submenu */}
                          <AnimatePresence initial={false}>
                            {hasChildren && isExpanded && (
                              <motion.div
                                id={`mobile-submenu-${item.id}`}
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.2 }}
                                className="overflow-hidden"
                              >
                                <div className="space-y-0.5 pb-2 pt-0.5 ps-4">
                                  {item.children!.map((child) => {
                                    const childHref = resolveLocalizedHref(
                                      child.href,
                                      locale,
                                      child.isExternal
                                    );

                                    const childLabel = getNavLocalizedLabel(
                                      child.label,
                                      child.href,
                                      locale
                                    );

                                    const childIsActive =
                                      location.pathname === childHref ||
                                      location.pathname.startsWith(
                                        `${childHref}/`
                                      );

                                    return child.isExternal ? (
                                      <a
                                        key={child.id}
                                        href={childHref}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        onClick={closeMobileDrawer}
                                        className="flex min-h-[40px] items-center px-2.5 py-1.5 text-xs text-[var(--theme-muted)] transition-colors hover:text-[var(--theme-secondary)] sm:text-sm btn-radius"
                                      >
                                        {childLabel}
                                      </a>
                                    ) : (
                                      <Link
                                        key={child.id}
                                        to={childHref}
                                        onClick={closeMobileDrawer}
                                        className={`flex min-h-[40px] items-center px-2.5 py-1.5 text-xs transition-colors sm:text-sm btn-radius ${childIsActive
                                          ? 'bg-[var(--theme-sage)]/75 font-semibold text-[var(--theme-primary)]'
                                          : 'text-[var(--theme-muted)] hover:text-[var(--theme-secondary)]'
                                          }`}
                                      >
                                        {childLabel}
                                      </Link>
                                    );
                                  })}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="px-2 py-4 text-sm text-[var(--theme-muted)]">
                    {locale === 'bn'
                      ? 'কোনো নেভিগেশন মেনু পাওয়া যায়নি।'
                      : locale === 'ar'
                        ? 'لا توجد عناصر قائمة متاحة.'
                        : 'No navigation items are available.'}
                  </p>
                )}
              </nav>

              {/* Drawer Footer */}
              <div className="shrink-0 space-y-3 border-t border-[var(--theme-border)] bg-[var(--theme-canvas)] p-4">
                {/* Language Switcher and Theme */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {LOCALE_OPTIONS.map((opt) => (
                      <Link
                        key={opt.code}
                        to={buildSwitchPath(opt.code)}
                        onClick={() => setMobileOpen(false)}
                        className={`border px-2.5 py-1.5 text-xs font-semibold btn-radius ${opt.code === locale
                          ? 'border-[var(--theme-primary)] bg-[var(--theme-primary)] text-white'
                          : 'border-[var(--theme-border)] bg-[var(--theme-surface)] text-[var(--theme-text)]'
                          }`}
                      >
                        {opt.native}
                      </Link>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={toggleLocalThemeMode}
                    aria-label={
                      activeMode === 'dark'
                        ? 'Switch to light mode'
                        : 'Switch to dark mode'
                    }
                    className="flex min-h-[38px] min-w-[38px] cursor-pointer items-center justify-center border border-[var(--theme-border)] bg-[var(--theme-surface)] btn-radius"
                  >
                    {activeMode === 'dark' ? (
                      <Sun className="h-4 w-4" />
                    ) : (
                      <Moon className="h-4 w-4" />
                    )}
                  </button>
                </div>

                {/* Apply Now and Portal */}
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to={`/${locale}/admissions/apply`}
                    onClick={() => setMobileOpen(false)}
                    className="flex min-h-[44px] items-center justify-center bg-[var(--theme-secondary)] px-3 py-2.5 text-center text-xs font-semibold text-white sm:text-sm btn-radius"
                  >
                    {t.nav.applyNow}
                  </Link>

                  <Link
                    to="/portal"
                    onClick={() => setMobileOpen(false)}
                    className="flex min-h-[44px] items-center justify-center border border-[var(--theme-border)] bg-[var(--theme-surface)] px-3 py-2.5 text-center text-xs font-semibold text-[var(--theme-text)] sm:text-sm btn-radius"
                  >
                    {user
                      ? `${user.name.split(' ')[0]} · ${t.nav.portal}`
                      : t.nav.portal}
                  </Link>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </header>
  );
}
