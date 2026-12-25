import type { NavItem } from './nav';

interface BottomNavProps<R extends string> {
  items: Array<NavItem<R>>;
  activeRoute: R;
  activeAlertsCount: number;
  onNavigate: (route: R) => void;
}

/** Barre du bas sur telephone : seulement les pages qui ont un libelle court. */
export function BottomNav<R extends string>({ items, activeRoute, activeAlertsCount, onNavigate }: BottomNavProps<R>) {
  return (
    <nav
      aria-label="Navigation rapide"
      className="lg:hidden sticky bottom-0 z-30 px-2 py-1.5 bg-surface-container border-t border-outline-variant grid auto-cols-fr grid-flow-col gap-1"
    >
      {items.map(({ id, short, icon: Icon }) => (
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
  );
}
