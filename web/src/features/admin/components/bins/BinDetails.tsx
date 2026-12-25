import { lazy, Suspense, useEffect, useState } from 'react';
import { Battery, BrainCircuit, CheckCircle2, Plus, Thermometer } from 'lucide-react';
import { api } from '@/lib/api';
import { formatDateTime, formatDelta, formatHours, formatNumber, LOW_BATTERY_V } from '@/lib/format';
import type { AdminRoute, Bin, Prediction } from '@/types';
import { Badge, Button, FillBar } from '@/components/ui';
import { PercentLineChart, type Point } from '@/components/ui/charts';
import { BIN_STATUS, NO_PREDICTION, StatusBadge } from '@/components/ui/status';

const Bin3D = lazy(() => import('@/components/map/Bin3D'));

interface BinDetailsProps {
  bin: Bin;
  prediction?: Prediction;
  inRoute: boolean;
  /** Affiche le bac en 3D. */
  model3d?: boolean;
  onAddToRoute: () => void;
  onNavigate: (route: AdminRoute) => void;
}

const TILE = 'p-3 rounded-xl bg-surface-container-low';
const TILE_LABEL = 'flex items-center gap-1.5 text-xs font-semibold text-on-surface-variant';

/** Fiche d'un bac : mesures, prediction et historique. */
export function BinDetails({ bin, prediction, inRoute, model3d, onAddToRoute, onNavigate }: BinDetailsProps) {
  const [history, setHistory] = useState<Point[] | null>(null);
  useEffect(() => {
    let stale = false;
    api.get(`/bins/${bin.id}/history?hours=24`).then(
      ({ data }) => !stale && setHistory(data.map((m: any) => ({ label: formatDateTime(m.timestamp), value: m.fill_pct }))),
      () => !stale && setHistory([])
    );
    return () => {
      stale = true;
    };
  }, [bin.id, bin.lastSeen]);

  return (
    <div className="h-full flex flex-col gap-5">
      <div>
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-mono text-lg font-bold">{bin.id}</h2>
          <StatusBadge meta={BIN_STATUS[bin.status]} />
        </div>
        <p className="text-sm mt-1">{bin.address}</p>
        <p className="text-xs text-on-surface-variant">{bin.wasteType} · {bin.capacityL.toLocaleString('fr-FR')} L</p>
      </div>
      {model3d && (
        <Suspense fallback={<div className="h-64 rounded-xl bg-surface-container-low" />}>
          <Bin3D fill={bin.fill} predicted={prediction?.fill24h ?? null} status={bin.status} />
        </Suspense>
      )}
      <div>
        <p className="flex items-baseline justify-between mb-2">
          <span className="text-xs font-semibold text-on-surface-variant">Remplissage</span>
          <span className="font-headline text-2xl font-bold tabular-nums">{bin.fill} %</span>
        </p>
        <FillBar value={bin.fill} />
      </div>
      <PredictionBlock prediction={prediction} />
      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div className={TILE}>
          <dt className={TILE_LABEL}><Thermometer className="w-4 h-4" aria-hidden />Température</dt>
          <dd className="font-semibold tabular-nums mt-1">{formatNumber(bin.temp, 1, '°C')}</dd>
          <dd className="text-xs text-on-surface-variant tabular-nums">{formatDelta(bin.tempDelta)}</dd>
        </div>
        <div className={TILE}>
          <dt className={TILE_LABEL}><Battery className="w-4 h-4" aria-hidden />Batterie</dt>
          <dd className="font-semibold tabular-nums mt-1">{formatNumber(bin.battery, 2, 'V')}</dd>
          <dd className="text-xs text-on-surface-variant">
            {bin.battery === null ? 'Aucune mesure' : bin.battery < LOW_BATTERY_V ? 'Faible, à remplacer' : 'Bonne'}
          </dd>
        </div>
      </dl>
      <div>
        <h3 className="text-xs font-semibold mb-2">Remplissage sur 24 h</h3>
        {history === null
          ? <p className="h-24 text-sm text-on-surface-variant">Chargement…</p>
          : <PercentLineChart points={history} title={`Remplissage de ${bin.id} sur 24 heures`} height={96} />}
      </div>
      <div className="mt-auto pt-4 border-t border-outline-variant">
        {inRoute ? (
          <Button variant="success" className="w-full" icon={CheckCircle2} onClick={() => onNavigate('routes')}>Dans la prochaine tournée</Button>
        ) : (
          <Button className="w-full" icon={Plus} onClick={onAddToRoute}>Ajouter à la prochaine tournée</Button>
        )}
      </div>
    </div>
  );
}

function PredictionBlock({ prediction }: { prediction?: Prediction }) {
  if (!prediction) return null;
  return (
    <section className={TILE} aria-label="Prédiction">
      <h3 className={`${TILE_LABEL} justify-between`}>
        <span className="inline-flex items-center gap-1.5"><BrainCircuit className="w-4 h-4" aria-hidden />Prédiction</span>
        {prediction.synthetic && prediction.method === 'model' && <Badge tone="warning">Démo</Badge>}
      </h3>
      {prediction.reason ? (
        <p className="text-sm mt-1">Indisponible : {NO_PREDICTION[prediction.reason].toLowerCase()}.</p>
      ) : (
        <>
          <p className="text-sm mt-1">Plein dans : <strong>{formatHours(prediction.hoursToFull)}</strong></p>
          <dl className="grid grid-cols-3 gap-2 mt-2 text-center tabular-nums">
            {([['6 h', prediction.fill6h], ['12 h', prediction.fill12h], ['24 h', prediction.fill24h]] as const).map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs text-on-surface-variant">dans {label}</dt>
                <dd className="font-semibold">{formatNumber(value, 0, '%')}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </section>
  );
}
