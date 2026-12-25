import { lazy, Suspense, useMemo, useState } from 'react';
import { MapPin, Truck, X } from 'lucide-react';
import { collectionZones, truckPositions, type TruckPosition } from '../../lib/geo';
import { byUrgency, matches } from '../../lib/format';
import type { AdminRoute, Bin, BinStatus, CollectionRoute, Prediction } from '../../types';
import { CityMap } from '../map/CityMap';
import { MAPBOX_TOKEN } from '../map/token';
import { Button, Card, EmptyState, IconButton, PageHeader, Segmented, Select } from '../ui';
import { BIN_STATUS } from '../ui/status';
import { BinDetails } from './BinDetails';

const Map3D = lazy(() => import('../map/Map3D'));

interface AdminTwinViewProps {
  bins: Bin[];
  routes: CollectionRoute[];
  predictions: Prediction[];
  search: string;
  dark: boolean;
  extraBinIds: string[];
  onAddToRoute: (binId: string) => void;
  onNavigate: (route: AdminRoute) => void;
}

const LAYERS = { bins: 'Bacs', forecast: 'Prévision 24 h', trucks: 'Camions', routes: 'Tournées', zones: 'Zones', buildings: 'Bâtiments' };
type Layer = keyof typeof LAYERS;
const NONE: never[] = [];

