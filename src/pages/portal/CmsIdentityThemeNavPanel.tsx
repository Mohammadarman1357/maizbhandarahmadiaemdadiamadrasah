import { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Image as ImageIcon,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import { apiRequest } from '../../lib/api';
import type {
  AdminWorkspaceData,
  MediaAsset,
  NavItemNode,
  SiteSettings,
  ThemePalette,
  ThemeSettings,
} from './PortalTypes';
import { hasPerm } from './PortalTypes';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [0, 0, 0];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

const THEME_PRESETS: { name: string; light: ThemePalette; dark: ThemePalette }[] = [
  {
    name: 'Maizbhandar Heritage Ivory',
    light: {
      canvas: '#FAF8F1',
      surface: '#FFFFFF',
      sage: '#E7EFE8',
      text: '#252A27',
      mutedText: '#5A645E',
      border: '#E2DFD5',
      primary: '#174C3C',
      primaryDark: '#10382C',
      secondary: '#287A5A',
      highlight: '#B86F55',
      accent: '#C5A15B',
    },
    dark: {
      canvas: '#0F1613',
      surface: '#17211C',
      sage: '#1D2C24',
      text: '#F5F3EC',
      mutedText: '#AAB5AE',
      border: '#283930',
      primary: '#287A5A',
      primaryDark: '#12362B',
      secondary: '#389974',
      highlight: '#CC8267',
      accent: '#C5A15B',
    },
  },
  {
    name: 'Darbar Parchment & Soft Sage',
    light: {
      canvas: '#F6F3EA',
      surface: '#FFFFFF',
      sage: '#E2EBE4',
      text: '#222724',
      mutedText: '#58615B',
      border: '#DBD5C7',
      primary: '#164638',
      primaryDark: '#0D2E24',
      secondary: '#256E52',
      highlight: '#AC654D',
      accent: '#B8944D',
    },
    dark: {
      canvas: '#101613',
      surface: '#18211C',
      sage: '#1F2C25',
      text: '#F4F1E8',
      mutedText: '#A8B1AB',
      border: '#2B3A32',
      primary: '#2A7C5E',
      primaryDark: '#14382C',
      secondary: '#3B9473',
      highlight: '#C67D63',
      accent: '#C5A15B',
    },
  },
  {
    name: 'Pure White & Deep Emerald',
    light: {
      canvas: '#FFFFFF',
      surface: '#FAF8F1',
      sage: '#E7EFE8',
      text: '#252A27',
      mutedText: '#525C56',
      border: '#E4E2D9',
      primary: '#174C3C',
      primaryDark: '#0E3227',
      secondary: '#287A5A',
      highlight: '#B86F55',
      accent: '#C5A15B',
    },
    dark: {
      canvas: '#0D1411',
      surface: '#151E1A',
      sage: '#1B2822',
      text: '#F4F5F2',
      mutedText: '#A3AEA8',
      border: '#26352E',
      primary: '#287A5A',
      primaryDark: '#13372C',
      secondary: '#3AA17B',
      highlight: '#CE8368',
      accent: '#C5A15B',
    },
  },
];

export function MediaPickerModal({
  open,
  media,
  onClose,
  onSelect,
}: {
  open: boolean;
  media: MediaAsset[];
  onClose: () => void;
  onSelect: (url: string) => void;
}) {
  const [filter, setFilter] = useState<'all' | 'image' | 'document'>('all');
  const [search, setSearch] = useState('');

  if (!open) return null;

  const filtered = media.filter((m) => {
    if (filter !== 'all' && m.category !== filter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      m.title.bn.toLowerCase().includes(q) ||
      m.title.en.toLowerCase().includes(q) ||
      m.folder.toLowerCase().includes(q) ||
      m.url.toLowerCase().includes(q)
    );
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl max-h-[85vh] bg-[var(--theme-canvas)] border border-[var(--theme-border)] card-radius shadow-2xl flex flex-col">
        <div className="p-4 border-b border-[var(--theme-border)] flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-semibold text-base">Select from Institutional Media Library</h3>
          <div className="flex items-center gap-2">
            <input
              type="search"
              placeholder="Search media..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="px-3 py-1.5 text-xs border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
            />
            {(['all', 'image', 'document'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className={`px-2.5 py-1 text-xs capitalize cursor-pointer btn-radius border ${
                  filter === cat
                    ? 'bg-[var(--theme-primary)] text-white border-[var(--theme-primary)]'
                    : 'border-[var(--theme-border)]'
                }`}
              >
                {cat}
              </button>
            ))}
            <button type="button" onClick={onClose} className="p-1.5 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="p-4 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {filtered.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelect(item.url);
                onClose();
              }}
              className="text-left border border-[var(--theme-border)] hover:border-[var(--theme-primary)] p-2 bg-[var(--theme-surface)] card-radius cursor-pointer space-y-2 transition-colors"
            >
              {item.category === 'image' ? (
                <img
                  src={item.url}
                  alt={item.alt.en || item.title.en}
                  className="w-full h-24 object-cover bg-black/5"
                />
              ) : (
                <div className="w-full h-24 flex items-center justify-center bg-[var(--theme-primary)]/10 text-xs font-semibold text-[var(--theme-primary)]">
                  DOCUMENT ({item.mimeType.split('/')[1]?.toUpperCase() || 'FILE'})
                </div>
              )}
              <div className="text-xs font-medium truncate">{item.title.en || item.title.bn}</div>
              <div className="text-[10px] text-[var(--theme-muted)] truncate">{item.folder}</div>
            </button>
          ))}
          {filtered.length === 0 && (
            <div className="col-span-full py-10 text-center text-xs text-[var(--theme-muted)]">
              No matching assets. Upload new files in the Media Library tab.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function CmsIdentityThemeNavPanel({
  data,
  onRefresh,
}: {
  data: AdminWorkspaceData;
  onRefresh: () => void;
}) {
  const { user, refreshPublicData } = useAppContext();
  const canIdentity = hasPerm(user, 'cms:identity');
  const canTheme = hasPerm(user, 'cms:theme');
  const canNav = hasPerm(user, 'cms:navigation');

  const [subTab, setSubTab] = useState<'identity' | 'theme' | 'navigation'>(
    canIdentity ? 'identity' : canTheme ? 'theme' : 'navigation'
  );

  const [settings, setSettings] = useState<SiteSettings>(() => data.settings);
  const [secondaryPhonesText, setSecondaryPhonesText] = useState(
    (data.settings.secondaryPhones || []).join(', ')
  );
  const [theme, setTheme] = useState<ThemeSettings>(() => data.theme);
  const [navItems, setNavItems] = useState<NavItemNode[]>(() => data.navigation);

  const [pickerTarget, setPickerTarget] = useState<
    null | 'primaryLogoUrl' | 'alternateLogoUrl' | 'faviconUrl' | 'ogImageUrl'
  >(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setSettings(data.settings);
    setSecondaryPhonesText((data.settings.secondaryPhones || []).join(', '));
  }, [data.settings]);

  useEffect(() => {
    setTheme(data.theme);
  }, [data.theme]);

  useEffect(() => {
    setNavItems(data.navigation);
  }, [data.navigation]);

  const saveIdentity = async () => {
    try {
      setSaving(true);
      const payload: SiteSettings = {
        ...settings,
        secondaryPhones: secondaryPhonesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      };
      await apiRequest('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      await refreshPublicData();
      onRefresh();
      await Swal.fire({ icon: 'success', title: 'Website Identity Saved', confirmButtonColor: '#174C3C' });
    } catch (err) {
      await Swal.fire({
        icon: 'error',
        title: 'Save Failed',
        text: err instanceof Error ? err.message : 'Failed',
        confirmButtonColor: '#174C3C',
      });
    } finally {
      setSaving(false);
    }
  };

  const saveTheme = async () => {
    try {
      setSaving(true);
      await apiRequest('/api/admin/theme', {
        method: 'PUT',
        body: JSON.stringify({
          activePresetName: theme.activePresetName,
          mode: theme.mode,
          light: theme.light,
          dark: theme.dark,
          typography: theme.typography,
          buttonStyle: theme.buttonStyle,
          surfaceRadiusPx: theme.surfaceRadiusPx,
        }),
      });
      await refreshPublicData();
      onRefresh();
      await Swal.fire({ icon: 'success', title: 'Theme Studio Applied Live', confirmButtonColor: '#174C3C' });
    } catch (err) {
      await Swal.fire({
        icon: 'error',
        title: 'Theme Error',
        text: err instanceof Error ? err.message : 'Failed',
        confirmButtonColor: '#174C3C',
      });
    } finally {
      setSaving(false);
    }
  };

  const resetTheme = async () => {
    const confirm = await Swal.fire({
      icon: 'warning',
      title: 'Reset Theme to Institutional Defaults?',
      showCancelButton: true,
      confirmButtonColor: '#174C3C',
    });
    if (!confirm.isConfirmed) return;
    try {
      const res = await apiRequest<{ theme: ThemeSettings }>('/api/admin/theme/reset', {
        method: 'POST',
      });
      setTheme(res.theme);
      await refreshPublicData();
      onRefresh();
      await Swal.fire({ icon: 'success', title: 'Theme Reset', confirmButtonColor: '#174C3C' });
    } catch (err) {
      await Swal.fire({
        icon: 'error',
        title: 'Error',
        text: err instanceof Error ? err.message : 'Failed',
        confirmButtonColor: '#174C3C',
      });
    }
  };

  const saveNavigation = async () => {
    try {
      setSaving(true);
      const normalized = navItems.map((item, idx) => ({
        ...item,
        order: idx + 1,
        children: item.children?.map((ch, cIdx) => ({ ...ch, order: cIdx + 1 })),
      }));
      await apiRequest('/api/admin/navigation', {
        method: 'PUT',
        body: JSON.stringify({ items: normalized }),
      });
      await refreshPublicData();
      onRefresh();
      await Swal.fire({ icon: 'success', title: 'Navigation Menus Saved', confirmButtonColor: '#174C3C' });
    } catch (err) {
      await Swal.fire({
        icon: 'error',
        title: 'Navigation Error',
        text: err instanceof Error ? err.message : 'Failed',
        confirmButtonColor: '#174C3C',
      });
    } finally {
      setSaving(false);
    }
  };

  const moveNavNode = (id: string, dir: -1 | 1) => {
    const idx = navItems.findIndex((i) => i.id === id);
    if (idx < 0) return;
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= navItems.length) return;
    const copy = [...navItems];
    const [moved] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, moved);
    setNavItems(copy);
  };

  const lightPrimaryContrast = contrastRatio(theme.light.primary, '#FFFFFF');
  const lightTextContrast = contrastRatio(theme.light.text, theme.light.canvas);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-1.5 bg-[var(--theme-canvas)] p-1.5 border border-[var(--theme-border)] w-fit card-radius">
        {canIdentity && (
          <button
            type="button"
            onClick={() => setSubTab('identity')}
            className={`px-3.5 py-2 text-xs font-semibold cursor-pointer btn-radius ${
              subTab === 'identity' ? 'bg-[var(--theme-primary)] text-white' : 'hover:bg-[var(--theme-surface)]'
            }`}
          >
            Website Identity & Metadata
          </button>
        )}
        {canTheme && (
          <button
            type="button"
            onClick={() => setSubTab('theme')}
            className={`px-3.5 py-2 text-xs font-semibold cursor-pointer btn-radius ${
              subTab === 'theme' ? 'bg-[var(--theme-primary)] text-white' : 'hover:bg-[var(--theme-surface)]'
            }`}
          >
            Theme Studio & Typography
          </button>
        )}
        {canNav && (
          <button
            type="button"
            onClick={() => setSubTab('navigation')}
            className={`px-3.5 py-2 text-xs font-semibold cursor-pointer btn-radius ${
              subTab === 'navigation' ? 'bg-[var(--theme-primary)] text-white' : 'hover:bg-[var(--theme-surface)]'
            }`}
          >
            Header & Footer Navigation
          </button>
        )}
      </div>

      {/* TAB 1: WEBSITE IDENTITY & METADATA */}
      {subTab === 'identity' && canIdentity && (
        <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] p-6 space-y-6 card-radius">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--theme-border)] pb-4">
            <div>
              <h2 className="font-semibold text-base">Website Identity, Logos & Global Metadata</h2>
              <p className="text-xs text-[var(--theme-muted)]">
                Every brand label, logo, Arabic invocation, contact phone, and SEO default updates immediately across /bn and /en.
              </p>
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={() => void saveIdentity()}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[var(--theme-primary)] text-white text-xs font-semibold cursor-pointer btn-radius"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save Website Identity'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Institution Name (Bangla)</label>
              <input
                value={settings.institutionName.bn}
                onChange={(e) =>
                  setSettings({ ...settings, institutionName: { ...settings.institutionName, bn: e.target.value } })
                }
                className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Institution Name (English)</label>
              <input
                value={settings.institutionName.en}
                onChange={(e) =>
                  setSettings({ ...settings, institutionName: { ...settings.institutionName, en: e.target.value } })
                }
                className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Short Name (Bangla)</label>
              <input
                value={settings.shortName.bn}
                onChange={(e) => setSettings({ ...settings, shortName: { ...settings.shortName, bn: e.target.value } })}
                className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Short Name (English)</label>
              <input
                value={settings.shortName.en}
                onChange={(e) => setSettings({ ...settings, shortName: { ...settings.shortName, en: e.target.value } })}
                className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Arabic Bismillah</label>
              <input
                dir="rtl"
                value={settings.bismillahArabic}
                onChange={(e) => setSettings({ ...settings, bismillahArabic: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] font-arabic btn-radius"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Arabic Madrasah Name</label>
              <input
                dir="rtl"
                value={settings.arabicName}
                onChange={(e) => setSettings({ ...settings, arabicName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] font-arabic btn-radius"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Quranic Tagline (Bangla)</label>
              <textarea
                rows={2}
                value={settings.tagline.bn}
                onChange={(e) => setSettings({ ...settings, tagline: { ...settings.tagline, bn: e.target.value } })}
                className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Quranic Tagline (English)</label>
              <textarea
                rows={2}
                value={settings.tagline.en}
                onChange={(e) => setSettings({ ...settings, tagline: { ...settings.tagline, en: e.target.value } })}
                className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Founder Attribution (Bangla)</label>
              <input
                value={settings.founderAttribution.bn}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    founderAttribution: { ...settings.founderAttribution, bn: e.target.value },
                  })
                }
                className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Founder Attribution (English)</label>
              <input
                value={settings.founderAttribution.en}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    founderAttribution: { ...settings.founderAttribution, en: e.target.value },
                  })
                }
                className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
              />
            </div>
          </div>

          {/* Brand Logos & Favicon */}
          <div className="border-t border-[var(--theme-border)] pt-5 space-y-4">
            <h3 className="font-semibold text-sm">Official Logos, Dark Mode Logo & Favicon</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(['primaryLogoUrl', 'alternateLogoUrl', 'faviconUrl'] as const).map((field) => (
                <div key={field} className="p-3 border border-[var(--theme-border)] bg-[var(--theme-surface)] card-radius space-y-2">
                  <label className="block text-xs font-semibold">
                    {field === 'primaryLogoUrl'
                      ? 'Primary Logo URL (Blank = Official Arabic Emblem)'
                      : field === 'alternateLogoUrl'
                      ? 'Alternate / Dark-Background Logo URL'
                      : 'Favicon URL (.png / .ico)'}
                  </label>
                  <div className="flex gap-2">
                    <input
                      value={settings[field]}
                      onChange={(e) => setSettings({ ...settings, [field]: e.target.value })}
                      placeholder="/api/files/... or https://..."
                      className="flex-1 px-2.5 py-1.5 text-xs border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
                    />
                    <button
                      type="button"
                      onClick={() => setPickerTarget(field)}
                      className="px-3 py-1.5 text-xs border border-[var(--theme-border)] bg-[var(--theme-canvas)] hover:border-[var(--theme-primary)] cursor-pointer btn-radius inline-flex items-center gap-1"
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      Pick
                    </button>
                  </div>
                </div>
              ))}
              <div className="p-3 border border-[var(--theme-border)] bg-[var(--theme-surface)] card-radius space-y-2">
                <label className="block text-xs font-semibold">Default Social Share / OG Image</label>
                <div className="flex gap-2">
                  <input
                    value={settings.seoDefaults.ogImageUrl}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        seoDefaults: { ...settings.seoDefaults, ogImageUrl: e.target.value },
                      })
                    }
                    className="flex-1 px-2.5 py-1.5 text-xs border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
                  />
                  <button
                    type="button"
                    onClick={() => setPickerTarget('ogImageUrl')}
                    className="px-3 py-1.5 text-xs border border-[var(--theme-border)] bg-[var(--theme-canvas)] cursor-pointer btn-radius"
                  >
                    Pick
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Contact, Phones, Address & Announcement */}
          <div className="border-t border-[var(--theme-border)] pt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Primary Institutional Phone</label>
              <input
                value={settings.phone}
                onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] tabular-nums-mono btn-radius"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Secondary Phones (Comma Separated)</label>
              <input
                value={secondaryPhonesText}
                onChange={(e) => setSecondaryPhonesText(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] tabular-nums-mono btn-radius"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Official Institutional Email</label>
              <input
                value={settings.email}
                onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                placeholder="Configure official @domain email"
                className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Address (Bangla)</label>
              <input
                value={settings.address.bn}
                onChange={(e) => setSettings({ ...settings, address: { ...settings.address, bn: e.target.value } })}
                className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Address (English)</label>
              <input
                value={settings.address.en}
                onChange={(e) => setSettings({ ...settings, address: { ...settings.address, en: e.target.value } })}
                className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Office Hours (English)</label>
              <input
                value={settings.officeHours.en}
                onChange={(e) =>
                  setSettings({ ...settings, officeHours: { ...settings.officeHours, en: e.target.value } })
                }
                className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Top Bar Announcement (Bangla)</label>
              <input
                value={settings.announcement.bn}
                onChange={(e) =>
                  setSettings({ ...settings, announcement: { ...settings.announcement, bn: e.target.value } })
                }
                className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Top Bar Announcement (English)</label>
              <input
                value={settings.announcement.en}
                onChange={(e) =>
                  setSettings({ ...settings, announcement: { ...settings.announcement, en: e.target.value } })
                }
                className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Facebook Page URL</label>
              <input
                value={settings.socialLinks.facebook}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    socialLinks: { ...settings.socialLinks, facebook: e.target.value },
                  })
                }
                className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: THEME STUDIO */}
      {subTab === 'theme' && canTheme && (
        <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] p-6 space-y-6 card-radius">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--theme-border)] pb-4">
            <div className="flex items-center gap-2">
              <Palette className="w-5 h-5 text-[var(--theme-primary)]" />
              <div>
                <h2 className="font-semibold text-base">Theme Studio — Colors, Typography & Component Tokens</h2>
                <p className="text-xs text-[var(--theme-muted)]">
                  Live CSS variable injection across the bilingual website, with automatic contrast checks & revision snapshot.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void resetTheme()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs border border-[var(--theme-border)] cursor-pointer btn-radius"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Defaults
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void saveTheme()}
                className="inline-flex items-center gap-1.5 px-5 py-2 bg-[var(--theme-primary)] text-white text-xs font-semibold cursor-pointer btn-radius"
              >
                <Save className="w-3.5 h-3.5" />
                {saving ? 'Applying...' : 'Publish Theme'}
              </button>
            </div>
          </div>

          {/* Preset Bar & Accessibility Check */}
          <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-[var(--theme-surface)] border border-[var(--theme-border)] card-radius">
            <div className="flex flex-wrap gap-2 items-center">
              <span className="text-xs font-semibold text-[var(--theme-muted)] mr-1">Presets:</span>
              {THEME_PRESETS.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() =>
                    setTheme({
                      ...theme,
                      activePresetName: p.name,
                      light: p.light,
                      dark: p.dark,
                    })
                  }
                  className={`px-3 py-1.5 text-xs border cursor-pointer btn-radius flex items-center gap-1.5 ${
                    theme.activePresetName === p.name
                      ? 'border-[var(--theme-primary)] bg-[var(--theme-primary)]/10 font-semibold'
                      : 'border-[var(--theme-border)] bg-[var(--theme-canvas)]'
                  }`}
                >
                  <span className="w-2.5 h-2.5 inline-block rounded-full" style={{ backgroundColor: p.light.primary }} />
                  <span className="w-2.5 h-2.5 inline-block rounded-full" style={{ backgroundColor: p.light.accent }} />
                  <span>{p.name}</span>
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-3 text-xs">
              <span
                className={`px-2.5 py-1 border btn-radius tabular-nums-mono ${
                  lightPrimaryContrast >= 4.5 ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-amber-300 bg-amber-50 text-amber-900'
                }`}
              >
                Button Contrast: {lightPrimaryContrast.toFixed(1)}:1 {lightPrimaryContrast >= 4.5 ? '(WCAG AA)' : '(Low)'}
              </span>
              <span
                className={`px-2.5 py-1 border btn-radius tabular-nums-mono ${
                  lightTextContrast >= 4.5 ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-amber-300 bg-amber-50 text-amber-900'
                }`}
              >
                Body Contrast: {lightTextContrast.toFixed(1)}:1
              </span>
            </div>
          </div>

          {/* Color Tokens (Light & Dark) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {(['light', 'dark'] as const).map((modeKey) => (
              <div key={modeKey} className="p-4 border border-[var(--theme-border)] card-radius space-y-3">
                <h3 className="font-semibold text-sm uppercase tracking-wider text-[var(--theme-primary)]">
                  {modeKey === 'light' ? 'Light Mode Palette' : 'Dark Mode Palette'}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(Object.keys(theme[modeKey]) as (keyof ThemePalette)[]).map((tokenKey) => (
                    <div key={tokenKey} className="space-y-1">
                      <label className="block text-[11px] font-medium capitalize text-[var(--theme-muted)]">
                        {tokenKey}
                      </label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={theme[modeKey][tokenKey]}
                          onChange={(e) =>
                            setTheme({
                              ...theme,
                              [modeKey]: { ...theme[modeKey], [tokenKey]: e.target.value },
                            })
                          }
                          className="w-8 h-8 border border-[var(--theme-border)] cursor-pointer p-0 bg-transparent"
                        />
                        <input
                          value={theme[modeKey][tokenKey]}
                          onChange={(e) =>
                            setTheme({
                              ...theme,
                              [modeKey]: { ...theme[modeKey], [tokenKey]: e.target.value },
                            })
                          }
                          className="w-full px-2 py-1 text-xs border border-[var(--theme-border)] bg-[var(--theme-canvas)] tabular-nums-mono btn-radius"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Typography, Mode & Shape Tokens */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 border-t border-[var(--theme-border)] pt-5">
            <div>
              <label className="block text-xs font-medium mb-1">Default Public Mode</label>
              <select
                value={theme.mode}
                onChange={(e) => setTheme({ ...theme, mode: e.target.value as 'light' | 'dark' })}
                className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
              >
                <option value="light">Light Editorial Default</option>
                <option value="dark">Dark Mode Default</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Bangla Font Family</label>
              <select
                value={theme.typography.banglaFont}
                onChange={(e) =>
                  setTheme({
                    ...theme,
                    typography: {
                      ...theme.typography,
                      banglaFont: e.target.value as ThemeSettings['typography']['banglaFont'],
                    },
                  })
                }
                className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
              >
                <option value="Hind Siliguri">Hind Siliguri</option>
                <option value="Noto Sans Bengali">Noto Sans Bengali</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">English Font Family</label>
              <select
                value={theme.typography.englishFont}
                onChange={(e) =>
                  setTheme({
                    ...theme,
                    typography: {
                      ...theme.typography,
                      englishFont: e.target.value as ThemeSettings['typography']['englishFont'],
                    },
                  })
                }
                className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
              >
                <option value="Poppins">Poppins</option>
                <option value="Inter">Inter</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Editorial Display Font</label>
              <select
                value={theme.typography.editorialFont}
                onChange={(e) =>
                  setTheme({
                    ...theme,
                    typography: {
                      ...theme.typography,
                      editorialFont: e.target.value as ThemeSettings['typography']['editorialFont'],
                    },
                  })
                }
                className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
              >
                <option value="Cormorant Garamond">Cormorant Garamond</option>
                <option value="Georgia">Georgia Serif</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Button Style</label>
              <select
                value={theme.buttonStyle}
                onChange={(e) =>
                  setTheme({ ...theme, buttonStyle: e.target.value as ThemeSettings['buttonStyle'] })
                }
                className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
              >
                <option value="sharp">Institutional Sharp (2px)</option>
                <option value="subtle">Subtle Rounded (6px)</option>
                <option value="pill">Pill Rounded</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Base Size ({theme.typography.baseSizePx}px) & Surface Radius ({theme.surfaceRadiusPx}px)
              </label>
              <div className="flex items-center gap-3 pt-1">
                <input
                  type="range"
                  min={14}
                  max={19}
                  value={theme.typography.baseSizePx}
                  onChange={(e) =>
                    setTheme({
                      ...theme,
                      typography: { ...theme.typography, baseSizePx: Number(e.target.value) },
                    })
                  }
                  className="flex-1"
                />
                <input
                  type="range"
                  min={0}
                  max={16}
                  value={theme.surfaceRadiusPx}
                  onChange={(e) => setTheme({ ...theme, surfaceRadiusPx: Number(e.target.value) })}
                  className="flex-1"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: NAVIGATION MANAGER */}
      {subTab === 'navigation' && canNav && (
        <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] p-6 space-y-5 card-radius">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--theme-border)] pb-4">
            <div>
              <h2 className="font-semibold text-base">Header & Footer Navigation Manager</h2>
              <p className="text-xs text-[var(--theme-muted)]">
                Add top-level menus, nested dropdown items, custom page links, or toggle visibility independently in Bangla and English.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  setNavItems([
                    ...navItems,
                    {
                      id: `nav-${Date.now()}`,
                      location: 'header',
                      label: { bn: 'নতুন মেনু', en: 'New Menu' },
                      href: '/about',
                      isExternal: false,
                      order: navItems.length + 1,
                      visible: true,
                      children: [],
                    },
                  ])
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs border border-[var(--theme-border)] cursor-pointer btn-radius"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Menu Item
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void saveNavigation()}
                className="inline-flex items-center gap-1.5 px-5 py-2 bg-[var(--theme-primary)] text-white text-xs font-semibold cursor-pointer btn-radius"
              >
                <Check className="w-3.5 h-3.5" />
                {saving ? 'Saving...' : 'Save Navigation'}
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {navItems.map((node, idx) => (
              <div key={node.id} className="p-4 border border-[var(--theme-border)] bg-[var(--theme-surface)] card-radius space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
                  <select
                    value={node.location}
                    onChange={(e) => {
                      const copy = [...navItems];
                      copy[idx] = { ...node, location: e.target.value as 'header' | 'footer' };
                      setNavItems(copy);
                    }}
                    className="md:col-span-2 px-2.5 py-1.5 text-xs border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
                  >
                    <option value="header">Header</option>
                    <option value="footer">Footer</option>
                  </select>
                  <input
                    placeholder="Label (Bangla)"
                    value={node.label.bn}
                    onChange={(e) => {
                      const copy = [...navItems];
                      copy[idx] = { ...node, label: { ...node.label, bn: e.target.value } };
                      setNavItems(copy);
                    }}
                    className="md:col-span-3 px-2.5 py-1.5 text-xs border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
                  />
                  <input
                    placeholder="Label (English)"
                    value={node.label.en}
                    onChange={(e) => {
                      const copy = [...navItems];
                      copy[idx] = { ...node, label: { ...node.label, en: e.target.value } };
                      setNavItems(copy);
                    }}
                    className="md:col-span-3 px-2.5 py-1.5 text-xs border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
                  />
                  <input
                    placeholder="/path or https://..."
                    value={node.href}
                    onChange={(e) => {
                      const copy = [...navItems];
                      copy[idx] = { ...node, href: e.target.value };
                      setNavItems(copy);
                    }}
                    className="md:col-span-2 px-2.5 py-1.5 text-xs border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
                  />
                  <div className="md:col-span-2 flex items-center justify-end gap-1">
                    <label className="inline-flex items-center gap-1 text-[11px] mr-1">
                      <input
                        type="checkbox"
                        checked={node.visible}
                        onChange={(e) => {
                          const copy = [...navItems];
                          copy[idx] = { ...node, visible: e.target.checked };
                          setNavItems(copy);
                        }}
                      />
                      Show
                    </label>
                    <button type="button" onClick={() => moveNavNode(node.id, -1)} className="p-1 border border-[var(--theme-border)] bg-[var(--theme-canvas)] cursor-pointer">
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button type="button" onClick={() => moveNavNode(node.id, 1)} className="p-1 border border-[var(--theme-border)] bg-[var(--theme-canvas)] cursor-pointer">
                      <ArrowDown className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setNavItems(navItems.filter((n) => n.id !== node.id))}
                      className="p-1 text-red-700 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Dropdown Children */}
                <div className="pl-4 border-l-2 border-[var(--theme-border)] space-y-2">
                  {(node.children || []).map((child, cIdx) => (
                    <div key={child.id} className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
                      <input
                        placeholder="Sub-label (BN)"
                        value={child.label.bn}
                        onChange={(e) => {
                          const copy = [...navItems];
                          const children = [...(node.children || [])];
                          children[cIdx] = { ...child, label: { ...child.label, bn: e.target.value } };
                          copy[idx] = { ...node, children };
                          setNavItems(copy);
                        }}
                        className="md:col-span-4 px-2 py-1 text-xs border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
                      />
                      <input
                        placeholder="Sub-label (EN)"
                        value={child.label.en}
                        onChange={(e) => {
                          const copy = [...navItems];
                          const children = [...(node.children || [])];
                          children[cIdx] = { ...child, label: { ...child.label, en: e.target.value } };
                          copy[idx] = { ...node, children };
                          setNavItems(copy);
                        }}
                        className="md:col-span-4 px-2 py-1 text-xs border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
                      />
                      <input
                        placeholder="/slug"
                        value={child.href}
                        onChange={(e) => {
                          const copy = [...navItems];
                          const children = [...(node.children || [])];
                          children[cIdx] = { ...child, href: e.target.value };
                          copy[idx] = { ...node, children };
                          setNavItems(copy);
                        }}
                        className="md:col-span-3 px-2 py-1 text-xs border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
                      />
                      <div className="md:col-span-1 flex items-center justify-end gap-1">
                        <input
                          type="checkbox"
                          checked={child.visible}
                          onChange={(e) => {
                            const copy = [...navItems];
                            const children = [...(node.children || [])];
                            children[cIdx] = { ...child, visible: e.target.checked };
                            copy[idx] = { ...node, children };
                            setNavItems(copy);
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const copy = [...navItems];
                            copy[idx] = {
                              ...node,
                              children: (node.children || []).filter((c) => c.id !== child.id),
                            };
                            setNavItems(copy);
                          }}
                          className="text-red-700 p-1 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      const copy = [...navItems];
                      const children = [...(node.children || [])];
                      children.push({
                        id: `nav-ch-${Date.now()}`,
                        label: { bn: 'নতুন লিংক', en: 'New Sub-Link' },
                        href: '/about',
                        isExternal: false,
                        order: children.length + 1,
                        visible: true,
                      });
                      copy[idx] = { ...node, children };
                      setNavItems(copy);
                    }}
                    className="text-[11px] font-semibold text-[var(--theme-primary)] hover:underline cursor-pointer"
                  >
                    + Add Child Link
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <MediaPickerModal
        open={Boolean(pickerTarget)}
        media={data.media}
        onClose={() => setPickerTarget(null)}
        onSelect={(url) => {
          if (!pickerTarget) return;
          if (pickerTarget === 'ogImageUrl') {
            setSettings({
              ...settings,
              seoDefaults: { ...settings.seoDefaults, ogImageUrl: url },
            });
          } else {
            setSettings({ ...settings, [pickerTarget]: url });
          }
        }}
      />
    </div>
  );
}
