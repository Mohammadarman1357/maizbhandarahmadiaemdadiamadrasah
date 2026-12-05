import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, KeyRound, LogOut, Menu, Search, X } from 'lucide-react';
import Swal from 'sweetalert2';
import { useAppContext } from '../../context/AppContext';
import { authClient } from '../../lib/auth-client';

export interface PortalNavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  group?: string;
}

interface PortalShellProps {
  roleTitle: string;
  navItems: PortalNavItem[];
  activeTab: string;
  onSelectTab: (id: string) => void;
  children: React.ReactNode;
}

export function PortalShell({
  roleTitle,
  navItems,
  activeTab,
  onSelectTab,
  children,
}: PortalShellProps) {
  const { user, publicData, logout } = useAppContext();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [navSearch, setNavSearch] = useState('');
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPass, setChangingPass] = useState(false);

  const currentTabLabel = navItems.find((n) => n.id === activeTab)?.label || '';
  const institutionName = publicData?.settings?.institutionName?.en || 'Maizbhandar Ahmadia Emdadia Madrasah';

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPasswordModalOpen(false);
        setMobileNavOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const filteredNavItems = navItems.filter((item) =>
    !navSearch.trim() ? true : item.label.toLowerCase().includes(navSearch.toLowerCase())
  );

  // Group items while preserving order
  const groups: { name: string; items: PortalNavItem[] }[] = [];
  for (const item of filteredNavItems) {
    const groupName = item.group || '';
    const existing = groups.find((g) => g.name === groupName);
    if (existing) existing.items.push(item);
    else groups.push({ name: groupName, items: [item] });
  }

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      await Swal.fire({ icon: 'warning', title: 'Password must be at least 8 characters', confirmButtonColor: '#174C3C' });
      return;
    }
    if (newPassword !== confirmPassword) {
      await Swal.fire({ icon: 'warning', title: 'New passwords do not match', confirmButtonColor: '#174C3C' });
      return;
    }
    try {
      setChangingPass(true);
      const res = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: false,
      });
      if (res.error) {
        throw new Error(res.error.message || 'Unable to update password.');
      }
      setPasswordModalOpen(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      await Swal.fire({ icon: 'success', title: 'Password Updated', text: 'Your Better Auth credentials have been updated.', confirmButtonColor: '#174C3C' });
    } catch (err) {
      await Swal.fire({
        icon: 'error',
        title: 'Password Update Failed',
        text: err instanceof Error ? err.message : 'Unable to change password.',
        confirmButtonColor: '#174C3C',
      });
    } finally {
      setChangingPass(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--theme-surface)] text-[var(--theme-text)] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-68 shrink-0 flex-col bg-[var(--theme-primary-dark)] text-white border-r border-white/10">
        <div className="p-5 border-b border-white/12">
          <div className="text-[11px] uppercase tracking-widest text-[var(--theme-accent)] font-semibold">
            {roleTitle}
          </div>
          <div className="font-semibold text-sm text-white mt-1 truncate">
            {institutionName}
          </div>
        </div>

        {navItems.length > 6 && (
          <div className="px-3 pt-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-white/50 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={navSearch}
                onChange={(e) => setNavSearch(e.target.value)}
                placeholder="Filter tools..."
                className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-white/8 border border-white/15 text-white placeholder:text-white/45 btn-radius focus:outline-none focus:border-[var(--theme-accent)]"
              />
            </div>
          </div>
        )}

        <nav className="flex-1 p-3 space-y-4 overflow-y-auto">
          {groups.map((grp) => (
            <div key={grp.name || 'default'} className="space-y-1">
              {grp.name && (
                <div className="px-3 pt-1 pb-0.5 text-[10px] font-semibold uppercase tracking-widest text-white/45">
                  {grp.name}
                </div>
              )}
              {grp.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer text-left btn-radius ${
                    activeTab === item.id
                      ? 'bg-white text-[var(--theme-primary-dark)] font-semibold'
                      : 'text-white/85 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span className="shrink-0">{item.icon}</span>
                  <span className="truncate">{item.label}</span>
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-white/12 space-y-1.5">
          <button
            type="button"
            onClick={() => setPasswordModalOpen(true)}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs text-white/85 hover:bg-white/10 cursor-pointer btn-radius"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Change Password</span>
          </button>
          <div className="grid grid-cols-3 gap-1.5">
            <Link
              to="/bn"
              className="flex items-center justify-center gap-1 px-2 py-2 text-xs text-white/85 bg-white/5 hover:bg-white/12 btn-radius"
            >
              <span>/bn</span>
              <ExternalLink className="w-3 h-3" />
            </Link>
            <Link
              to="/en"
              className="flex items-center justify-center gap-1 px-2 py-2 text-xs text-white/85 bg-white/5 hover:bg-white/12 btn-radius"
            >
              <span>/en</span>
              <ExternalLink className="w-3 h-3" />
            </Link>
            <Link
              to="/ar"
              className="flex items-center justify-center gap-1 px-2 py-2 text-xs text-white/85 bg-white/5 hover:bg-white/12 btn-radius"
            >
              <span>/ar</span>
              <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
          <button
            type="button"
            onClick={() => void logout()}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[var(--theme-accent)] hover:bg-white/10 cursor-pointer btn-radius"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-[var(--theme-canvas)] border-b border-[var(--theme-border)] px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(!mobileNavOpen)}
              className="lg:hidden p-2 border border-[var(--theme-border)] bg-[var(--theme-canvas)] cursor-pointer btn-radius"
              aria-label="Toggle Menu"
            >
              {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
            <div className="text-sm text-[var(--theme-muted)] truncate">
              <span>{roleTitle}</span>
              <span className="mx-2" aria-hidden="true">/</span>
              <span className="font-semibold text-[var(--theme-text)]">{currentTabLabel}</span>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:block text-right">
              <div className="text-xs font-semibold text-[var(--theme-text)]">
                {user?.name}{' '}
                <span className="ml-1 px-1.5 py-0.5 text-[10px] uppercase bg-[var(--theme-primary)]/12 text-[var(--theme-primary)] btn-radius">
                  {user?.role.replace('_', ' ')}
                </span>
                <span className="ml-1 px-1.5 py-0.5 text-[10px] uppercase bg-emerald-100 text-emerald-800 btn-radius">
                  {user?.status || 'active'}
                </span>
              </div>
              <div className="text-[11px] text-[var(--theme-muted)]">{user?.email}</div>
            </div>
            <button
              type="button"
              onClick={() => setPasswordModalOpen(true)}
              className="lg:hidden px-2.5 py-1.5 text-xs border border-[var(--theme-border)] cursor-pointer btn-radius"
            >
              Password
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="px-3 py-1.5 text-xs font-medium border border-[var(--theme-border)] hover:border-[var(--theme-primary)] cursor-pointer btn-radius"
            >
              Sign Out
            </button>
          </div>
        </header>

        {mobileNavOpen && (
          <div className="lg:hidden bg-[var(--theme-primary-dark)] text-white p-3 space-y-1 border-b border-white/15 max-h-[75vh] overflow-y-auto">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  setMobileNavOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm text-left btn-radius ${
                  activeTab === item.id ? 'bg-white text-[var(--theme-primary-dark)] font-semibold' : 'text-white/90'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1380px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Password Change Modal */}
      {passwordModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[var(--theme-canvas)] border border-[var(--theme-border)] p-6 space-y-4 card-radius shadow-xl">
            <div className="flex items-center justify-between border-b border-[var(--theme-border)] pb-3">
              <h3 className="font-semibold text-base">Account Security — Change Password</h3>
              <button type="button" onClick={() => setPasswordModalOpen(false)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handlePasswordChange} className="space-y-3">
              <div>
                <label className="block text-xs font-medium mb-1">Current Password</label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">New Password (minimum 8 characters)</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Confirm New Password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPasswordModalOpen(false)}
                  className="px-4 py-2 text-xs border border-[var(--theme-border)] cursor-pointer btn-radius"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={changingPass}
                  className="px-4 py-2 text-xs font-semibold bg-[var(--theme-primary)] text-white cursor-pointer btn-radius"
                >
                  {changingPass ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
