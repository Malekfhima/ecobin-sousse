import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertOctagon, BrainCircuit, Check, Clock, GraduationCap, Plus, RefreshCw, ShieldCheck, TriangleAlert } from 'lucide-react';
import type { Actions } from '../../hooks/useAppData';
import { api, errorMessage } from '../../lib/api';
import { formatDateTime, formatHours, formatNumber, matches } from '../../lib/format';
import { toAiStatus } from '../../lib/mappers';
import type { AdminRoute, AiModel, AiStatus, Anomaly, Bin, Prediction, Recommendation } from '../../types';
import { Badge, Button, Card, EmptyState, FormError, FormModal, PageHeader, StatCard, Table, useRun } from '../ui';
import { NO_PREDICTION, RECOMMENDATION, SEVERITY, StatusBadge } from '../ui/status';

interface AdminAiViewProps {
  bins: Bin[];
  predictions: Prediction[];
  anomalies: Anomaly[];
  search: string;
  extraBinIds: string[];
  onAddToRoute: (binId: string) => void;
  onNavigate: (route: AdminRoute) => void;
  actions: Actions;
}

const ORDER: Record<Recommendation, number> = { NOW: 0, TODAY: 1, TOMORROW: 2, NONE: 3 };
const MODEL_NAMES: Record<string, string> = {
  trend: 'Tendance (référence)',
  linear_regression: 'Régression linéaire',
  random_forest: 'Random Forest',
  xgboost: 'XGBoost',
};

