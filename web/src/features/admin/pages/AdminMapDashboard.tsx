import { lazy, Suspense, useMemo, useState } from 'react';
import { AlertOctagon, AlertTriangle, Box, CheckCircle2, Flame, Layers, MapPin } from 'lucide-react';
import { DISTRICTS, LOW_BATTERY_V, matches } from '@/lib/format';
import type { AdminRoute, Bin, BinStatus, Prediction } from '@/types';
import { CityMap } from '@/components/map/CityMap';
import { MAPBOX_TOKEN } from '@/components/map/token';
import { Button, Card, EmptyState, Select, StatCard } from '@/components/ui';
import { BinDetails } from '../components/bins/BinDetails';

const Map3D = lazy(() => import('@/components/map/Map3D'));

interface AdminMapDashboardProps {
  bins: Bin[];
  search: string;
  predictions: Prediction[];
  dark: boolean;
  extraBinIds: string[];
  onAddToRoute: (binId: string) => void;
  onNavigate: (route: AdminRoute) => void;
}

export function AdminMapDashboard({ bins, search, predictions, dark, extraBinIds, onAddToRoute, onNavigate }: AdminMapDashboardProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [status, setStatus] = useState<'ALL' | BinStatus>('ALL');
  const [district, setDistrict] = useState('ALL');
  const [lowBattery, setLowBattery] = useState(false);
  const [view3d, setView3d] = useState(false);

  const count = (s: BinStatus) => bins.filter((b) => b.status === s).length;
  const fires = bins.filter((b) => b.status === 'FIRE');
  const visible = useMemo(
    () =>
      bins.filter(
        (b) =>
          (status === 'ALL' || b.status === status) &&
          (district === 'ALL' || b.district === district) &&
          (!lowBattery || (b.battery !== null && b.battery < LOW_BATTERY_V)) &&
          matches(search, b.id, b.address, b.district)
      ),
    [bins, status, district, lowBattery, search]
  );
  const selected = bins.find((b) => b.id === selectedId) ?? null;
  const toggleStatus = (s: BinStatus) => setStatus((prev) => (prev === s ? 'ALL' : s));

  if (bins.length === 0) {
    return (
      <Card>
        <EmptyState icon={MapPin} title="Aucun bac enregistré" text="Ajoutez vos premiers conteneurs pour les suivre sur la carte.">
          <Button onClick={() => onNavigate('bins')}>Ajouter un bac</Button>
        </EmptyState>
      </Card>
    );
  }

  return (
    <>
      <h1 className="sr-only">Carte des bacs</h1>
      {fires.length > 0 && (
        <div role="alert" className="flex flex-wrap items-center gap-3 px-4 py-3 rounded-2xl bg-critical-red text-on-critical-red">
          <Flame className="w-5 h-5 shrink-0" aria-hidden />
          <p className="flex-1 min-w-52 text-sm font-semibold">
            {fires.length > 1 ? `${fires.length} incendies en cours : ` : 'Incendie : '}
            {fires.map((b) => `${b.id} (${b.address})`).join(', ')}
          </p>
          <Button size="sm" variant="secondary" onClick={() => setSelectedId(fires[0].id)}>Localiser</Button>
          <Button size="sm" variant="secondary" onClick={() => onNavigate('alerts')}>Voir les alertes</Button>
        </div>
      )}

      <section aria-label="Filtrer par état" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <StatCard label="Tous les bacs" value={bins.length} icon={Layers} tone="info" active={status === 'ALL'} onClick={() => setStatus('ALL')} />
        <StatCard label="Disponibles (< 50 %)" value={count('OK')} icon={CheckCircle2} tone="success" active={status === 'OK'} onClick={() => toggleStatus('OK')} />
        <StatCard label="À surveiller (50–79 %)" value={count('WARNING')} icon={AlertTriangle} tone="warning" active={status === 'WARNING'} onClick={() => toggleStatus('WARNING')} />
        <StatCard label="Pleins (≥ 80 %)" value={count('CRITICAL')} icon={AlertOctagon} tone="critical" active={status === 'CRITICAL'} onClick={() => toggleStatus('CRITICAL')} />
        <StatCard label="Incendies" value={count('FIRE')} icon={Flame} tone={count('FIRE') ? 'fire' : 'neutral'} active={status === 'FIRE'} onClick={() => toggleStatus('FIRE')} />
      </section>

      <div className="flex flex-wrap items-center gap-2">
        <Select aria-label="Quartier" className="w-auto!" value={district} onChange={(e) => setDistrict(e.target.value)}>
          <option value="ALL">Tous les quartiers</option>
          {DISTRICTS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
        </Select>
        <label className="inline-flex items-center gap-2 min-h-10 px-3 rounded-xl bg-surface-container-low border border-outline text-sm cursor-pointer">
          <input type="checkbox" checked={lowBattery} onChange={(e) => setLowBattery(e.target.checked)} className="accent-primary" />
          Batterie faible
        </label>
        {MAPBOX_TOKEN && (
          <Button variant="secondary" size="sm" icon={Box} aria-pressed={view3d} onClick={() => setView3d((v) => !v)} className="ml-auto min-h-10!">
            {view3d ? 'Vue 2D' : 'Vue 3D'}
          </Button>
        )}
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="relative overflow-hidden min-h-[420px] lg:min-h-[520px] lg:col-span-2">
          <div className="absolute inset-0">
            {view3d ? (
              <Suspense fallback={<p className="p-6 text-sm text-on-surface-variant">Chargement de la vue 3D…</p>}>
                <Map3D bins={visible} predictions={predictions} selectedId={selectedId} dark={dark} onSelect={setSelectedId} />
              </Suspense>
            ) : (
              <CityMap label="Carte des bacs à Sousse" bins={visible} selectedId={selectedId} onSelect={setSelectedId} />
            )}
          </div>
          {visible.length === 0 && (
            <p className="absolute top-3 left-1/2 -translate-x-1/2 px-4 py-2 rounded-xl bg-navy text-on-navy text-sm font-semibold whitespace-nowrap">
              Aucun bac pour ces filtres
            </p>
          )}
        </Card>
        <Card className="p-5">
          {selected ? (
            <BinDetails
              key={selected.id}
              bin={selected}
              prediction={predictions.find((p) => p.binId === selected.id)}
              inRoute={extraBinIds.includes(selected.id) || selected.status === 'FIRE' || selected.status === 'CRITICAL'}
              onAddToRoute={() => onAddToRoute(selected.id)}
              onNavigate={onNavigate}
            />
          ) : (
            <EmptyState icon={MapPin} title="Sélectionnez un bac" text="Cliquez sur un marqueur pour voir ses mesures et son historique." />
          )}
        </Card>
      </div>
    </>
  );
}
