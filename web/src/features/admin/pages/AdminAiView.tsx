import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertOctagon, BrainCircuit, Clock, GraduationCap, RefreshCw, ShieldCheck, TriangleAlert } from 'lucide-react';
import type { Actions } from '@/lib/actions';
import { api, errorMessage } from '@/lib/api';
import { formatDateTime, matches } from '@/lib/format';
import { toAiStatus } from '@/lib/mappers';
import type { AdminRoute, AiStatus, Anomaly, Bin, Prediction, Recommendation } from '@/types';
import { Button, Card, EmptyState, FormError, PageHeader, StatCard, useRun } from '@/components/ui';
import { AnomalyList } from '../components/ai/AnomalyList';
import { ForecastTable } from '../components/ai/ForecastTable';
import { ModelQuality } from '../components/ai/ModelQuality';
import { TrainModal } from '../components/ai/TrainModal';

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
          <ForecastTable rows={rows} extraBinIds={extraBinIds} onAddToRoute={onAddToRoute} onOpenRoutes={() => onNavigate('routes')} />
        )}
      </Card>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 items-start">
        <Card className="p-5">
          <h2 className="font-headline font-semibold mb-3">Anomalies des capteurs</h2>
          {visibleAnomalies.length === 0 ? (
            <EmptyState icon={ShieldCheck} title="Aucune anomalie ouverte" text="Capteurs muets, valeurs impossibles et remplissages anormaux apparaissent ici." />
          ) : (
            <AnomalyList
              anomalies={visibleAnomalies}
              onResolve={(id) => run(actions.closeAnomaly(id, 'RESOLVED'), 'Anomalie résolue.')}
              onDismiss={(id) => run(actions.closeAnomaly(id, 'DISMISSED'), 'Fausse alerte ignorée.')}
            />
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
