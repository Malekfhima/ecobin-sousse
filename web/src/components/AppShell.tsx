import React, { useState } from 'react';
import {
  Bell, KeyRound, LogOut, Menu, Moon, PanelLeftClose, PanelLeftOpen, Recycle, Search, Sun, X, type LucideIcon,
} from 'lucide-react';
import { initials } from '../lib/format';
import type { User } from '../types';
import { IconButton } from './ui';
import { ChangePasswordModal } from './ui/ChangePasswordModal';

export interface NavItem<R extends string> {
  id: R;
  label: string;
  icon: LucideIcon;
  /** Absent : la page n'a pas de recherche. */
  search?: string;
  /** Libelle court pour la barre du bas (telephone). Absent : page accessible par le menu. */
  short?: string;
}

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

  const renderSidebarContent = (isMobile = false) => (
    <div className="h-full flex flex-col justify-between bg-navy text-on-navy">
      <div className="p-4 flex flex-col gap-6">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-eco-green flex items-center justify-center text-on-eco-green shrink-0">
              <Recycle className="w-5 h-5" aria-hidden="true" />
            </div>
            {(!collapsed || isMobile) && (
              <div className="min-w-0">
                <p className="font-headline text-base font-semibold text-on-navy leading-tight truncate">
                  EcoSousse
                </p>
                <p className="text-xs font-medium text-on-navy-muted truncate">
                  {tagline}
                </p>
              </div>
            )}
          </div>
          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Fermer le menu"
              className="p-2 rounded-lg text-on-navy-muted hover:text-on-navy hover:bg-navy-raised"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={
                collapsed ? 'Déplier la barre latérale' : 'Replier la barre latérale'
              }
              className="p-2 rounded-lg text-on-navy-muted hover:text-on-navy hover:bg-navy-raised"
            >
              {collapsed ? (
                <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          )}
        </div>

        <nav aria-label="Navigation principale" className="flex flex-col gap-1">
          {items.map((item) => {
            const Icon = item.icon;
            const isActive = activeRoute === item.id;
            return (
              <button
                aria-current={isActive ? 'page' : undefined}
                key={item.id}
                type="button"
                onClick={() => {
                  onNavigate(item.id);
                  setMobileMenuOpen(false);
                }}
                title={collapsed && !isMobile ? item.label : undefined}
                className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-smart-accent ${
                  isActive
                    ? 'bg-eco-green text-white'
                    : 'text-on-navy-muted hover:bg-navy-raised hover:text-on-navy'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                  {(!collapsed || isMobile) && (
                    <span className="text-sm font-semibold truncate">{item.label}</span>
                  )}
                </span>
                {item.id === 'alerts' && activeAlertsCount > 0 && (!collapsed || isMobile) && (
                  <span className="inline-flex items-center justify-center min-w-[24px] h-6 px-2 rounded-full bg-critical-red text-on-critical-red text-xs font-semibold tabular-nums shrink-0">
                    {activeAlertsCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-navy-line flex flex-col gap-2">
        <button
          type="button"
          onClick={() => setPasswordOpen(true)}
          title="Changer le mot de passe"
          className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold text-on-navy bg-navy-raised hover:bg-navy-raised border border-navy-line transition-colors whitespace-nowrap shrink-0"
        >
          <KeyRound className="w-4 h-4 shrink-0" aria-hidden="true" />
          {(!collapsed || isMobile) && <span>Changer le mot de passe</span>}
        </button>

        <button
          type="button"
          onClick={onLogout}
          title="Déconnexion"
          className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold text-on-navy-muted hover:text-on-navy hover:bg-navy-raised transition-colors whitespace-nowrap shrink-0"
        >
          <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
          {(!collapsed || isMobile) && <span>Déconnexion</span>}
        </button>

        <p
          title={online ? 'Temps réel actif' : 'Temps réel interrompu'}
          className="pt-3 mt-1 px-3 border-t border-navy-line flex items-center gap-2 text-xs font-medium text-on-navy-muted"
        >
          <span className={`w-2 h-2 rounded-full shrink-0 ${online ? 'bg-eco-green' : 'bg-critical-red'}`} aria-hidden="true" />
          {(!collapsed || isMobile) && (online ? 'Temps réel actif' : 'Temps réel interrompu')}
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-surface text-on-surface">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 border-r border-navy-line transition-[width] duration-200 ${
          collapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">{renderSidebarContent(false)}</div>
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
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 h-16 px-4 lg:px-6 bg-surface-container border-b border-outline-variant flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 max-w-md min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Ouvrir le menu de navigation"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl bg-surface-container-low border border-outline text-on-surface shrink-0"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            {searchLabel && <div className="relative w-full">
              <Search
                className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                aria-label={searchLabel}
                placeholder={searchLabel}
                className="w-full pl-10 pr-3 py-2 rounded-xl bg-surface-container-low border border-outline text-sm text-on-surface placeholder:text-on-surface-variant/70 focus:outline-none focus:ring-2 focus:ring-smart-accent"
              />
            </div>}
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <IconButton
              icon={theme.dark ? Sun : Moon}
              label={theme.dark ? 'Activer le mode clair' : 'Activer le mode sombre'}
              onClick={theme.toggle}
            />
            <div className="relative">
              <IconButton icon={Bell} label={`Alertes actives (${activeAlertsCount})`} onClick={() => onNavigate('alerts')} />
              {activeAlertsCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 pointer-events-none inline-flex items-center justify-center min-w-5 h-5 px-1 rounded-full bg-critical-red text-on-critical-red text-xs font-semibold tabular-nums">
                  {activeAlertsCount}
                </span>
              )}
            </div>
            <div className="hidden sm:flex items-center gap-2.5 pl-3 border-l border-outline-variant">
              <span className="w-9 h-9 rounded-full bg-secondary text-on-secondary flex items-center justify-center text-xs font-semibold shrink-0">
                {initials(user.name)}
              </span>
              <div className="hidden xl:block leading-tight">
                <p className="text-xs font-semibold whitespace-nowrap">{user.name}</p>
                <p className="text-xs font-medium text-on-surface-variant whitespace-nowrap">{affiliation}</p>
              </div>
            </div>
          </div>
        </header>

        <div className="flex-1 flex flex-col min-w-0">{children}</div>

        {bottomItems.length > 0 && (
          <nav
            aria-label="Navigation rapide"
            className="lg:hidden sticky bottom-0 z-30 px-2 py-1.5 bg-surface-container border-t border-outline-variant grid auto-cols-fr grid-flow-col gap-1"
          >
            {bottomItems.map(({ id, short, icon: Icon }) => (
              <button
                key={id}
                type="button"
                aria-current={activeRoute === id ? 'page' : undefined}
                onClick={() => onNavigate(id)}
                className={`relative flex flex-col items-center justify-center min-h-13 rounded-xl ${
                  activeRoute === id ? 'text-primary bg-surface-container-low' : 'text-on-surface-variant'
                }`}
              >
                <Icon className="w-5 h-5" aria-hidden />
                <span className="text-xs font-semibold mt-0.5">{short}</span>
                {id === 'alerts' && activeAlertsCount > 0 && (
                  <span className="absolute top-1 left-1/2 ml-1.5 min-w-4.5 h-4.5 px-1 rounded-full bg-critical-red text-on-critical-red text-[11px] leading-4.5 font-semibold tabular-nums">
                    {activeAlertsCount}
                  </span>
                )}
              </button>
            ))}
          </nav>
        )}
      </div>
      {passwordOpen && <ChangePasswordModal onClose={() => setPasswordOpen(false)} />}
    </div>
  );
}
