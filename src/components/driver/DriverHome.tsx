import React, { useState } from 'react';
import {
  AlertOctagon,
  Clock,
  Flame,
  MapPin,
  Navigation,
  PlayCircle,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import { Bin, CollectionRoute, DriverRoute } from '../../types';

interface DriverHomeProps {
  route: CollectionRoute;
  bins: Bin[];
  fireBin?: Bin;
  onStartRoute: () => void;
  onNavigate: (r: DriverRoute) => void;
  onReportIssue: (msg: string) => void;
}

export const DriverHome: React.FC<DriverHomeProps> = ({
  route,
  bins,
  fireBin,
  onStartRoute,
  onNavigate,
  onReportIssue,
}) => {
  const [issueOpen, setIssueOpen] = useState(false);
  const [issueText, setIssueText] = useState('');
  const [issueSent, setIssueSent] = useState(false);

  const routeBins = route.stops
    .map((s) => ({ stop: s, bin: bins.find((b) => b.id === s.binId) }))
    .filter((x): x is { stop: typeof route.stops[number]; bin: Bin } => Boolean(x.bin));

  const fireCount = routeBins.filter((x) => x.bin.status === 'FIRE').length;
  const criticalCount = routeBins.filter((x) => x.bin.fill >= 80 && x.bin.status !== 'FIRE').length;
  const remainingCount = routeBins.filter((x) => !x.stop.collected).length;

  const firstName = route.driverName.split(' ')[0] || 'Karim';
  const durationLabel =
    route.durationMin >= 60
      ? `${Math.floor(route.durationMin / 60)} h ${String(route.durationMin % 60).padStart(2, '0')}`
      : `${route.durationMin} min`;

  const handleIssueSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!issueText.trim()) return;
    onReportIssue(issueText.trim());
    setIssueText('');
    setIssueSent(true);
    setIssueOpen(false);
  };

  return (
    <div className="flex flex-col flex-1 bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
      {/* Top Driver Header */}
      <header className="sticky top-0 z-20 bg-navy-sidebar text-on-navy-sidebar px-4 py-3 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="font-headline text-lg font-semibold text-on-navy-sidebar truncate">
            Bonjour, {firstName}
          </h1>
          <p className="text-xs font-medium text-dark-on-surface-variant truncate">
            Camion {route.truckId} • Sam. 19 déc. 2026
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-dark-surface-container border border-dark-outline text-xs font-semibold text-on-navy-sidebar shrink-0">
          <span className="w-2 h-2 rounded-full bg-eco-green" aria-hidden="true" />
          En ligne
        </span>
      </header>

      <main className="flex-1 p-4 flex flex-col gap-4 pb-24">
        {/* Priority Fire Alert Banner */}
        {fireBin && (
          <div
            role="alert"
            className="p-3 rounded-2xl bg-critical-red text-on-critical-red flex items-center justify-between gap-2 shadow-sm"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Flame className="w-6 h-6 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-xs font-semibold truncate">
                  Alerte incendie : {fireBin.id}
                </p>
                <p className="text-xs truncate tabular-nums">
                  {fireBin.district} • {fireBin.temp.toFixed(1).replace('.', ',')} °C
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('fire-alert')}
              className="inline-flex items-center justify-center min-h-[44px] px-3.5 rounded-xl bg-light-surface-container text-light-on-surface text-xs font-semibold shrink-0 hover:opacity-95"
            >
              Voir
            </button>
          </div>
        )}

        {/* Today's Route Card */}
        <section
          aria-label="Tournée du jour"
          className="bg-light-surface-container dark:bg-dark-surface-container border border-light-outline dark:border-dark-outline rounded-2xl p-4 shadow-sm flex flex-col gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Tournée du jour
              </p>
              <h2 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {route.id}
              </h2>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-smart-accent-container text-on-smart-accent-container text-xs font-semibold tabular-nums">
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              Départ {route.departureTime}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="p-2.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low flex flex-col gap-0.5">
              <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Bacs
              </span>
              <span className="font-headline text-lg font-bold tabular-nums">
                {route.stops.length}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low flex flex-col gap-0.5">
              <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Distance
              </span>
              <span className="font-headline text-lg font-bold tabular-nums">
                {route.distanceKm.toFixed(1).replace('.', ',')} km
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low flex flex-col gap-0.5">
              <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Durée
              </span>
              <span className="font-headline text-lg font-bold tabular-nums">
                {durationLabel}
              </span>
            </div>
          </div>
        </section>

        {/* Route Preview Mini-Map */}
        <section
          aria-label="Aperçu de l'itinéraire"
          className="bg-light-surface-container dark:bg-dark-surface-container border border-light-outline dark:border-dark-outline rounded-2xl p-3.5 shadow-sm flex flex-col gap-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold">Aperçu de l’itinéraire</span>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <MapPin className="w-3.5 h-3.5 text-light-secondary dark:text-dark-secondary" aria-hidden="true" />
              Sousse Centre
            </span>
          </div>
          <svg
            viewBox="0 0 340 150"
            className="w-full h-36 rounded-xl bg-light-surface-container-low dark:bg-[#131b2e] border border-light-outline-variant dark:border-dark-outline"
            role="img"
            aria-label="Mini-carte de l'itinéraire avec les bacs numérotés"
          >
            <path
              d="M 0 42 L 340 42 M 0 98 L 340 98 M 90 0 L 90 150 M 220 0 L 220 150"
              className="stroke-light-outline-variant dark:stroke-dark-outline"
              strokeWidth="2"
            />
            <path
              d="M 40 130 Q 120 110, 175 65 T 300 45"
              fill="none"
              stroke="#0EA5E9"
              strokeWidth="3.5"
              strokeDasharray="6 4"
              className="route-flow-line"
            />
            {routeBins.slice(0, 4).map(({ stop, bin }, idx) => {
              const positions = [
                { cx: 58, cy: 122 },
                { cx: 142, cy: 88 },
                { cx: 222, cy: 60 },
                { cx: 298, cy: 44 },
              ];
              const p = positions[idx];
              const fill = stop.collected
                ? '#16A34A'
                : bin.status === 'FIRE'
                ? '#DC2626'
                : '#0F172A';
              return (
                <g key={bin.id}>
                  <circle cx={p.cx} cy={p.cy} r="13" fill={fill} stroke="#FFFFFF" strokeWidth="2.5" />
                  <text
                    x={p.cx}
                    y={p.cy + 4}
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="12"
                    fontWeight="700"
                  >
                    {idx + 1}
                  </text>
                </g>
              );
            })}
          </svg>
        </section>

        {/* 3 Summary Mini-Cards */}
        <section aria-label="Résumé des bacs" className="grid grid-cols-3 gap-2">
          <div className="bg-critical-container border border-critical-red rounded-2xl p-3 flex flex-col gap-1">
            <div className="flex items-center gap-1 text-on-critical-container">
              <Flame className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="text-xs font-semibold">Feu</span>
            </div>
            <p className="font-headline text-xl font-bold text-on-critical-container tabular-nums">
              {fireCount}
            </p>
          </div>
          <div className="bg-warning-container border border-warning-yellow rounded-2xl p-3 flex flex-col gap-1">
            <div className="flex items-center gap-1 text-on-warning-container">
              <AlertOctagon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="text-xs font-semibold">≥ 80 %</span>
            </div>
            <p className="font-headline text-xl font-bold text-on-warning-container tabular-nums">
              {criticalCount}
            </p>
          </div>
          <div className="bg-eco-green-container border border-eco-green rounded-2xl p-3 flex flex-col gap-1">
            <div className="flex items-center gap-1 text-on-eco-green-container">
              <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="text-xs font-semibold">Restants</span>
            </div>
            <p className="font-headline text-xl font-bold text-on-eco-green-container tabular-nums">
              {remainingCount}
            </p>
          </div>
        </section>

        {/* Primary Action + Secondary Link */}
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => {
              onStartRoute();
              onNavigate('list');
            }}
            className="w-full inline-flex items-center justify-center gap-2 min-h-[56px] px-6 rounded-2xl bg-light-primary text-light-on-primary text-sm font-semibold shadow-sm hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-smart-accent"
          >
            {route.status === 'EN_COURS' ? (
              <>
                <Navigation className="w-5 h-5" aria-hidden="true" />
                <span>Reprendre la tournée {route.id}</span>
              </>
            ) : (
              <>
                <PlayCircle className="w-6 h-6" aria-hidden="true" />
                <span>Démarrer la tournée</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setIssueOpen(true)}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] text-light-secondary dark:text-dark-secondary text-xs font-semibold hover:underline"
          >
            <Wrench className="w-4 h-4" aria-hidden="true" />
            <span>Signaler un problème sur le camion</span>
          </button>

          {issueSent && (
            <p className="text-xs font-semibold text-center text-light-primary dark:text-dark-primary">
              Problème transmis à la municipalité de Sousse.
            </p>
          )}
        </div>
      </main>

      {/* Issue Modal */}
      {issueOpen && (
        <div className="fixed inset-0 z-50 bg-navy-sidebar/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-sm bg-light-surface-container dark:bg-dark-surface-container rounded-2xl p-5 border border-light-outline dark:border-dark-outline shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-headline text-base font-bold">
                Problème camion {route.truckId}
              </h3>
              <button
                type="button"
                onClick={() => setIssueOpen(false)}
                aria-label="Fermer"
                className="p-1.5 rounded-lg hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={handleIssueSubmit} className="flex flex-col gap-3">
              <textarea
                rows={3}
                required
                value={issueText}
                onChange={(e) => setIssueText(e.target.value)}
                placeholder="Ex : Voyant hydraulique allumé, fuite benne..."
                className="w-full rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline dark:border-dark-outline p-3 text-sm"
              />
              <button
                type="submit"
                className="w-full min-h-[48px] rounded-xl bg-light-primary text-light-on-primary text-sm font-semibold"
              >
                Envoyer le signalement
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
