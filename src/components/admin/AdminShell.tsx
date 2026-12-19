import React, { useEffect, useState } from 'react';
import {
  BarChart3,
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
  Smartphone,
  Sun,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { AdminRoute } from '../../types';

interface AdminShellProps {
  activeRoute: AdminRoute;
  onNavigate: (route: AdminRoute) => void;
  activeAlertsCount: number;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onSwitchToDriver: () => void;
  onLogout: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: AdminRoute;
  label: string;
  icon: React.FC<{ className?: string }>;
  badge?: boolean;
}> = [
  { id: 'map', label: 'Dashboard Carte', icon: Map },
  { id: 'alerts', label: "Centre d'alertes", icon: BellRing, badge: true },
  { id: 'routes', label: 'Tournées optimales', icon: Route },
  { id: 'bins', label: 'Gestion des bacs', icon: Trash2 },
  { id: 'fleet', label: 'Chauffeurs & camions', icon: Truck },
  { id: 'reports', label: 'Signalements', icon: MessageSquareWarning },
  { id: 'kpis', label: 'Indicateurs KPI', icon: BarChart3 },
];

const SEARCH_PLACEHOLDERS: Record<AdminRoute, string> = {
  map: 'Rechercher un bac (ex: BIN-014) ou quartier...',
  alerts: 'Rechercher une alerte ou un bac...',
  routes: 'Rechercher un bac éligible ou quartier...',
  bins: 'Filtrer par ID, adresse ou type de déchet...',
  fleet: 'Rechercher un chauffeur ou un camion...',
  reports: 'Rechercher un numéro de suivi (#SIG-...)...',
  kpis: 'Filtrer par quartier ou indicateur...',
};

export const AdminShell: React.FC<AdminShellProps> = ({
  activeRoute,
  onNavigate,
  activeAlertsCount,
  searchQuery,
  onSearchChange,
  darkMode,
  onToggleDarkMode,
  onSwitchToDriver,
  onLogout,
  children,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [clock, setClock] = useState('14:10');

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setClock(
        `${String(now.getHours()).padStart(2, '0')}:${String(
          now.getMinutes()
        ).padStart(2, '0')}`
      );
    };
    update();
    const timer = window.setInterval(update, 30000);
    return () => window.clearInterval(timer);
  }, []);

  const renderSidebarContent = (isMobile = false) => (
    <div className="h-full flex flex-col justify-between bg-navy-sidebar text-on-navy-sidebar">
      <div className="p-4 flex flex-col gap-6">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-eco-green flex items-center justify-center text-on-eco-green shrink-0">
              <Recycle className="w-5 h-5" aria-hidden="true" />
            </div>
            {(!collapsed || isMobile) && (
              <div className="min-w-0">
                <p className="font-headline text-base font-semibold text-on-navy-sidebar leading-tight truncate">
                  EcoSousse
                </p>
                <p className="text-xs font-medium text-dark-on-surface-variant truncate">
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
              className="p-2 rounded-lg text-dark-on-surface-variant hover:text-on-navy-sidebar hover:bg-dark-surface-container"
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
              className="p-2 rounded-lg text-dark-on-surface-variant hover:text-on-navy-sidebar hover:bg-dark-surface-container"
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
                key={item.id}
                type="button"
                onClick={() => {
                  onNavigate(item.id);
                  setMobileMenuOpen(false);
                }}
                title={collapsed && !isMobile ? item.label : undefined}
                className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-smart-accent ${
                  isActive
                    ? 'bg-light-primary text-light-on-primary'
                    : 'text-dark-on-surface-variant hover:bg-dark-surface-container hover:text-on-navy-sidebar'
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

      <div className="p-4 border-t border-dark-outline-variant flex flex-col gap-2">
        <button
          type="button"
          onClick={onSwitchToDriver}
          className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold text-dark-on-surface bg-dark-surface-container hover:bg-dark-surface-container-high border border-dark-outline transition-colors whitespace-nowrap shrink-0"
        >
          <Smartphone className="w-4 h-4 text-smart-accent shrink-0" aria-hidden="true" />
          {(!collapsed || isMobile) && <span>Vue Chauffeur mobile</span>}
        </button>

        <button
          type="button"
          onClick={onLogout}
          className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold text-dark-on-surface-variant hover:text-on-navy-sidebar hover:bg-dark-surface-container transition-colors whitespace-nowrap shrink-0"
        >
          <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
          {(!collapsed || isMobile) && <span>Déconnexion</span>}
        </button>

        {(!collapsed || isMobile) && (
          <div className="pt-2 mt-1 border-t border-dark-outline-variant flex items-center justify-between gap-2 text-xs text-dark-on-surface-variant">
            <span className="inline-flex items-center gap-2 font-medium">
              <span className="w-2 h-2 rounded-full bg-eco-green" aria-hidden="true" />
              Synchronisation locale
            </span>
            <span className="font-mono tabular-nums">{clock}</span>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 border-r border-dark-outline-variant transition-[width] duration-200 ${
          collapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">{renderSidebarContent(false)}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-navy-sidebar/60 backdrop-blur-xs"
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
        <header className="sticky top-0 z-30 h-16 px-4 lg:px-6 bg-light-surface-container dark:bg-dark-surface-container border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 max-w-md min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Ouvrir le menu de navigation"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface shrink-0"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            <div className="relative w-full">
              <Search
                className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={SEARCH_PLACEHOLDERS[activeRoute]}
                className="w-full pl-10 pr-3 py-2 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline dark:border-dark-outline text-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant/70 dark:placeholder:text-dark-on-surface-variant/70 focus:outline-none focus:ring-2 focus:ring-smart-accent"
              />
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={
                darkMode ? 'Activer le mode clair' : 'Activer le mode sombre'
              }
              className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface hover:border-smart-accent transition-colors shrink-0"
            >
              {darkMode ? (
                <Sun className="w-4 h-4 text-warning-yellow" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('alerts')}
              aria-label={`Alertes actives (${activeAlertsCount})`}
              className="relative inline-flex items-center justify-center w-10 h-10 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface hover:border-smart-accent transition-colors shrink-0"
            >
              <Bell className="w-4 h-4" aria-hidden="true" />
              {activeAlertsCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 inline-flex items-center justify-center min-w-[20px] h-5 px-1 rounded-full bg-critical-red text-on-critical-red text-xs font-semibold tabular-nums">
                  {activeAlertsCount}
                </span>
              )}
            </button>

            <div className="flex items-center gap-2.5 pl-3 border-l border-light-outline-variant dark:border-dark-outline-variant">
              <div className="w-9 h-9 rounded-full bg-light-secondary text-light-on-secondary flex items-center justify-center text-xs font-semibold shrink-0">
                NM
              </div>
              <div className="hidden xl:block leading-tight">
                <p className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
                  Nadia Mansouri
                </p>
                <p className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
                  Municipalité de Sousse
                </p>
              </div>
            </div>
          </div>
        </header>

        <div className="flex-1 flex flex-col min-w-0">{children}</div>
      </div>
    </div>
  );
};
