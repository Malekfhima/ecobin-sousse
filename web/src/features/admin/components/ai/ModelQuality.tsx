import { formatDateTime, formatNumber } from '@/lib/format';
import type { AiModel } from '@/types';
import { Badge, Table } from '@/components/ui';

const MODEL_NAMES: Record<string, string> = {
  trend: 'Tendance (référence)',
  linear_regression: 'Régression linéaire',
  random_forest: 'Random Forest',
  xgboost: 'XGBoost',
};

export function ModelQuality({ model }: { model: AiModel }) {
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
