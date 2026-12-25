import { KeyRound, LogOut, PanelLeftClose, PanelLeftOpen, Recycle, X } from 'lucide-react';
import type { NavItem } from './nav';

interface SidebarProps<R extends string> {
  items: Array<NavItem<R>>;
  tagline: string;
  online: boolean;
  activeRoute: R;
  activeAlertsCount: number;
  /** Icones seules. */
  compact?: boolean;
  /** Menu ouvert par-dessus la page, sur telephone. */
  drawer?: boolean;
  /** Replie la barre, ou ferme le menu du telephone. */
  onToggle: () => void;
  onNavigate: (route: R) => void;
  onChangePassword: () => void;
  onLogout: () => void;
}

export function Sidebar<R extends string>({
  items, tagline, online, activeRoute, activeAlertsCount, compact = false, drawer = false, onToggle, onNavigate, onChangePassword, onLogout,
}: SidebarProps<R>) {
  return (
    <div className="h-full flex flex-col justify-between bg-navy text-on-navy">
      <div className="p-4 flex flex-col gap-6">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-eco-green flex items-center justify-center text-on-eco-green shrink-0">
              <Recycle className="w-5 h-5" aria-hidden="true" />
            </div>
            {!compact && (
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
          {drawer ? (
            <button
              type="button"
              onClick={onToggle}
              aria-label="Fermer le menu"
              className="p-2 rounded-lg text-on-navy-muted hover:text-on-navy hover:bg-navy-raised"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onToggle}
              aria-label={
                compact ? 'Déplier la barre latérale' : 'Replier la barre latérale'
              }
              className="p-2 rounded-lg text-on-navy-muted hover:text-on-navy hover:bg-navy-raised"
            >
              {compact ? (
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
                onClick={() => onNavigate(item.id)}
                title={compact ? item.label : undefined}
                className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-smart-accent ${
                  isActive
                    ? 'bg-eco-green text-white'
                    : 'text-on-navy-muted hover:bg-navy-raised hover:text-on-navy'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                  {!compact && (
                    <span className="text-sm font-semibold truncate">{item.label}</span>
                  )}
                </span>
                {item.id === 'alerts' && activeAlertsCount > 0 && !compact && (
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
          onClick={onChangePassword}
          title="Changer le mot de passe"
          className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold text-on-navy bg-navy-raised hover:bg-navy-raised border border-navy-line transition-colors whitespace-nowrap shrink-0"
        >
          <KeyRound className="w-4 h-4 shrink-0" aria-hidden="true" />
          {!compact && <span>Changer le mot de passe</span>}
        </button>

        <button
          type="button"
          onClick={onLogout}
          title="Déconnexion"
          className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold text-on-navy-muted hover:text-on-navy hover:bg-navy-raised transition-colors whitespace-nowrap shrink-0"
        >
          <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
          {!compact && <span>Déconnexion</span>}
        </button>

        <p
          title={online ? 'Temps réel actif' : 'Temps réel interrompu'}
          className="pt-3 mt-1 px-3 border-t border-navy-line flex items-center gap-2 text-xs font-medium text-on-navy-muted"
        >
          <span className={`w-2 h-2 rounded-full shrink-0 ${online ? 'bg-eco-green' : 'bg-critical-red'}`} aria-hidden="true" />
          {!compact && (online ? 'Temps réel actif' : 'Temps réel interrompu')}
        </p>
      </div>
    </div>
  );
}
