import React from 'react';
import {
  AlertOctagon,
  Check,
  CheckCircle2,
  Flag,
  Flame,
} from 'lucide-react';
import { Bin, CollectionRoute, DriverRoute } from '../../types';

interface DriverOrderedListProps {
  route: CollectionRoute;
  bins: Bin[];
  fireBin?: Bin;
  onMarkCollected: (binId: string) => void;
  onNavigate: (r: DriverRoute) => void;
}

export const DriverOrderedList: React.FC<DriverOrderedListProps> = ({
  route,
  bins,
  fireBin,
  onMarkCollected,
  onNavigate,
}) => {
  const collectedCount = route.stops.filter((s) => s.collected).length;
  const totalCount = route.stops.length;
  const allCollected = totalCount > 0 && collectedCount === totalCount;
  const remainingKm = Math.max(
    0,
    route.distanceKm * (1 - collectedCount / Math.max(1, totalCount))
  );

  return (
    <div className="flex flex-col flex-1 bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
      <header className="sticky top-0 z-20 bg-navy-sidebar text-on-navy-sidebar px-4 py-3 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-medium text-dark-on-surface-variant truncate">
            Tournée {route.id} • Camion {route.truckId}
          </p>
          <h1 className="font-headline text-lg font-semibold text-on-navy-sidebar truncate">
            Liste des bacs à collecter
          </h1>
        </div>
        <div className="text-right shrink-0">
          <p className="font-headline text-base font-bold text-eco-green tabular-nums">
            {collectedCount} / {totalCount}
          </p>
          <p className="text-xs font-medium text-dark-on-surface-variant tabular-nums">
            {remainingKm.toFixed(1).replace('.', ',')} km restants
          </p>
        </div>
      </header>

      {fireBin && (
        <div
          role="alert"
          className="mx-4 mt-4 p-3 rounded-2xl bg-critical-red text-on-critical-red flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Flame className="w-5 h-5 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-xs font-semibold truncate">
                Alerte feu : {fireBin.id}
              </p>
              <p className="text-xs tabular-nums truncate">
                {fireBin.temp.toFixed(1).replace('.', ',')} °C • {fireBin.district}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('fire-alert')}
            className="min-h-[44px] px-3 rounded-xl bg-light-surface-container text-light-on-surface text-xs font-semibold shrink-0"
          >
            J’y vais
          </button>
        </div>
      )}

      <main className="flex-1 p-4 flex flex-col gap-3 pb-24">
        {route.stops.map((stop, idx) => {
          const bin = bins.find((b) => b.id === stop.binId);
          if (!bin) return null;
          const isFire = bin.status === 'FIRE' && !stop.collected;

          return (
            <article
              key={stop.binId}
              className={`bg-light-surface-container dark:bg-dark-surface-container rounded-2xl p-4 shadow-sm flex flex-col gap-3 ${
                isFire
                  ? 'border-2 border-critical-red'
                  : 'border border-light-outline dark:border-dark-outline'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-3 min-w-0">
                  <span
                    className={`w-9 h-9 rounded-full flex items-center justify-center font-headline text-sm font-bold tabular-nums shrink-0 ${
                      stop.collected
                        ? 'bg-eco-green text-on-eco-green'
                        : isFire
                        ? 'bg-critical-red text-on-critical-red'
                        : 'bg-navy-sidebar text-on-navy-sidebar'
                    }`}
                  >
                    {stop.collected ? <Check className="w-5 h-5" /> : idx + 1}
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-mono text-sm font-semibold">{bin.id}</h2>
                    <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                      {bin.address}
                    </p>
                  </div>
                </div>

                {stop.collected ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-eco-green-container text-on-eco-green-container text-xs font-semibold shrink-0">
                    Collecté
                  </span>
                ) : isFire ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-critical-red text-on-critical-red text-xs font-semibold shrink-0 tabular-nums">
                    <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                    Feu • {bin.fill} %
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-critical-container text-on-critical-container text-xs font-semibold shrink-0 tabular-nums">
                    <AlertOctagon className="w-3.5 h-3.5" aria-hidden="true" />
                    Plein • {bin.fill} %
                  </span>
                )}
              </div>

              <div className="w-full h-2.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    stop.collected
                      ? 'bg-eco-green'
                      : bin.fill >= 80
                      ? 'bg-critical-red'
                      : 'bg-warning-yellow'
                  }`}
                  style={{ width: `${bin.fill}%` }}
                />
              </div>

              <button
                type="button"
                disabled={stop.collected}
                onClick={() => onMarkCollected(stop.binId)}
                className={`w-full inline-flex items-center justify-center gap-2 min-h-[52px] px-5 rounded-2xl text-sm font-semibold transition-all ${
                  stop.collected
                    ? 'bg-eco-green-container text-on-eco-green-container'
                    : 'bg-light-primary text-light-on-primary hover:opacity-95'
                }`}
              >
                {stop.collected ? (
                  <>
                    <Check className="w-5 h-5" aria-hidden="true" />
                    <span>Collecté ({bin.id})</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                    <span>Collecté</span>
                  </>
                )}
              </button>
            </article>
          );
        })}

        {allCollected && (
          <button
            type="button"
            onClick={() => onNavigate('summary')}
            className="w-full inline-flex items-center justify-center gap-2 min-h-[56px] px-5 rounded-2xl bg-navy-sidebar text-on-navy-sidebar text-sm font-semibold shadow-sm mt-2"
          >
            <Flag className="w-5 h-5 text-eco-green" aria-hidden="true" />
            <span>Voir le bilan de fin de tournée</span>
          </button>
        )}
      </main>
    </div>
  );
};