export function AdminTwinView({ bins, routes, predictions, search, dark, extraBinIds, onAddToRoute, onNavigate }: AdminTwinViewProps) {
  const [mode, setMode] = useState<'3d' | '2d'>(MAPBOX_TOKEN ? '3d' : '2d');
  const [layers, setLayers] = useState<Record<Layer, boolean>>({ bins: true, forecast: true, trucks: true, routes: true, zones: true, buildings: true });
  const [status, setStatus] = useState<'ALL' | BinStatus>('ALL');
  const [selection, setSelection] = useState<{ kind: 'bin' | 'truck'; id: string } | null>(null);

  const active = useMemo(() => routes.filter((r) => r.status === 'IN_PROGRESS'), [routes]);
  const zones = useMemo(() => collectionZones(bins), [bins]);
  const trucks = useMemo(() => truckPositions(active, bins), [active, bins]);
  const visible = useMemo(
    () => bins.filter((b) => (status === 'ALL' || b.status === status) && matches(search, b.id, b.address, b.district)).sort(byUrgency),
    [bins, status, search]
  );

  const bin = selection?.kind === 'bin' ? bins.find((b) => b.id === selection.id) : undefined;
  const truck = selection?.kind === 'truck' ? trucks.find((t) => t.code === selection.id) : undefined;
  const selectBin = (id: string) => setSelection({ kind: 'bin', id });
  const shared = {
    bins: layers.bins ? visible : NONE,
    zones: layers.zones ? zones : NONE,
    routes: layers.routes ? active : NONE,
    trucks: layers.trucks ? trucks : NONE,
    selectedId: bin?.id ?? null,
    onSelect: selectBin,
    onSelectTruck: (code: string) => setSelection({ kind: 'truck', id: code }),
  };
  // Une couche sans effet dans la vue 2D n'est pas proposee.
  const available = (Object.keys(LAYERS) as Layer[]).filter((l) => mode === '3d' || (l !== 'buildings' && l !== 'forecast'));

  if (bins.length === 0) {
    return (
      <Card>
        <EmptyState icon={MapPin} title="Aucun bac enregistré" text="Ajoutez vos premiers conteneurs pour les voir en 3D.">
          <Button onClick={() => onNavigate('bins')}>Ajouter un bac</Button>
        </EmptyState>
      </Card>
    );
  }

  return (
    <>
      <PageHeader title="Jumeau numérique 3D" subtitle="Bacs, camions, tournées et zones de Sousse, mis à jour en temps réel.">
        {MAPBOX_TOKEN && (
          <Segmented label="Vue de la carte" value={mode} onChange={setMode} options={[{ value: '3d', label: 'Vue 3D' }, { value: '2d', label: 'Vue 2D' }]} />
        )}
      </PageHeader>

      {!MAPBOX_TOKEN && (
        <p className="p-3 rounded-xl bg-smart-accent-container text-on-smart-accent-container text-sm">
          Ajoutez <code className="font-mono">VITE_MAPBOX_TOKEN</code> dans <code className="font-mono">web/.env</code> pour la ville en 3D. Chaque bac reste visible en 3D dans sa fiche.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Select aria-label="État des bacs" className="w-auto!" value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
          <option value="ALL">Tous les états</option>
          {(Object.keys(BIN_STATUS) as BinStatus[]).map((s) => <option key={s} value={s}>{BIN_STATUS[s].label}</option>)}
        </Select>
        <fieldset className="flex flex-wrap gap-2">
          <legend className="sr-only">Couches affichées</legend>
          {available.map((layer) => (
            <label key={layer} className="inline-flex items-center gap-2 min-h-10 px-3 rounded-xl bg-surface-container-low border border-outline text-sm cursor-pointer">
              <input
                type="checkbox"
                className="accent-primary"
                checked={layers[layer]}
                onChange={(e) => setLayers((prev) => ({ ...prev, [layer]: e.target.checked }))}
              />
              {LAYERS[layer]}
            </label>
          ))}
        </fieldset>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        <Card className="relative overflow-hidden h-[60vh] min-h-[420px] lg:h-[calc(100vh-230px)] lg:sticky lg:top-20 lg:col-span-2">
          {mode === '3d' ? (
            <Suspense fallback={<p className="p-6 text-sm text-on-surface-variant">Chargement de la vue 3D…</p>}>
              <Map3D {...shared} predictions={layers.forecast ? predictions : NONE} buildings={layers.buildings} dark={dark} />
            </Suspense>
          ) : (
            <CityMap label="Carte 2D du jumeau numérique" {...shared} />
          )}
          {mode === '3d' && layers.bins && (
            <p className="absolute left-3 bottom-8 px-3 py-2 rounded-xl bg-navy/90 text-on-navy text-xs pointer-events-none">
              Hauteur colorée : remplissage{layers.forecast && ' · Disque bleu : prévision à 24 h'}
            </p>
          )}
        </Card>

        <Card className="p-5 relative">
          {(bin || truck) && (
            <div className="flex justify-end -mt-2 -mr-2 mb-1">
              <IconButton icon={X} label="Fermer la fiche" onClick={() => setSelection(null)} />
            </div>
          )}
          {bin ? (
            <BinDetails
              key={bin.id}
              model3d
              bin={bin}
              prediction={predictions.find((p) => p.binId === bin.id)}
              inRoute={extraBinIds.includes(bin.id) || bin.status === 'FIRE' || bin.status === 'CRITICAL'}
              onAddToRoute={() => onAddToRoute(bin.id)}
              onNavigate={onNavigate}
            />
          ) : truck ? (
            <TruckDetails truck={truck} />
          ) : (
            <EntityList bins={visible} trucks={trucks} onSelectBin={selectBin} onSelectTruck={shared.onSelectTruck} />
          )}
        </Card>
      </div>
    </>
  );
}

/** Acces a chaque element sans la carte (clavier, lecteur d'ecran). */
function EntityList({ bins, trucks, onSelectBin, onSelectTruck }: {
  bins: Bin[];
  trucks: TruckPosition[];
  onSelectBin: (id: string) => void;
  onSelectTruck: (code: string) => void;
}) {
  const row = 'w-full flex items-center gap-3 p-3 rounded-xl text-left hover:bg-surface-container-low';
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="font-headline font-semibold">Camions en tournée ({trucks.length})</h2>
        {trucks.length === 0 && <p className="text-sm text-on-surface-variant mt-1">Aucune tournée en cours.</p>}
        <ul>
          {trucks.map((t) => (
            <li key={t.routeId}>
              <button type="button" className={row} onClick={() => onSelectTruck(t.code)}>
                <Truck className="w-5 h-5 text-secondary" aria-hidden />
                <span className="flex-1"><span className="block font-mono text-sm font-semibold">{t.code}</span><span className="block text-xs text-on-surface-variant">{t.driverName}</span></span>
                <span className="text-sm tabular-nums">{t.collected} / {t.total}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h2 className="font-headline font-semibold">Bacs ({bins.length})</h2>
        <ul className="max-h-[50vh] overflow-y-auto">
          {bins.map((b) => {
            const Icon = BIN_STATUS[b.status].icon;
            return (
              <li key={b.id}>
                <button type="button" className={row} onClick={() => onSelectBin(b.id)}>
                  <Icon className={`w-5 h-5 shrink-0 ${b.status === 'OK' ? 'text-eco-green' : b.status === 'WARNING' ? 'text-warning-yellow' : 'text-critical-red'}`} aria-label={BIN_STATUS[b.status].label} />
                  <span className="flex-1 min-w-0"><span className="block font-mono text-sm font-semibold">{b.id}</span><span className="block text-xs text-on-surface-variant truncate">{b.address}</span></span>
                  <span className="text-sm font-semibold tabular-nums">{b.fill} %</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

function TruckDetails({ truck }: { truck: TruckPosition }) {
  const rows = [
    ['Chauffeur', truck.driverName],
    ['Tournée', truck.routeId],
    ['Bacs collectés', `${truck.collected} / ${truck.total}`],
    ['Dernier arrêt confirmé', truck.lastBinId ?? 'Dépôt'],
  ];
  return (
    <div className="flex flex-col gap-4">
      <h2 className="flex items-center gap-2 font-mono text-lg font-bold"><Truck className="w-5 h-5" aria-hidden />{truck.code}</h2>
      <dl className="flex flex-col gap-3 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3"><dt className="text-on-surface-variant">{label}</dt><dd className="font-semibold text-right">{value}</dd></div>
        ))}
      </dl>
      <p className="p-3 rounded-xl bg-surface-container-low text-xs text-on-surface-variant">
        Position du dernier bac collecté : le suivi GPS en direct n’est pas encore installé.
      </p>
    </div>
  );
}