export function AdminAiView({ bins, predictions, anomalies, search, extraBinIds, onAddToRoute, onNavigate, actions }: AdminAiViewProps) {
  const run = useRun();
  const [status, setStatus] = useState<AiStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [training, setTraining] = useState(false);
  const generatedAt = predictions[0]?.generatedAt ?? null;

  const loadStatus = useCallback(async () => {
    try {
      setStatus(toAiStatus((await api.get('/predictions/model')).data));
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, []);
  useEffect(() => void loadStatus(), [loadStatus, generatedAt]);

  const rows = useMemo(
    () =>
      predictions
        .flatMap((p) => {
          const bin = bins.find((b) => b.id === p.binId);
          return bin && matches(search, bin.id, bin.address, bin.district) ? [{ bin, p }] : [];
        })
        .sort((a, b) =>
          ORDER[a.p.recommendation] - ORDER[b.p.recommendation] ||
          Number(!a.p.method) - Number(!b.p.method) ||
          (a.p.hoursToFull ?? 1e9) - (b.p.hoursToFull ?? 1e9) ||
          b.bin.fill - a.bin.fill
        ),
    [predictions, bins, search]
  );
  const count = (r: Recommendation) => predictions.filter((p) => p.recommendation === r).length;
  const visibleAnomalies = anomalies.filter((a) => matches(search, a.binId, a.message));
  const synthetic = predictions.some((p) => p.synthetic && p.method === 'model');

  return (
    <>
      <PageHeader
        title="Analyse IA"
        subtitle={generatedAt ? `Dernière analyse : ${formatDateTime(generatedAt)}. Mise à jour automatique.` : 'Prévision du remplissage et surveillance des capteurs.'}
      >
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" icon={GraduationCap} disabled={!status} onClick={() => setTraining(true)}>Entraîner le modèle</Button>
          <Button
            icon={RefreshCw}
            loading={busy}
            onClick={async () => {
              setBusy(true);
              await run(actions.refreshPredictions(), 'Analyse mise à jour.');
              await loadStatus();
              setBusy(false);
            }}
          >
            Relancer l’analyse
          </Button>
        </div>
      </PageHeader>

      {error && <FormError>{error} Les derniers résultats enregistrés restent affichés.</FormError>}
      {synthetic && (
        <p role="note" className="flex items-start gap-2 p-4 rounded-2xl bg-warning-container text-on-warning-container text-sm">
          <TriangleAlert className="w-5 h-5 shrink-0" aria-hidden />
          <span><strong>Mode démonstration.</strong> Le modèle a appris sur des données simulées. N’utilisez pas ces prévisions pour organiser de vraies collectes.</span>
        </p>
      )}

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        <StatCard label="À collecter maintenant" value={count('NOW')} icon={AlertOctagon} tone="critical" />
        <StatCard label="Pleins sous 12 h" value={count('TODAY')} icon={Clock} tone="warning" />
        <StatCard label="Pleins sous 24 h" value={count('TOMORROW')} icon={Clock} tone="info" />
        <StatCard label="Anomalies ouvertes" value={anomalies.length} icon={TriangleAlert} tone={anomalies.length ? 'warning' : 'success'} />
      </div>

      <Card className="overflow-hidden">
        <h2 className="font-headline font-semibold p-5">Prévision par bac</h2>
        {rows.length === 0 ? (
          <EmptyState
            icon={BrainCircuit}
            title="Aucune prévision"
            text={predictions.length ? 'Modifiez votre recherche.' : 'Relancez l’analyse une fois les bacs enregistrés et les capteurs actifs.'}
          />
        ) : (
          <Table columns={[
            { label: 'Bac' }, { label: 'Maintenant', right: true }, { label: '6 h', right: true }, { label: '12 h', right: true },
            { label: '24 h', right: true }, { label: 'Plein dans' }, { label: 'Conseil' }, { label: 'Méthode' }, { label: 'Tournée', right: true },
          ]}>
            {rows.map(({ bin, p }) => {
              const inRoute = extraBinIds.includes(bin.id) || bin.status === 'CRITICAL' || bin.status === 'FIRE';
              return (
                <tr key={bin.id} className="hover:bg-surface-container-low">
                  <td>
                    <span className="block font-mono text-xs font-semibold">{bin.id}</span>
                    <span className="block max-w-56 truncate text-xs text-on-surface-variant" title={bin.address}>{bin.address}</span>
                  </td>
                  <td className="text-right tabular-nums font-semibold">{bin.fill} %</td>
                  {[p.fill6h, p.fill12h, p.fill24h].map((v, i) => <td key={i} className="text-right tabular-nums">{formatNumber(v, 0, '%')}</td>)}
                  <td>{p.reason ? <span className="text-on-surface-variant">{NO_PREDICTION[p.reason]}</span> : formatHours(p.hoursToFull)}</td>
                  <td><StatusBadge meta={RECOMMENDATION[p.recommendation]} /></td>
                  <td className="text-on-surface-variant">{p.method === 'model' ? 'Modèle' : p.method === 'trend' ? 'Tendance' : '—'}</td>
                  <td className="text-right">
                    {inRoute
                      ? <Button size="sm" variant="ghost" icon={Check} onClick={() => onNavigate('routes')}>Ajouté</Button>
                      : <Button size="sm" variant="secondary" icon={Plus} aria-label={`Ajouter ${bin.id} à la tournée`} onClick={() => onAddToRoute(bin.id)}>Ajouter</Button>}
                  </td>
                </tr>
              );
            })}
          </Table>
        )}
      </Card>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 items-start">
        <Card className="p-5">
          <h2 className="font-headline font-semibold mb-3">Anomalies des capteurs</h2>
          {visibleAnomalies.length === 0 ? (
            <EmptyState icon={ShieldCheck} title="Aucune anomalie ouverte" text="Capteurs muets, valeurs impossibles et remplissages anormaux apparaissent ici." />
          ) : (
            <ul className="flex flex-col divide-y divide-outline-variant">
              {visibleAnomalies.map((a) => (
                <li key={a.id} className="py-3 flex flex-wrap items-center gap-3">
                  <div className="flex-1 min-w-52">
                    <p className="flex flex-wrap items-center gap-2"><span className="font-mono text-xs font-semibold">{a.binId}</span><StatusBadge meta={SEVERITY[a.severity]} /></p>
                    <p className="text-sm mt-1">{a.message}</p>
                    <p className="text-xs text-on-surface-variant">{formatDateTime(a.detectedAt)} · {a.method === 'rule' ? 'Règle' : 'Isolation Forest'}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="secondary" icon={Check} onClick={() => run(actions.closeAnomaly(a.id, 'RESOLVED'), 'Anomalie résolue.')}>Résolue</Button>
                    <Button size="sm" variant="ghost" onClick={() => run(actions.closeAnomaly(a.id, 'DISMISSED'), 'Fausse alerte ignorée.')}>Ignorer</Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card className="p-5">
          <h2 className="font-headline font-semibold mb-3">Qualité du modèle</h2>
          {status?.model ? <ModelQuality model={status.model} /> : (
            <EmptyState
              icon={GraduationCap}
              title="Aucun modèle entraîné"
              text="En attendant, les prévisions prolongent le rythme récent de chaque bac. Il faut 14 jours de mesures pour entraîner un modèle."
            />
          )}
        </Card>
      </div>

      {training && status && (
        <TrainModal
          syntheticAllowed={status.syntheticAllowed}
          onClose={() => setTraining(false)}
          onTrain={async (source) => {
            await actions.trainModel(source);
            await loadStatus();
            run(Promise.resolve(), 'Nouveau modèle en service.');
          }}
        />
      )}
    </>
  );
}

function ModelQuality({ model }: { model: AiModel }) {
  return (
    <div className="flex flex-col gap-4">
      <p className="flex flex-wrap items-center gap-2 text-sm">
        <Badge tone={model.synthetic ? 'warning' : 'success'}>{model.synthetic ? 'Données simulées' : 'Données réelles'}</Badge>
        <span className="text-on-surface-variant">{model.days} jours, {model.bins} bacs · entraîné le {formatDateTime(model.trainedAt)}</span>
      </p>
      {model.forecast.map((f) => (
        <div key={f.horizon}>
          <h3 className="text-xs font-semibold mb-1">Prévision à {parseInt(f.horizon, 10)} h</h3>
          <Table columns={[{ label: 'Méthode' }, { label: 'Erreur moyenne', right: true }, { label: 'RMSE', right: true }, { label: 'R²', right: true }]}>
            {Object.entries(f.models).map(([name, m]) => (
              <tr key={name} className={name === f.selected ? 'font-semibold' : ''}>
                <td>{MODEL_NAMES[name] ?? name}{name === f.selected && <span className="ml-2"><Badge tone="info">Utilisé</Badge></span>}</td>
                <td className="text-right tabular-nums">{formatNumber(m.mae, 1, 'pts')}</td>
                <td className="text-right tabular-nums">{formatNumber(m.rmse, 1)}</td>
                <td className="text-right tabular-nums">{formatNumber(m.r2, 2)}</td>
              </tr>
            ))}
          </Table>
        </div>
      ))}
      <p className="text-xs text-on-surface-variant">
        Mesuré sur les derniers jours, jamais vus pendant l’apprentissage.
        {model.anomaly && ` Détection d’anomalies : précision ${formatNumber(model.anomaly.precision * 100, 0, '%')}, rappel ${formatNumber(model.anomaly.recall * 100, 0, '%')}, sur des anomalies fabriquées pour le test.`}
      </p>
    </div>
  );
}

function TrainModal({ syntheticAllowed, onTrain, onClose }: {
  syntheticAllowed: boolean;
  onTrain: (source: 'measurements' | 'synthetic') => Promise<void>;
  onClose: () => void;
}) {
  const [source, setSource] = useState<'measurements' | 'synthetic'>('measurements');
  const options = [
    { value: 'measurements', label: 'Mesures enregistrées', hint: 'Au moins 14 jours de mesures.' },
    ...(syntheticAllowed ? [{ value: 'synthetic', label: 'Données simulées', hint: 'Pour essayer la fonction. Résultats sans valeur réelle.' }] : []),
  ] as const;
  return (
    <FormModal title="Entraîner le modèle" submitLabel="Entraîner" onClose={onClose} onSubmit={() => onTrain(source)}>
      <fieldset className="flex flex-col gap-2">
        <legend className="text-xs font-semibold text-on-surface-variant mb-2">Données utilisées</legend>
        {options.map((o) => (
          <label key={o.value} className="flex items-start gap-3 p-3 rounded-xl border border-outline-variant cursor-pointer has-checked:border-primary">
            <input type="radio" name="source" className="accent-primary mt-1" checked={source === o.value} onChange={() => setSource(o.value as typeof source)} />
            <span className="text-sm"><span className="block font-semibold">{o.label}</span><span className="text-on-surface-variant">{o.hint}</span></span>
          </label>
        ))}
      </fieldset>
      <p className="text-sm text-on-surface-variant">Quatre méthodes sont comparées et la plus précise est gardée. Cela prend moins d’une minute en général.</p>
    </FormModal>
  );
}
