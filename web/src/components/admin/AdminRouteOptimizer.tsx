import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Flame,
  Navigation,
  Send,
  Sparkles,
} from 'lucide-react';
import { Bin, CollectionRoute, Driver, Truck } from '../../types';

interface AdminRouteOptimizerProps {
  bins: Bin[];
  drivers: Driver[];
  trucks: Truck[];
  activeRoute: CollectionRoute;
  searchQuery: string;
  onSaveRoute: (route: CollectionRoute) => void;
  onOpenDriverView: () => void;
}

const DEPOT = { x: 18, y: 78 };

function computeOptimalOrder(selectedBins: Bin[]): Bin[] {
  if (selectedBins.length <= 1) return selectedBins;
  // Fire bins are ALWAYS Priority 1 first
  const fires = selectedBins.filter((b) => b.status === 'FIRE');
  const others = selectedBins.filter((b) => b.status !== 'FIRE');
  const ordered: Bin[] = [...fires];
  let current = fires[fires.length - 1]
    ? { x: fires[fires.length - 1].x, y: fires[fires.length - 1].y }
    : DEPOT;
  const remaining = [...others];

  while (remaining.length > 0) {
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const dx = remaining[i].x - current.x;
      const dy = remaining[i].y - current.y;
      const d = Math.hypot(dx, dy);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    const [next] = remaining.splice(bestIdx, 1);
    ordered.push(next);
    current = { x: next.x, y: next.y };
  }
  return ordered;
}

