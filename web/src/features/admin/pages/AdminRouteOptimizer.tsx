import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock, Flag, Fuel, Route, Send, Sparkles, Trash2 } from 'lucide-react';
import type { Actions } from '@/lib/actions';
import { byUrgency, formatDateTime, formatDuration, formatNumber, matches } from '@/lib/format';
import type { AdminRoute, Bin, CollectionRoute, Driver, RoutePlan, Truck } from '@/types';
import { CityMap } from '@/components/map/CityMap';
import { Badge, Button, Card, EmptyState, Field, PageHeader, Select, StatCard, Table, useRun } from '@/components/ui';
import { ROUTE_STATUS, StatusBadge } from '@/components/ui/status';

interface AdminRouteOptimizerProps {
  bins: Bin[];
  drivers: Driver[];
  trucks: Truck[];
  routes: CollectionRoute[];
  search: string;
  extraBinIds: string[];
  onSent: () => void;
  onNavigate: (route: AdminRoute) => void;
  actions: Actions;
}

const isUrgent = (b: Bin) => b.status === 'FIRE' || b.status === 'CRITICAL';

export function AdminRouteOptimizer({ bins, drivers, trucks, routes, search, extraBinIds, onSent, onNavigate, actions }: AdminRouteOptimizerProps) {
  const run = useRun();
  const [driverId, setDriverId] = useState('');
  const [truckCode, setTruckCode] = useState('');
  /** Bacs retires a la main de la selection automatique. */
  const [excluded, setExcluded] = useState<string[]>([]);
  const [plan, setPlan] = useState<RoutePlan | null>(null);
  const [busy, setBusy] = useState(false);

  const onRoute = useMemo(
    () => new Set(routes.filter((r) => r.status === 'IN_PROGRESS').flatMap((r) => r.stops.filter((s) => !s.collected).map((s) => s.binId))),
    [routes]
  );
  const candidates = useMemo(
    () => bins.filter((b) => (isUrgent(b) || extraBinIds.includes(b.id)) && !onRoute.has(b.id)).sort(byUrgency),
    [bins, extraBinIds, onRoute]
  );
  const included = useMemo(() => candidates.filter((b) => !excluded.includes(b.id)), [candidates, excluded]);
  const includedKey = included.map((b) => b.id).sort().join();
  useEffect(() => setPlan(null), [includedKey]); // l'itineraire calcule ne correspond plus

  const freeDrivers = drivers.filter((d) => d.status === 'Disponible');
  const freeTrucks = trucks.filter((t) => t.status === 'Disponible');
  const chosenDriver = freeDrivers.find((d) => d.id === driverId);
  const chosenTruck = freeTrucks.find((t) => t.code === truckCode);
  const order = useMemo(() => (plan ? new Map(plan.stops.map((s, i) => [s.binId, i + 1])) : undefined), [plan]);
  const listed = [...candidates]
    .sort((a, b) => (order?.get(a.id) ?? 999) - (order?.get(b.id) ?? 999))
    .filter((b) => matches(search, b.id, b.address, b.district));

  const calculate = async () => {
    setBusy(true);
    await run(actions.previewRoute(included.map((b) => b.id)).then(setPlan));
    setBusy(false);
  };
  const send = async () => {
    if (!chosenDriver || !chosenTruck) return;
    setBusy(true);
    const ok = await run(
      actions.sendRoute(included.map((b) => b.id), chosenDriver.id, chosenTruck.code),
      `Tournée envoyée à ${chosenDriver.name}.`
    );
    setBusy(false);
    if (ok) {
      setPlan(null);
      setExcluded([]);
      onSent();
    }
  };

  return (
    <>
      <PageHeader title="Tournées de collecte" subtitle="Les incendies passent en premier, puis le trajet le plus court entre les bacs pleins." />

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <Card className="lg:col-span-2 p-5 flex flex-col gap-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Chauffeur">
              <Select
                value={chosenDriver ? driverId : ''}
                onChange={(e) => {
                  setDriverId(e.target.value);
                  const usual = drivers.find((d) => d.id === e.target.value)?.truckCode;
                  if (usual && freeTrucks.some((t) => t.code === usual)) setTruckCode(usual);
                }}
              >
                <option value="" disabled>{freeDrivers.length ? 'Choisir' : 'Aucun disponible'}</option>
                {freeDrivers.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </Select>
            </Field>
            <Field label="Camion">
              <Select value={chosenTruck ? truckCode : ''} onChange={(e) => setTruckCode(e.target.value)}>
                <option value="" disabled>{freeTrucks.length ? 'Choisir' : 'Aucun disponible'}</option>
                {freeTrucks.map((t) => <option key={t.id} value={t.code}>{t.code} ({t.capacityM3} m³)</option>)}
              </Select>
            </Field>
          </div>
          {(drivers.length === 0 || trucks.length === 0) && (
            <Button variant="ghost" size="sm" onClick={() => onNavigate('fleet')}>Ajouter un chauffeur ou un camion</Button>
          )}

          <div className="flex-1 flex flex-col gap-2 min-h-0">
            <h2 className="text-xs font-semibold">Bacs à collecter ({included.length} / {candidates.length})</h2>
            {candidates.length === 0 ? (
              <EmptyState icon={CheckCircle2} title="Rien à collecter" text="Aucun bac n’est plein. Vous pouvez en ajouter depuis la carte." />
            ) : (
              <ul className="flex flex-col gap-2 max-h-[380px] overflow-y-auto pr-1">
                {listed.map((bin) => (
                  <li key={bin.id}>
                    <label className="flex items-center gap-3 p-3 rounded-xl border border-outline-variant bg-surface-container-low cursor-pointer has-checked:border-primary">
                      <input
                        type="checkbox"
                        className="accent-primary w-4 h-4 shrink-0"
                        checked={!excluded.includes(bin.id)}
                        onChange={() => setExcluded((prev) => (prev.includes(bin.id) ? prev.filter((x) => x !== bin.id) : [...prev, bin.id]))}
                      />
                      {order?.has(bin.id) && (
                        <span className="w-6 h-6 rounded-full bg-navy text-on-navy text-xs font-semibold flex items-center justify-center shrink-0">{order.get(bin.id)}</span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block font-mono text-xs font-semibold">{bin.id}</span>
                        <span className="block text-sm truncate">{bin.address}</span>
                      </span>
                      <Badge tone={bin.status === 'FIRE' ? 'fire' : bin.status === 'CRITICAL' ? 'critical' : 'neutral'}>
                        {bin.status === 'FIRE' ? 'Incendie' : `${bin.fill} %`}
                      </Badge>
                    </label>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex flex-col gap-2">
            {plan ? (
              <Button icon={Send} loading={busy} disabled={!chosenDriver || !chosenTruck} onClick={send}>
                {chosenDriver && chosenTruck ? `Envoyer à ${chosenDriver.name}` : 'Choisissez un chauffeur et un camion'}
              </Button>
            ) : (
              <Button icon={Sparkles} loading={busy} disabled={included.length === 0} onClick={calculate}>Calculer l’itinéraire</Button>
            )}
          </div>
        </Card>

        <div className="lg:col-span-3 flex flex-col gap-4">
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
            <StatCard label="Distance" value={plan ? formatNumber(plan.distanceKm, 1, 'km') : '—'} icon={Route} tone="info" />
            <StatCard label="Conduite" value={plan ? formatDuration(plan.durationMin) : '—'} icon={Clock} tone="info" />
            <StatCard label="Bacs évités" value={plan ? plan.binsAvoided : '—'} icon={Trash2} tone="success" />
            <StatCard label="Carburant économisé" value={plan ? formatNumber(plan.fuelSavedL, 1, 'L') : '—'} icon={Fuel} tone="success" />
          </div>
          <Card className="relative flex-1 overflow-hidden min-h-[420px]">
            <div className="absolute inset-0">
              <CityMap label="Itinéraire de la tournée" bins={included} path={plan?.path} order={order} />
            </div>
          </Card>
        </div>
      </div>

      <Card className="overflow-hidden">
        <h2 className="font-headline font-semibold p-5">Historique des tournées</h2>
        {routes.length === 0 ? (
          <EmptyState icon={Route} title="Aucune tournée" text="Les tournées envoyées aux chauffeurs apparaîtront ici." />
        ) : (
          <Table columns={[{ label: 'Tournée' }, { label: 'Créée le' }, { label: 'Chauffeur' }, { label: 'Camion' }, { label: 'Avancement' }, { label: 'Distance', right: true }, { label: 'État' }, { label: 'Actions', right: true }]}>
            {routes.slice(0, 20).map((r) => (
              <tr key={r.id}>
                <td className="font-mono text-xs font-semibold">{r.id}</td>
                <td className="tabular-nums">{formatDateTime(r.date)}</td>
                <td>{r.driverName}</td>
                <td className="font-mono text-xs">{r.truckCode}</td>
                <td className="tabular-nums">{r.stops.filter((s) => s.collected).length} / {r.stops.length} bacs</td>
                <td className="text-right tabular-nums">{formatNumber(r.distanceKm, 1, 'km')}</td>
                <td><StatusBadge meta={ROUTE_STATUS[r.status]} /></td>
                <td className="text-right">
                  {r.status === 'IN_PROGRESS' && (
                    <Button size="sm" variant="secondary" icon={Flag} onClick={() => run(actions.finishRoute(r.id), `Tournée ${r.id} clôturée.`)}>Clôturer</Button>
                  )}
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </>
  );
}
