import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, setInMemoryToken } from '../lib/api';
import { authClient } from '../lib/auth-client';
import type { AuthUser, PublicBootstrapData, ThemeSettings } from '../types';

interface AppContextValue {
  publicData: PublicBootstrapData | null;
  loadingPublic: boolean;
  publicError: string | null;
  refreshPublicData: () => Promise<void>;
  user: AuthUser | null;
  loadingSession: boolean;
  hydrateSession: () => Promise<AuthUser | null>;
  setAuthUser: (nextUser: AuthUser | null, bearerToken?: string | null) => void;
  logout: () => Promise<void>;
  activeMode: 'light' | 'dark';
  toggleLocalThemeMode: () => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

function applyThemeVariables(theme: ThemeSettings, modeOverride?: 'light' | 'dark') {
  const mode = modeOverride || theme.mode || 'light';
  const palette = mode === 'dark' ? theme.dark : theme.light;
  const root = document.documentElement;

  root.classList.toggle('dark', mode === 'dark');
  root.dataset.themeMode = mode;

  root.style.setProperty('--theme-canvas', palette.canvas || '#FAF8F1');
  root.style.setProperty('--theme-surface', palette.surface || '#FFFFFF');
  root.style.setProperty('--theme-sage', palette.sage || (mode === 'dark' ? '#1D2C24' : '#E7EFE8'));
  root.style.setProperty('--theme-text', palette.text || '#252A27');
  root.style.setProperty('--theme-muted', palette.mutedText || '#5A645E');
  root.style.setProperty('--theme-border', palette.border || '#E2DFD5');
  root.style.setProperty('--theme-primary', palette.primary || '#174C3C');
  root.style.setProperty('--theme-primary-dark', palette.primaryDark || '#10382C');
  root.style.setProperty('--theme-secondary', palette.secondary || '#287A5A');
  root.style.setProperty('--theme-highlight', palette.highlight || '#B86F55');
  root.style.setProperty('--theme-accent', palette.accent || '#C5A15B');

  const banglaFontStack =
    theme.typography.banglaFont === 'Noto Sans Bengali'
      ? '"Noto Sans Bengali", "Hind Siliguri", sans-serif'
      : '"Hind Siliguri", sans-serif';
  const englishFontStack =
    theme.typography.englishFont === 'Inter'
      ? '"Inter", "Poppins", sans-serif'
      : '"Poppins", sans-serif';
  const arabicFontStack =
    theme.typography.arabicFont === 'Amiri'
      ? '"Amiri", "Noto Naskh Arabic", serif'
      : '"Noto Naskh Arabic", "Amiri", serif';
  const editorialFontStack =
    theme.typography.editorialFont === 'Georgia'
      ? 'Georgia, "Hind Siliguri", serif'
      : '"Cormorant Garamond", "Hind Siliguri", Georgia, serif';

  root.style.setProperty('--font-bangla-active', banglaFontStack);
  root.style.setProperty('--font-english-active', englishFontStack);
  root.style.setProperty('--font-arabic-active', arabicFontStack);
  root.style.setProperty('--font-editorial-active', editorialFontStack);
  root.style.setProperty('--theme-base-size', `${theme.typography.baseSizePx}px`);
  root.style.setProperty('--theme-heading-scale', String(theme.typography.headingScale));

  const btnRadius =
    theme.buttonStyle === 'pill' ? '9999px' : theme.buttonStyle === 'subtle' ? '6px' : '2px';
  root.style.setProperty('--theme-btn-radius', btnRadius);
  root.style.setProperty('--theme-card-radius', `${theme.surfaceRadiusPx ?? 2}px`);
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [publicData, setPublicData] = useState<PublicBootstrapData | null>(null);
  const [loadingPublic, setLoadingPublic] = useState(true);
  const [publicError, setPublicError] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loadingSession, setLoadingSession] = useState(true);
  const [localModeOverride, setLocalModeOverride] = useState<'light' | 'dark' | null>(() => {
    try {
      const saved = window.localStorage.getItem('maem_theme_mode');
      return saved === 'dark' || saved === 'light' ? saved : null;
    } catch {
      return null;
    }
  });

  const refreshPublicData = useCallback(async () => {
    try {
      setLoadingPublic(true);
      setPublicError(null);
      const data = await apiRequest<PublicBootstrapData>('/api/public/bootstrap');
      setPublicData(data);
    } catch (err) {
      setPublicError(err instanceof Error ? err.message : 'Failed to load institutional content.');
    } finally {
      setLoadingPublic(false);
    }
  }, []);

  const hydrateSession = useCallback(async (): Promise<AuthUser | null> => {
    try {
      setLoadingSession(true);
      const res = await apiRequest<{ authenticated?: boolean; user: AuthUser | null }>(
        '/api/auth/current-session'
      );
      setUser(res.user || null);
      return res.user || null;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoadingSession(false);
    }
  }, []);

  useEffect(() => {
    void refreshPublicData();
    void hydrateSession();
  }, [refreshPublicData, hydrateSession]);

  const activeMode: 'light' | 'dark' =
    localModeOverride || publicData?.theme?.mode || 'light';

  useEffect(() => {
    if (publicData?.theme) {
      applyThemeVariables(publicData.theme, activeMode);
    }
  }, [publicData?.theme, activeMode]);

  useEffect(() => {
    const faviconUrl = publicData?.settings?.faviconUrl?.trim();
    if (faviconUrl) {
      let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = faviconUrl;
    }
  }, [publicData?.settings?.faviconUrl]);

  const setAuthUser = useCallback((nextUser: AuthUser | null, bearerToken?: string | null) => {
    if (bearerToken !== undefined) {
      setInMemoryToken(bearerToken);
    }
    setUser(nextUser);
  }, []);

  const logout = useCallback(async () => {
    try {
      await authClient.signOut({});
    } catch {
      // ignore network error
    } finally {
      setInMemoryToken(null);
      setUser(null);
    }
  }, []);

  const toggleLocalThemeMode = useCallback(() => {
    const next = activeMode === 'dark' ? 'light' : 'dark';
    setLocalModeOverride(next);
    try {
      window.localStorage.setItem('maem_theme_mode', next);
    } catch {
      // ignore
    }
  }, [activeMode]);

  return (
    <AppContext.Provider
      value={{
        publicData,
        loadingPublic,
        publicError,
        refreshPublicData,
        user,
        loadingSession,
        hydrateSession,
        setAuthUser,
        logout,
        activeMode,
        toggleLocalThemeMode,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useAppContext must be used inside AppProvider');
  }
  return ctx;
}