export const AdminRouteOptimizer: React.FC<AdminRouteOptimizerProps> = ({
  bins,
  drivers,
  trucks,
  activeRoute,
  searchQuery,
  onSaveRoute,
  onOpenDriverView,
}) => {
  const [selectedDriverId, setSelectedDriverId] = useState(activeRoute.driverId);
  const [selectedTruckId, setSelectedTruckId] = useState(activeRoute.truckId);
  const [optimizedFeedback, setOptimizedFeedback] = useState<string | null>(null);

  const eligibleBins = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bins
      .filter((b) => b.status === 'FIRE' || b.fill >= 80 || activeRoute.stops.some((s) => s.binId === b.id))
      .filter((b) =>
        q
          ? b.id.toLowerCase().includes(q) ||
            b.address.toLowerCase().includes(q) ||
            b.district.toLowerCase().includes(q)
          : true
      )
      .sort((a, b) => {
        if (a.status === 'FIRE' && b.status !== 'FIRE') return -1;
        if (b.status === 'FIRE' && a.status !== 'FIRE') return 1;
        return b.fill - a.fill;
      });
  }, [bins, activeRoute.stops, searchQuery]);

  const [includedIds, setIncludedIds] = useState<string[]>(() =>
    activeRoute.stops.map((s) => s.binId)
  );

  const orderedSelectedBins = useMemo(() => {
    const chosen = bins.filter((b) => includedIds.includes(b.id));
    return computeOptimalOrder(chosen);
  }, [bins, includedIds]);

  const metrics = useMemo(() => {
    if (orderedSelectedBins.length === 0) {
      return { distanceKm: 0, durationMin: 0, avoided: bins.length, fuelSavedL: 0 };
    }
    let totalUnits = 0;
    let prev = DEPOT;
    orderedSelectedBins.forEach((b) => {
      totalUnits += Math.hypot(b.x - prev.x, b.y - prev.y);
      prev = { x: b.x, y: b.y };
    });
    const distanceKm = Number(Math.max(2.4, totalUnits * 0.14).toFixed(1));
    const durationMin = Math.round(distanceKm * 3.1 + orderedSelectedBins.length * 4);
    const avoided = Math.max(0, bins.length - orderedSelectedBins.length);
    const fuelSavedL = Number((avoided * 0.34).toFixed(1));
    return { distanceKm, durationMin, avoided, fuelSavedL };
  }, [orderedSelectedBins, bins.length]);

  const polylinePoints = useMemo(() => {
    const pts = [DEPOT, ...orderedSelectedBins.map((b) => ({ x: b.x, y: b.y }))];
    return pts.map((p) => `${p.x * 7},${p.y * 4.4}`).join(' ');
  }, [orderedSelectedBins]);

  const toggleBin = (id: string) => {
    setIncludedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
    setOptimizedFeedback(null);
  };

  const handleCalculateAndSend = () => {
    if (orderedSelectedBins.length === 0) return;
    const driver = drivers.find((d) => d.id === selectedDriverId) ?? drivers[0];
    const newRoute: CollectionRoute = {
      id: activeRoute.id,
      driverId: driver.id,
      driverName: driver.name,
      truckId: selectedTruckId,
      departureTime: activeRoute.departureTime,
      distanceKm: metrics.distanceKm,
      durationMin: metrics.durationMin,
      fuelSavedL: metrics.fuelSavedL,
      status: 'PLANIFIÉE',
      stops: orderedSelectedBins.map((b) => ({
        binId: b.id,
        priority: b.status === 'FIRE' ? 'P1' : 'P2',
        collected: false,
      })),
    };
    onSaveRoute(newRoute);
    setOptimizedFeedback(
      `Tournée ${newRoute.id} optimisée (${metrics.distanceKm.toFixed(1).replace('.', ',')} km) et envoyée à ${driver.name}.`
    );
  };

  return (
    <main className="flex-1 p-4 lg:p-6 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
      {/* Left Config & Eligible Bins */}
      <section className="lg:col-span-5 bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-5 flex flex-col justify-between gap-5">
        <div className="flex flex-col gap-5">
          <div>
            <h1 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface">
              Génération de tournée optimale
            </h1>
            <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
              Sélection automatique : priorité 1 incendie, priorité 2 remplissage ≥ 80 %.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1.5">
                Chauffeur
              </label>
              <select
                value={selectedDriverId}
                onChange={(e) => setSelectedDriverId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline dark:border-dark-outline text-sm"
              >
                {drivers
                  .filter((d) => d.status !== 'Hors service')
                  .map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1.5">
                Camion-benne
              </label>
              <select
                value={selectedTruckId}
                onChange={(e) => setSelectedTruckId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline dark:border-dark-outline text-sm"
              >
                {trucks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.id} ({t.tonnage} tonnes)
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Ordered Eligible Bins */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                Bacs éligibles sélectionnés ({orderedSelectedBins.length} / {eligibleBins.length})
              </span>
              <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Ordre optimal TSP
              </span>
            </div>

            <div className="flex flex-col gap-2 max-h-[340px] overflow-y-auto pr-1">
              {eligibleBins.map((bin) => {
                const orderIdx = orderedSelectedBins.findIndex((x) => x.id === bin.id);
                const included = orderIdx !== -1;
                const isFire = bin.status === 'FIRE';

                return (
                  <button
                    key={bin.id}
                    type="button"
                    onClick={() => toggleBin(bin.id)}
                    className={`w-full flex items-center justify-between gap-2 p-3 rounded-xl border text-left transition-all ${
                      included && isFire
                        ? 'bg-critical-container text-on-critical-container border-critical-red'
                        : included
                        ? 'bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface'
                        : 'bg-transparent border-dashed border-light-outline dark:border-dark-outline text-light-on-surface-variant dark:text-dark-on-surface-variant opacity-65'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-6 h-6 rounded-full text-xs font-semibold flex items-center justify-center tabular-nums shrink-0 ${
                          included && isFire
                            ? 'bg-critical-red text-on-critical-red'
                            : included
                            ? 'bg-navy-sidebar text-on-navy-sidebar'
                            : 'bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface-variant'
                        }`}
                      >
                        {included ? orderIdx + 1 : '+'}
                      </span>
                      <span className="font-mono text-xs font-semibold shrink-0">
                        {bin.id}
                      </span>
                      <span className="text-sm truncate">{bin.address}</span>
                    </div>
                    <span className="text-xs font-semibold whitespace-nowrap shrink-0 tabular-nums">
                      {isFire ? `P1 • Feu (${bin.fill} %)` : `P2 • ${bin.fill} %`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={handleCalculateAndSend}
            disabled={orderedSelectedBins.length === 0}
            className="w-full inline-flex items-center justify-center gap-2 min-h-[48px] px-5 rounded-xl bg-light-primary text-light-on-primary text-sm font-semibold hover:opacity-95 disabled:opacity-50"
          >
            <Sparkles className="w-5 h-5" aria-hidden="true" />
            <span>Calculer et envoyer la tournée</span>
          </button>

          {optimizedFeedback && (
            <div className="p-3 rounded-xl bg-eco-green-container text-on-eco-green-container text-xs font-semibold flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                {optimizedFeedback}
              </span>
              <button
                type="button"
                onClick={onOpenDriverView}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-light-primary text-light-on-primary whitespace-nowrap shrink-0"
              >
                <Send className="w-3 h-3" aria-hidden="true" />
                Voir
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Right Map Polyline & Savings */}
      <section className="lg:col-span-7 flex flex-col gap-4">
        {/* Savings Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-3.5">
            <p className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Distance totale
            </p>
            <p className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums mt-0.5">
              {metrics.distanceKm.toFixed(1).replace('.', ',')} km
            </p>
          </div>
          <div className="bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-3.5">
            <p className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Durée estimée
            </p>
            <p className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums mt-0.5">
              {metrics.durationMin} min
            </p>
          </div>
          <div className="bg-eco-green-container border border-eco-green rounded-xl p-3.5">
            <p className="text-xs font-semibold text-on-eco-green-container">
              Bacs vides évités
            </p>
            <p className="font-headline text-xl font-bold text-on-eco-green-container tabular-nums mt-0.5">
              {metrics.avoided} / {bins.length}
            </p>
          </div>
          <div className="bg-smart-accent-container border border-smart-accent rounded-xl p-3.5">
            <p className="text-xs font-semibold text-on-smart-accent-container">
              Carburant économisé
            </p>
            <p className="font-headline text-xl font-bold text-on-smart-accent-container tabular-nums mt-0.5">
              {metrics.fuelSavedL.toFixed(1).replace('.', ',')} L
            </p>
          </div>
        </div>

        {/* Numbered Polyline Map */}
        <div className="flex-1 relative rounded-xl border border-light-outline dark:border-dark-outline bg-light-surface-container-low dark:bg-dark-surface-container-low overflow-hidden min-h-[420px]">
          <svg
            viewBox="0 0 700 440"
            className="w-full h-full object-cover"
            role="img"
            aria-label="Itinéraire numéroté de la tournée à Sousse"
          >
            <rect
              width="700"
              height="440"
              className="fill-light-surface-container-low dark:fill-[#131b2e]"
            />
            <path
              d="M 550 0 Q 575 140 600 280 T 635 440 L 700 440 L 700 0 Z"
              className="fill-smart-accent-container dark:fill-[#0c2d48]"
            />
            <path
              d="M 60 220 L 580 230"
              className="stroke-white dark:stroke-dark-surface-container-high"
              strokeWidth="8"
            />
            <path
              d="M 350 40 L 380 410"
              className="stroke-white dark:stroke-dark-surface-container-high"
              strokeWidth="8"
            />
            <path
              d="M 100 105 L 555 130"
              className="stroke-light-outline dark:stroke-dark-outline"
              strokeWidth="5"
            />

            {/* Optimal Route Polyline */}
            {orderedSelectedBins.length > 0 && (
              <polyline
                points={polylinePoints}
                fill="none"
                stroke="#0EA5E9"
                strokeWidth="4.5"
                strokeDasharray="10 6"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="route-flow-line"
              />
            )}

            {/* Depot */}
            <circle cx={DEPOT.x * 7} cy={DEPOT.y * 4.4} r="15" fill="#0F172A" stroke="#FFFFFF" strokeWidth="2.5" />
            <text
              x={DEPOT.x * 7}
              y={DEPOT.y * 4.4 + 4}
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="11"
              fontWeight="700"
            >
              D
            </text>

            {/* Ordered Stops */}
            {orderedSelectedBins.map((bin, idx) => {
              const cx = bin.x * 7;
              const cy = bin.y * 4.4;
              const isFire = bin.status === 'FIRE';
              return (
                <g key={bin.id}>
                  {isFire && (
                    <circle cx={cx} cy={cy} r="22" fill="#DC2626" fillOpacity="0.24" />
                  )}
                  <circle
                    cx={cx}
                    cy={cy}
                    r="15"
                    fill={isFire ? '#DC2626' : '#006E2D'}
                    stroke="#FFFFFF"
                    strokeWidth="2.5"
                  />
                  <text
                    x={cx}
                    y={cy + 4}
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="12"
                    fontWeight="700"
                  >
                    {idx + 1}
                  </text>
                  <text
                    x={cx}
                    y={cy + 29}
                    textAnchor="middle"
                    className="fill-light-on-surface dark:fill-dark-on-surface"
                    fontSize="10"
                    fontWeight="600"
                  >
                    {bin.id}
                  </text>
                </g>
              );
            })}
          </svg>

          <div className="absolute bottom-3 left-3 bg-light-surface-container/95 dark:bg-dark-surface-container/95 border border-light-outline-variant dark:border-dark-outline-variant rounded-xl px-3 py-2 flex flex-wrap items-center gap-3 text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-navy-sidebar" aria-hidden="true" />
              Dépôt Sousse
            </span>
            <span className="inline-flex items-center gap-1 text-critical-red">
              <Flame className="w-3.5 h-3.5" aria-hidden="true" />
              P1 Incendie
            </span>
            <span className="inline-flex items-center gap-1 text-light-primary dark:text-dark-primary">
              <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
              P2 ≥ 80 %
            </span>
          </div>
        </div>
      </section>
    </main>
  );
};
