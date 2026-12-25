import React, { useState } from 'react';
import type { User } from '@/types';
import { ChangePasswordModal } from './ChangePasswordModal';
import { BottomNav } from './BottomNav';
import type { NavItem } from './nav';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

interface AppShellProps<R extends string> {
  user: User;
  /** Sous le logo. */
  tagline: string;
  /** Sous le nom de l'utilisateur. */
  affiliation: string;
  items: Array<NavItem<R>>;
  online: boolean;
  theme: { dark: boolean; toggle: () => void };
  activeRoute: R;
  onNavigate: (route: R) => void;
  activeAlertsCount: number;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onLogout: () => void;
  children: React.ReactNode;
}

/** Cadre commun aux espaces municipalite et chauffeur. Chaque espace doit avoir une page « alerts ». */
export function AppShell<R extends string>({
  user,
  tagline,
  affiliation,
  items,
  online,
  theme,
  activeRoute,
  onNavigate,
  activeAlertsCount,
  searchQuery,
  onSearchChange,
  onLogout,
  children,
}: AppShellProps<R | 'alerts'>) {
  const searchLabel = items.find((i) => i.id === activeRoute)?.search;
  const bottomItems = items.filter((i) => i.short);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);

  const sidebar = {
    items, tagline, online, activeRoute, activeAlertsCount, onLogout,
    onNavigate: (route: R | 'alerts') => {
      onNavigate(route);
      setMobileMenuOpen(false);
    },
    onChangePassword: () => setPasswordOpen(true),
  };

  return (
    <div className="min-h-screen flex bg-surface text-on-surface">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 border-r border-navy-line transition-[width] duration-200 ${
          collapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen"><Sidebar {...sidebar} compact={collapsed} onToggle={() => setCollapsed((c) => !c)} /></div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-navy/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10 shadow-xl">
            <Sidebar {...sidebar} drawer onToggle={() => setMobileMenuOpen(false)} />
          </aside>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          user={user}
          affiliation={affiliation}
          theme={theme}
          searchLabel={searchLabel}
          searchQuery={searchQuery}
          activeAlertsCount={activeAlertsCount}
          onSearchChange={onSearchChange}
          onOpenMenu={() => setMobileMenuOpen(true)}
          onOpenAlerts={() => onNavigate('alerts')}
        />

        <div className="flex-1 flex flex-col min-w-0">{children}</div>

        {bottomItems.length > 0 && (
          <BottomNav items={bottomItems} activeRoute={activeRoute} activeAlertsCount={activeAlertsCount} onNavigate={onNavigate} />
        )}
      </div>
      {passwordOpen && <ChangePasswordModal onClose={() => setPasswordOpen(false)} />}
    </div>
  );
}
