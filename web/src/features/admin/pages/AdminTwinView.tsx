import { lazy, Suspense, useMemo, useState } from 'react';
import { MapPin, X } from 'lucide-react';
import { collectionZones, truckPositions } from '@/lib/geo';
import { byUrgency, matches } from '@/lib/format';
import type { AdminRoute, Bin, BinStatus, CollectionRoute, Prediction } from '@/types';
import { CityMap } from '@/components/map/CityMap';
import { MAPBOX_TOKEN } from '@/components/map/token';
import { Button, Card, EmptyState, IconButton, PageHeader, Segmented, Select } from '@/components/ui';
import { BIN_STATUS } from '@/components/ui/status';
import { BinDetails } from '../components/bins/BinDetails';
import { EntityList } from '../components/twin/EntityList';
import { TruckDetails } from '../components/twin/TruckDetails';

const Map3D = lazy(() => import('@/components/map/Map3D'));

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
