import React from 'react';
import { CheckCircle2, Compass, Navigation } from 'lucide-react';
import { Bin, CollectionRoute } from '../../types';

interface DriverNavigationProps {
  route: CollectionRoute;
  bins: Bin[];
  onMarkCollected: (binId: string) => void;
}

export const DriverNavigation: React.FC<DriverNavigationProps> = ({
  route,
  bins,
  onMarkCollected,
}) => {
  const nextIndex = route.stops.findIndex((s) => !s.collected);
  const effectiveIndex = nextIndex === -1 ? 0 : nextIndex;
  const nextStop = route.stops[effectiveIndex];
  const nextBin = bins.find((b) => b.id === nextStop?.binId) ?? bins[0];
  const allDone = nextIndex === -1;

  return (
    <div className="flex flex-col flex-1 bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface relative overflow-hidden">
      {/* Top Navigation Header */}
      <header className="relative z-20 bg-navy-sidebar text-on-navy-sidebar px-4 py-3 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-medium text-dark-on-surface-variant">
            {allDone
              ? 'Tournée terminée'
              : `Prochain arrêt • #${effectiveIndex + 1}`}
          </p>
          <h1 className="font-headline text-lg font-semibold text-on-navy-sidebar truncate">
            {nextBin.address.split(',')[0]}
          </h1>
        </div>
        <span className="px-3 py-1 rounded-full bg-smart-accent text-on-smart-accent text-xs font-semibold tabular-nums shrink-0">
          450 m
        </span>
      </header>

      {/* Map Canvas with Active Route */}
      <main className="flex-1 relative bg-light-surface-container-low dark:bg-[#131b2e] min-h-[380px]">
        <svg
          viewBox="0 0 390 460"
          className="w-full h-full object-cover"
          role="img"
          aria-label={`Itinéraire vers le prochain bac ${nextBin.id} à Sousse`}
        >
          <rect
            width="390"
            height="460"
            className="fill-light-surface-container-low dark:fill-[#131b2e]"
          />
          <path
            d="M 305 0 Q 325 160 345 310 T 370 460 L 390 460 L 390 0 Z"
            className="fill-smart-accent-container dark:fill-[#0c2d48]"
          />
          <path
            d="M 30 140 L 350 165"
            className="stroke-white dark:stroke-dark-surface-container-high"
            strokeWidth="10"
            strokeLinecap="round"
          />
          <path
            d="M 180 40 L 205 430"
            className="stroke-white dark:stroke-dark-surface-container-high"
            strokeWidth="10"
            strokeLinecap="round"
          />
          {/* Active Truck Route Polyline */}
          <polyline
            points="110,350 195,305 188,195 265,158"
            fill="none"
            stroke="#0EA5E9"
            strokeWidth="6"
            strokeDasharray="10 6"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="route-flow-line"
          />
          {/* Truck Current Position */}
          <circle cx="110" cy="350" r="14" fill="#0F172A" stroke="#FFFFFF" strokeWidth="3" />
          {/* Next Bin Marker */}
          <circle
            cx="265"
            cy="158"
            r="17"
            fill={nextBin.status === 'FIRE' ? '#DC2626' : '#006E2D'}
            stroke="#FFFFFF"
            strokeWidth="3"
          />
          <text
            x="265"
            y="163"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="12"
            fontWeight="700"
          >
            {effectiveIndex + 1}
          </text>
        </svg>
      </main>

      {/* Next Stop Card + External GPS Links */}
      <section
        aria-label="Détails du prochain bac"
        className="relative z-20 bg-light-surface-container dark:bg-dark-surface-container border-t border-light-outline-variant dark:border-dark-outline-variant p-4 pb-24 flex flex-col gap-3 shadow-lg"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="font-mono text-sm font-semibold tabular-nums">
              {nextBin.id} • {nextBin.fill} %
            </span>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              Temps estimé : 3 min · {nextBin.lat.toFixed(4)}, {nextBin.lng.toFixed(4)}
            </p>
          </div>
          <span
            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold shrink-0 ${
              nextBin.status === 'FIRE'
                ? 'bg-critical-red text-on-critical-red'
                : nextBin.fill >= 80
                ? 'bg-critical-container text-on-critical-container'
                : 'bg-eco-green-container text-on-eco-green-container'
            }`}
          >
            {nextBin.status === 'FIRE'
              ? 'Feu'
              : nextBin.fill >= 80
              ? 'Plein'
              : 'Collecté'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <a
            href={`https://maps.google.com/?q=${nextBin.lat},${nextBin.lng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 min-h-[52px] px-4 rounded-2xl bg-light-primary text-light-on-primary text-sm font-semibold"
          >
            <Navigation className="w-5 h-5" aria-hidden="true" />
            <span>Naviguer</span>
          </a>
          <a
            href={`https://waze.com/ul?ll=${nextBin.lat},${nextBin.lng}&navigate=yes`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 min-h-[52px] px-4 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline dark:border-dark-outline text-sm font-semibold"
          >
            <Compass className="w-5 h-5 text-smart-accent" aria-hidden="true" />
            <span>Waze</span>
          </a>
        </div>

        {!allDone && (
          <button
            type="button"
            onClick={() => onMarkCollected(nextBin.id)}
            className="w-full inline-flex items-center justify-center gap-2 min-h-[46px] px-4 rounded-2xl bg-eco-green-container text-on-eco-green-container text-xs font-semibold"
          >
            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            <span>Marquer {nextBin.id} comme collecté</span>
          </button>
        )}
      </section>
    </div>
  );
};
