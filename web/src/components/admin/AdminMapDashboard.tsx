import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  BatteryCharging,
  BatteryWarning,
  CheckCircle,
  CheckCircle2,
  Flame,
  Layers,
  MapPin,
  PlusCircle,
  Thermometer,
  Trash2,
} from 'lucide-react';
import { Bin, BinStatus, District } from '../../types';
import Map3D from '../Map3D';

interface AdminMapDashboardProps {
  bins: Bin[];
  searchQuery: string;
  activeRouteId: string;
  activeRouteBinIds: string[];
  onAddBinToRoute: (binId: string) => void;
  onGoToAlerts: () => void;
}

export const AdminMapDashboard: React.FC<AdminMapDashboardProps> = ({
  bins,
  searchQuery,
  activeRouteId,
  activeRouteBinIds,
  onAddBinToRoute,
  onGoToAlerts,
}) => {
  const [selectedId, setSelectedId] = useState<string>('BIN-014');
  const [view3d, setView3d] = useState<boolean>(false);
  const [statusFilter, setStatusFilter] = useState<'ALL' | BinStatus>('ALL');
  const [districtFilter, setDistrictFilter] = useState<'ALL' | District>('ALL');
  const [lowBatteryOnly, setLowBatteryOnly] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState<string | null>(null);

  const counts = useMemo(() => {
    return {
      total: bins.length,
      ok: bins.filter((b) => b.status === 'OK').length,
      warning: bins.filter((b) => b.status === 'WARNING').length,
      critical: bins.filter((b) => b.status === 'CRITICAL').length,
      fire: bins.filter((b) => b.status === 'FIRE').length,
    };
  }, [bins]);

  const fireBin = useMemo(() => bins.find((b) => b.status === 'FIRE'), [bins]);

  const filteredBins = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bins.filter((b) => {
      if (statusFilter !== 'ALL' && b.status !== statusFilter) return false;
      if (districtFilter !== 'ALL' && b.district !== districtFilter) return false;
      if (lowBatteryOnly && b.battery >= 3.6) return false;
      if (
        q &&
        !b.id.toLowerCase().includes(q) &&
        !b.address.toLowerCase().includes(q) &&
        !b.district.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [bins, statusFilter, districtFilter, lowBatteryOnly, searchQuery]);

  const selectedBin = useMemo(
    () => bins.find((b) => b.id === selectedId) ?? filteredBins[0] ?? bins[0],
    [bins, filteredBins, selectedId]
  );

  const handleSelectBin = (id: string) => {
    setSelectedId(id);
    setAddedFeedback(null);
  };

  const handleAddToRoute = () => {
    if (!selectedBin) return;
    onAddBinToRoute(selectedBin.id);
    setAddedFeedback(`Bac ${selectedBin.id} ajouté à la tournée optimale ${activeRouteId}`);
  };

  const markerColorClass = (status: BinStatus) => {
    if (status === 'FIRE' || status === 'CRITICAL')
      return 'bg-critical-red text-on-critical-red';
    if (status === 'WARNING') return 'bg-warning-yellow text-on-warning-yellow';
    return 'bg-eco-green text-on-eco-green';
  };

  const getStatusBadge = (status: BinStatus) => {
    if (status === 'FIRE') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-critical-red text-on-critical-red text-xs font-semibold whitespace-nowrap">
          <Flame className="w-3.5 h-3.5" aria-hidden="true" />
          Incendie
        </span>
      );
    }
    if (status === 'CRITICAL') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-critical-container text-on-critical-container text-xs font-semibold whitespace-nowrap">
          <AlertOctagon className="w-3.5 h-3.5" aria-hidden="true" />
          Critique
        </span>
      );
    }
    if (status === 'WARNING') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-warning-container text-on-warning-container text-xs font-semibold whitespace-nowrap">
          <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
          À surveiller
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-eco-green-container text-on-eco-green-container text-xs font-semibold whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
        Disponible
      </span>
    );
  };

  const chartPath = useMemo(() => {
    if (!selectedBin) return { line: '', area: '', lastY: 70 };
    const pts = selectedBin.history24h;
    const width = 280;
    const height = 84;
    const coords = pts.map((val, idx) => {
      const x = (idx / Math.max(1, pts.length - 1)) * width;
      const y = height - Math.min(100, Math.max(0, val)) * 0.72 - 6;
      return { x, y };
    });
    const line = coords
      .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');
    const area = `${line} L ${width} ${height + 6} L 0 ${height + 6} Z`;
    return { line, area, lastY: coords[coords.length - 1]?.y ?? 40 };
  }, [selectedBin]);

  const isInRoute = selectedBin ? activeRouteBinIds.includes(selectedBin.id) : false;

  return (
    <div className="flex-1 flex flex-col">
      {/* Priority Fire Alert Banner */}
      {fireBin && (
        <div
          role="alert"
          className="mx-4 lg:mx-6 mt-4 flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-critical-red text-on-critical-red"
        >
          <div className="flex items-center gap-3 min-w-0">
            <Flame className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span className="text-sm font-semibold">
              Alerte incendie prioritaire : {fireBin.id} ({fireBin.address}) —{' '}
              {fireBin.temp.toFixed(1).replace('.', ',')} °C ({fireBin.tempDelta})
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleSelectBin(fireBin.id)}
              className="px-3 py-1.5 rounded-lg bg-light-surface-container text-light-on-surface text-xs font-semibold hover:opacity-90 whitespace-nowrap"
            >
              Localiser
            </button>
            <button
              type="button"
              onClick={onGoToAlerts}
              className="px-3 py-1.5 rounded-lg bg-on-critical-container/30 text-on-critical-red text-xs font-semibold hover:bg-on-critical-container/45 whitespace-nowrap"
            >
              Voir alertes
            </button>
          </div>
        </div>
      )}

      {/* KPI Counters Strip */}
      <section
        aria-label="Compteurs des bacs"
        className="px-4 lg:px-6 pt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3"
      >
        <button
          type="button"
          onClick={() => setStatusFilter('ALL')}
          className={`text-left bg-light-surface-container dark:bg-dark-surface-container border rounded-xl p-3.5 shadow-sm transition-colors ${
            statusFilter === 'ALL'
              ? 'border-smart-accent'
              : 'border-light-outline-variant dark:border-dark-outline-variant'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Total bacs
            </span>
            <Layers className="w-4 h-4 text-smart-accent shrink-0" aria-hidden="true" />
          </div>
          <p className="font-headline text-2xl font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {counts.total}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('OK')}
          className={`text-left bg-light-surface-container dark:bg-dark-surface-container border rounded-xl p-3.5 shadow-sm transition-colors ${
            statusFilter === 'OK'
              ? 'border-eco-green'
              : 'border-light-outline-variant dark:border-dark-outline-variant'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Verts (&lt; 50 %)
            </span>
            <CheckCircle className="w-4 h-4 text-eco-green shrink-0" aria-hidden="true" />
          </div>
          <p className="font-headline text-2xl font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {counts.ok}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('WARNING')}
          className={`text-left bg-light-surface-container dark:bg-dark-surface-container border rounded-xl p-3.5 shadow-sm transition-colors ${
            statusFilter === 'WARNING'
              ? 'border-warning-yellow'
              : 'border-light-outline-variant dark:border-dark-outline-variant'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Jaunes (50-79 %)
            </span>
            <AlertTriangle className="w-4 h-4 text-warning-yellow shrink-0" aria-hidden="true" />
          </div>
          <p className="font-headline text-2xl font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {counts.warning}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('CRITICAL')}
          className={`text-left bg-light-surface-container dark:bg-dark-surface-container border rounded-xl p-3.5 shadow-sm transition-colors ${
            statusFilter === 'CRITICAL'
              ? 'border-critical-red'
              : 'border-light-outline-variant dark:border-dark-outline-variant'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Rouges (≥ 80 %)
            </span>
            <AlertOctagon className="w-4 h-4 text-critical-red shrink-0" aria-hidden="true" />
          </div>
          <p className="font-headline text-2xl font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {counts.critical}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('FIRE')}
          className={`text-left bg-critical-container border rounded-xl p-3.5 shadow-sm transition-colors ${
            statusFilter === 'FIRE' ? 'border-critical-red ring-2 ring-critical-red/30' : 'border-critical-red'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-xs font-semibold text-on-critical-container">
              Alertes feu
            </span>
            <Flame className="w-4 h-4 text-critical-red shrink-0" aria-hidden="true" />
          </div>
          <p className="font-headline text-2xl font-bold text-on-critical-container tabular-nums">
            {counts.fire}
          </p>
        </button>
      </section>

      {/* Filters Bar */}
      <section
        aria-label="Filtres de la carte"
        className="px-4 lg:px-6 pt-3 flex flex-wrap items-center justify-between gap-3"
      >
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filtrer par statut"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | BinStatus)}
            className="px-3 py-2 rounded-xl bg-light-surface-container dark:bg-dark-surface-container border border-light-outline dark:border-dark-outline text-xs font-semibold text-light-on-surface dark:text-dark-on-surface"
          >
            <option value="ALL">Tous les statuts ({counts.total})</option>
            <option value="FIRE">Alerte incendie ({counts.fire})</option>
            <option value="CRITICAL">Critique ≥ 80 % ({counts.critical})</option>
            <option value="WARNING">À surveiller 50-79 % ({counts.warning})</option>
            <option value="OK">Disponible &lt; 50 % ({counts.ok})</option>
          </select>

          <select
            aria-label="Filtrer par quartier"
            value={districtFilter}
            onChange={(e) => setDistrictFilter(e.target.value as 'ALL' | District)}
            className="px-3 py-2 rounded-xl bg-light-surface-container dark:bg-dark-surface-container border border-light-outline dark:border-dark-outline text-xs font-semibold text-light-on-surface dark:text-dark-on-surface"
          >
            <option value="ALL">Tous les quartiers de Sousse</option>
            <option value="Centre">Centre &amp; Av. Bourguiba</option>
            <option value="Medina">Médina de Sousse</option>
            <option value="Boujaafar">Corniche Boujaafar</option>
            <option value="Khezama">Khezama Est / Ouest</option>
            <option value="Sahloul">Sahloul</option>
          </select>

          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-light-surface-container dark:bg-dark-surface-container border border-light-outline dark:border-dark-outline cursor-pointer">
            <input
              type="checkbox"
              checked={lowBatteryOnly}
              onChange={(e) => setLowBatteryOnly(e.target.checked)}
              className="rounded text-light-primary focus:ring-smart-accent"
            />
            <BatteryWarning className="w-4 h-4 text-warning-yellow shrink-0" aria-hidden="true" />
            <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
              Batterie faible (&lt; 3,6 V)
            </span>
          </label>
        </div>

        <button
          type="button"
          onClick={() => setView3d((v) => !v)}
          className="px-3 py-2 rounded-xl bg-light-surface-container dark:bg-dark-surface-container border border-light-outline dark:border-dark-outline text-xs font-semibold text-light-on-surface dark:text-dark-on-surface"
        >
          {view3d ? 'Vue 2D' : 'Vue 3D'}
        </button>

        <div className="flex items-center gap-1.5 text-light-on-surface-variant dark:text-dark-on-surface-variant text-xs font-medium">
          <MapPin className="w-4 h-4 text-light-primary dark:text-dark-primary shrink-0" aria-hidden="true" />
          <span className="tabular-nums">Sousse, Tunisie (35.8256° N, 10.6369° E)</span>
        </div>
      </section>

      {/* Map + Side Detail Panel */}
      <main className="flex-1 p-4 lg:p-6 pt-3 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Interactive Sousse Map Canvas */}
        <div className="lg:col-span-8 relative rounded-xl border border-light-outline dark:border-dark-outline bg-light-surface-container-low dark:bg-dark-surface-container-low overflow-hidden min-h-[480px] lg:min-h-[540px]">
          {view3d && (
            <div className="absolute inset-0 z-0">
              <Map3D />
            </div>
          )}
          <svg
            viewBox="0 0 800 540"
            style={{ display: view3d ? 'none' : 'block' }}
            className="w-full h-full object-cover"
            preserveAspectRatio="none"
            role="img"
            aria-label="Carte des 25 bacs IoT autour de Sousse"
          >
            <rect width="800" height="540" className="fill-light-surface-container-low dark:fill-[#131b2e]" />
            {/* Sea */}
            <path
              d="M 620 0 Q 645 140 675 260 T 720 540 L 800 540 L 800 0 Z"
              className="fill-smart-accent-container dark:fill-[#0c2d48]"
            />
            <path
              d="M 620 0 Q 645 140 675 260 T 720 540"
              fill="none"
              stroke="#0EA5E9"
              strokeWidth="2"
              strokeOpacity="0.45"
            />
            {/* Parks */}
            <rect
              x="460"
              y="130"
              width="95"
              height="60"
              rx="12"
              className="fill-eco-green-container/65 dark:fill-eco-green/20"
            />
            <rect
              x="210"
              y="290"
              width="110"
              height="75"
              rx="12"
              className="fill-eco-green-container/50 dark:fill-eco-green/15"
            />
            {/* Roads */}
            <path
              d="M 60 80 L 635 165"
              className="stroke-light-outline dark:stroke-dark-outline"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <path
              d="M 90 250 L 665 275"
              className="stroke-white dark:stroke-dark-surface-container-high"
              strokeWidth="9"
              strokeLinecap="round"
            />
            <path
              d="M 90 250 L 665 275"
              className="stroke-light-outline dark:stroke-dark-outline"
              strokeWidth="2"
              strokeDasharray="6 6"
            />
            <path
              d="M 380 30 L 420 510"
              className="stroke-white dark:stroke-dark-surface-container-high"
              strokeWidth="8"
              strokeLinecap="round"
            />
            <path
              d="M 180 410 L 690 420"
              className="stroke-light-outline dark:stroke-dark-outline"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <path
              d="M 555 20 L 650 490"
              className="stroke-white dark:stroke-dark-surface-container-high"
              strokeWidth="6"
              strokeLinecap="round"
            />
            {/* Medina */}
            <polygon
              points="460,305 568,295 588,405 478,415"
              className="fill-light-surface-container-high dark:fill-dark-surface-container stroke-light-outline dark:stroke-dark-outline"
              strokeWidth="2"
            />
            {/* Labels */}
            <text
              x="145"
              y="108"
              className="fill-light-on-surface-variant dark:fill-dark-on-surface-variant"
              fontSize="13"
              fontWeight="600"
            >
              Khezama
            </text>
            <text
              x="150"
              y="345"
              className="fill-light-on-surface-variant dark:fill-dark-on-surface-variant"
              fontSize="13"
              fontWeight="600"
            >
              Sahloul
            </text>
            <text
              x="510"
              y="222"
              className="fill-light-on-surface-variant dark:fill-dark-on-surface-variant"
              fontSize="13"
              fontWeight="600"
            >
              Boujaafar
            </text>
            <text
              x="498"
              y="362"
              className="fill-light-on-surface dark:fill-dark-on-surface"
              fontSize="13"
              fontWeight="700"
            >
              Médina
            </text>
            <text
              x="675"
              y="200"
              className="fill-light-secondary dark:fill-dark-secondary"
              fontSize="12"
              fontWeight="600"
            >
              Mer Méditerranée
            </text>
          </svg>

          {/* Interactive Bin Markers */}
          <div className="absolute inset-0">
            {filteredBins.map((b) => {
              const isSelected = selectedBin?.id === b.id;
              const isFire = b.status === 'FIRE';
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => handleSelectBin(b.id)}
                  style={{ left: `${b.x}%`, top: `${b.y}%` }}
                  aria-label={`${b.id} — ${b.fill} %`}
                  title={`${b.id} · ${b.address} (${b.fill} %)`}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1 px-2 py-1 rounded-full shadow-md transition-transform ${markerColorClass(
                    b.status
                  )} ${
                    isSelected
                      ? 'ring-4 ring-smart-accent scale-115 z-20'
                      : 'ring-2 ring-light-surface-container dark:ring-dark-surface-container hover:scale-105 z-10'
                  } ${isFire ? 'fire-marker-pulse z-30' : ''}`}
                >
                  {isFire ? (
                    <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : b.status === 'CRITICAL' ? (
                    <AlertOctagon className="w-3 h-3" aria-hidden="true" />
                  ) : b.status === 'WARNING' ? (
                    <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                  ) : (
                    <Trash2 className="w-3 h-3" aria-hidden="true" />
                  )}
                  <span className="font-mono text-[11px] font-semibold tabular-nums">
                    {b.fill}%
                  </span>
                </button>
              );
            })}
          </div>

          {filteredBins.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center bg-light-surface/70 dark:bg-dark-surface/70 p-4">
              <div className="bg-light-surface-container dark:bg-dark-surface-container border border-light-outline dark:border-dark-outline rounded-xl p-5 text-center">
                <p className="text-sm font-semibold">Aucun bac ne correspond aux filtres.</p>
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('ALL');
                    setDistrictFilter('ALL');
                    setLowBatteryOnly(false);
                  }}
                  className="mt-3 px-4 py-2 rounded-lg bg-light-primary text-light-on-primary text-xs font-semibold"
                >
                  Réinitialiser les filtres
                </button>
              </div>
            </div>
          )}

          {/* Legend */}
          <div className="absolute bottom-3 left-3 right-3 sm:right-auto bg-light-surface-container/95 dark:bg-dark-surface-container/95 backdrop-blur-sm border border-light-outline-variant dark:border-dark-outline-variant rounded-xl px-3 py-2 shadow-sm flex flex-wrap items-center gap-3 text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-eco-green" aria-hidden="true" />
              &lt; 50 %
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-warning-yellow" aria-hidden="true" />
              50-79 %
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-critical-red" aria-hidden="true" />
              ≥ 80 %
            </span>
            <span className="inline-flex items-center gap-1 text-critical-red">
              <Flame className="w-3.5 h-3.5" aria-hidden="true" />
              Incendie
            </span>
          </div>
        </div>

        {/* Side Panel: Selected Bin Details */}
        {selectedBin && (
          <aside
            aria-label="Détails du bac sélectionné"
            className="lg:col-span-4 bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-5 flex flex-col justify-between gap-5 shadow-sm"
          >
            <div className="flex flex-col gap-5">
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <h2 className="font-mono text-xl font-bold text-light-on-surface dark:text-dark-on-surface">
                    {selectedBin.id}
                  </h2>
                  {getStatusBadge(selectedBin.status)}
                </div>
                <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {selectedBin.address}
                </p>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                  {selectedBin.wasteType} · {selectedBin.capacityL.toLocaleString('fr-FR')} L
                </p>
              </div>

              {/* Fill Gauge */}
              <div className="p-3.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Taux de remplissage
                  </span>
                  <span
                    className={`font-headline text-xl font-bold tabular-nums ${
                      selectedBin.fill >= 80
                        ? 'text-critical-red dark:text-red-400'
                        : selectedBin.fill >= 50
                        ? 'text-amber-700 dark:text-warning-yellow'
                        : 'text-light-primary dark:text-dark-primary'
                    }`}
                  >
                    {selectedBin.fill} %
                  </span>
                </div>
                <div className="w-full h-3 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      selectedBin.fill >= 80
                        ? 'bg-critical-red'
                        : selectedBin.fill >= 50
                        ? 'bg-warning-yellow'
                        : 'bg-eco-green'
                    }`}
                    style={{ width: `${selectedBin.fill}%` }}
                  />
                </div>
              </div>

              {/* Telemetry Metrics Grid */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low">
                  <div className="flex items-center gap-1.5 text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                    <Thermometer
                      className={`w-4 h-4 ${
                        selectedBin.temp >= 50 ? 'text-critical-red' : 'text-warning-yellow'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="text-xs font-semibold">Température</span>
                  </div>
                  <p className="font-semibold text-base text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    {selectedBin.temp.toFixed(1).replace('.', ',')} °C
                  </p>
                  <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    {selectedBin.tempDelta}
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low">
                  <div className="flex items-center gap-1.5 text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                    <BatteryCharging
                      className={`w-4 h-4 ${
                        selectedBin.battery < 3.6 ? 'text-warning-yellow' : 'text-eco-green'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="text-xs font-semibold">Batterie ESP32</span>
                  </div>
                  <p className="font-semibold text-base text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    {selectedBin.battery.toFixed(2).replace('.', ',')} V
                  </p>
                  <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    Reçu à {selectedBin.lastSeen}
                  </p>
                </div>
              </div>

              {/* 24h Mini Chart */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                    Historique remplissage (24 h)
                  </span>
                  <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Capteur ultrason
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
                  <svg
                    viewBox="0 0 280 90"
                    className="w-full h-24"
                    role="img"
                    aria-label="Évolution du remplissage sur 24 heures"
                  >
                    <line
                      x1="0"
                      y1="26"
                      x2="280"
                      y2="26"
                      stroke="#DC2626"
                      strokeWidth="1"
                      strokeDasharray="4 4"
                      strokeOpacity="0.5"
                    />
                    <path d={chartPath.area} fill="#0EA5E9" fillOpacity="0.16" />
                    <path
                      d={chartPath.line}
                      fill="none"
                      stroke="#0EA5E9"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle
                      cx="280"
                      cy={chartPath.lastY}
                      r="4"
                      fill={selectedBin.fill >= 80 ? '#DC2626' : '#16A34A'}
                    />
                  </svg>
                  <div className="flex justify-between text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    <span>14:00 (J-1)</span>
                    <span>02:00</span>
                    <span>{selectedBin.lastSeen}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Primary Action */}
            <div className="flex flex-col gap-2 pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant">
              <button
                type="button"
                onClick={handleAddToRoute}
                disabled={isInRoute}
                className={`w-full inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-2.5 rounded-xl text-sm font-semibold transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-smart-accent ${
                  isInRoute
                    ? 'bg-eco-green-container text-on-eco-green-container'
                    : 'bg-light-primary text-light-on-primary hover:opacity-95'
                }`}
              >
                {isInRoute ? (
                  <>
                    <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                    <span>Déjà dans la tournée {activeRouteId}</span>
                  </>
                ) : (
                  <>
                    <PlusCircle className="w-5 h-5" aria-hidden="true" />
                    <span>Ajouter à la tournée</span>
                  </>
                )}
              </button>
              {addedFeedback && (
                <p className="text-xs font-semibold text-light-primary dark:text-dark-primary text-center">
                  {addedFeedback}
                </p>
              )}
            </div>
          </aside>
        )}
      </main>
    </div>
  );
};
