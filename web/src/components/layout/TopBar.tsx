import { Bell, Menu, Moon, Search, Sun } from 'lucide-react';
import { initials } from '@/lib/format';
import type { User } from '@/types';
import { IconButton } from '@/components/ui';

interface TopBarProps {
  user: User;
  affiliation: string;
  theme: { dark: boolean; toggle: () => void };
  /** Absent : la page n'a pas de recherche. */
  searchLabel?: string;
  searchQuery: string;
  activeAlertsCount: number;
  onSearchChange: (q: string) => void;
  onOpenMenu: () => void;
  onOpenAlerts: () => void;
}

export function TopBar({
  user, affiliation, theme, searchLabel, searchQuery, activeAlertsCount, onSearchChange, onOpenMenu, onOpenAlerts,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 h-16 px-4 lg:px-6 bg-surface-container border-b border-outline-variant flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 flex-1 max-w-md min-w-0">
        <button
          type="button"
          onClick={onOpenMenu}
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
          <IconButton icon={Bell} label={`Alertes actives (${activeAlertsCount})`} onClick={onOpenAlerts} />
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
  );
}
