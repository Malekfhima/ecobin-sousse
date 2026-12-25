import { useEffect, useState } from 'react';
import { CircleCheck, Flame, Fuel, Route } from 'lucide-react';
import { api, errorMessage } from '@/lib/api';
import { formatDuration, formatNumber } from '@/lib/format';
import { toKpis } from '@/lib/mappers';
import type { Bin, BinStatus, Kpis } from '@/types';
import { Card, FormError, PageHeader, Segmented, StatCard } from '@/components/ui';
import { PercentLineChart } from '@/components/ui/charts';
import { BIN_STATUS } from '@/components/ui/status';

const ROWS: Array<{ status: BinStatus; range: string; bar: string }> = [
  { status: 'OK', range: '< 50 %', bar: 'bg-eco-green' },
  { status: 'WARNING', range: '50–79 %', bar: 'bg-warning-yellow' },
  { status: 'CRITICAL', range: '≥ 80 %', bar: 'bg-critical-red' },
  { status: 'FIRE', range: 'alerte ouverte', bar: 'bg-critical-red' },
];

export function AdminKpisView({ bins }: { bins: Bin[] }) {
  const [days, setDays] = useState<'7' | '30' | '365'>('30');
  const [kpis, setKpis] = useState<Kpis | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stale = false;
    api.get(`/kpis/summary?days=${days}`).then(
      (res) => {
        if (stale) return;
        setKpis(toKpis(res.data));
        setError(null);
      },
      (e) => !stale && setError(errorMessage(e))
    );
    return () => {
      stale = true;
    };
  }, [days]);

  const reaction = kpis?.fireReactionSeconds ?? null;
  const show = (value: number, digits: number, unit = '') => (kpis ? formatNumber(value, digits, unit) : '…');

  return (
    <>
      <PageHeader title="Indicateurs" subtitle="Résultats des tournées terminées, comparés à une tournée fixe de tout le parc.">
        <Segmented
          label="Période"
          value={days}
          onChange={setDays}
          options={[{ value: '7', label: '7 jours' }, { value: '30', label: '30 jours' }, { value: '365', label: '1 an' }]}
        />
      </PageHeader>
      <FormError>{error}</FormError>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <StatCard label="Tournées terminées" value={show(kpis?.routesFinished ?? 0, 0)} hint={`${show(kpis?.binsAvoided ?? 0, 0)} passages inutiles évités`} icon={CircleCheck} tone="success" />
        <StatCard label="Distance économisée" value={show(kpis?.kmSaved ?? 0, 1, 'km')} hint="Estimation" icon={Route} tone="info" />
        <StatCard label="Carburant économisé" value={show(kpis?.fuelSavedL ?? 0, 1, 'L')} hint="Estimation" icon={Fuel} tone="info" />
        <StatCard
          label="Réaction aux incendies"
          value={!kpis ? '…' : reaction === null ? '—' : reaction < 60 ? `${Math.round(reaction)} s` : formatDuration(reaction / 60)}
          hint={kpis && reaction === null ? 'Aucun incendie pris en charge' : 'Moyenne. Objectif : moins de 5 min'}
          icon={Flame}
          tone="critical"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="p-5 lg:col-span-2">
          <h2 className="font-headline font-semibold mb-3">Remplissage moyen par jour (7 derniers jours)</h2>
          <PercentLineChart
            title="Remplissage moyen des bacs par jour"
            points={(kpis?.fillHistory7d ?? []).map((p) => ({
              label: new Date(p.day).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }),
              value: p.avgFill,
            }))}
          />
        </Card>
        <Card className="p-5 flex flex-col gap-4">
          <h2 className="font-headline font-semibold">État actuel des bacs</h2>
          {ROWS.map(({ status, range, bar }) => {
            const count = bins.filter((b) => b.status === status).length;
            const { icon: Icon, label } = BIN_STATUS[status];
            return (
              <div key={status}>
                <div className="flex justify-between text-xs font-semibold mb-1.5">
                  <span className="inline-flex items-center gap-1.5">
                    <Icon className="w-3.5 h-3.5" aria-hidden />{label} <span className="font-normal text-on-surface-variant">({range})</span>
                  </span>
                  <span className="tabular-nums">{count}</span>
                </div>
                <div className="h-2.5 rounded-full bg-surface-container-high overflow-hidden">
                  <div className={`h-full rounded-full ${bar}`} style={{ width: `${bins.length ? (count / bins.length) * 100 : 0}%` }} />
                </div>
              </div>
            );
          })}
        </Card>
      </div>
    </>
  );
}
