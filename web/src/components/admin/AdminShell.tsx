import React, { useState } from 'react';
import {
  BarChart3,
  Box,
  BrainCircuit,
  Bell,
  BellRing,
  LogOut,
  Map,
  Menu,
  MessageSquareWarning,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Recycle,
  Route,
  Search,
  KeyRound,
  Sun,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { initials } from '../../lib/format';
import type { AdminRoute, User } from '../../types';
import { IconButton } from '../ui';
import { ChangePasswordModal } from '../ui/ChangePasswordModal';

interface AdminShellProps {
  user: User;
  online: boolean;
  theme: { dark: boolean; toggle: () => void };
  activeRoute: AdminRoute;
  onNavigate: (route: AdminRoute) => void;
  activeAlertsCount: number;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onLogout: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: AdminRoute;
  label: string;
  icon: React.FC<{ className?: string }>;
  badge?: boolean;
}> = [
  { id: 'map', label: 'Carte des bacs', icon: Map },
  { id: 'twin', label: 'Jumeau 3D', icon: Box },
  { id: 'alerts', label: "Centre d'alertes", icon: BellRing, badge: true },
  { id: 'ai', label: 'Analyse IA', icon: BrainCircuit },
  { id: 'routes', label: 'Tournées', icon: Route },
  { id: 'bins', label: 'Gestion des bacs', icon: Trash2 },
  { id: 'fleet', label: 'Chauffeurs & camions', icon: Truck },
  { id: 'reports', label: 'Signalements', icon: MessageSquareWarning },
  { id: 'kpis', label: 'Indicateurs', icon: BarChart3 },
];

const SEARCH_PLACEHOLDERS: Record<AdminRoute, string> = {
  map: 'Rechercher un bac (ex: BIN-014) ou quartier...',
  alerts: 'Rechercher une alerte ou un bac...',
  routes: 'Rechercher un bac éligible ou quartier...',
  bins: 'Filtrer par ID, adresse ou type de déchet...',
  fleet: 'Rechercher un chauffeur ou un camion...',
  reports: 'Rechercher un numéro de suivi (TRK-...)...',
  kpis: '',
  ai: 'Rechercher un bac ou quartier...',
  twin: 'Rechercher un bac ou quartier...',
};

export const AdminShell: React.FC<AdminShellProps> = ({
  user,
  online,
  theme,
  activeRoute,
  onNavigate,
  activeAlertsCount,
  searchQuery,
  onSearchChange,
  onLogout,
  children,
}) => {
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
                  Smart City IoT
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
          {NAV_ITEMS.map((item) => {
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
                {item.badge && activeAlertsCount > 0 && (!collapsed || isMobile) && (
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
            {activeRoute !== 'kpis' && <div className="relative w-full">
              <Search
                className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                aria-label={SEARCH_PLACEHOLDERS[activeRoute]}
                placeholder={SEARCH_PLACEHOLDERS[activeRoute]}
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
                <p className="text-xs font-medium text-on-surface-variant whitespace-nowrap">Municipalité de Sousse</p>
              </div>
            </div>
          </div>
        </header>

        <div className="flex-1 flex flex-col min-w-0">{children}</div>
      </div>
      {passwordOpen && <ChangePasswordModal onClose={() => setPasswordOpen(false)} />}
    </div>
  );
};
