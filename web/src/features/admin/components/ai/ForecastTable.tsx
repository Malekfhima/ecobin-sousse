import { Check, Plus } from 'lucide-react';
import { formatHours, formatNumber } from '@/lib/format';
import type { Bin, Prediction } from '@/types';
import { Button, Table } from '@/components/ui';
import { NO_PREDICTION, RECOMMENDATION, StatusBadge } from '@/components/ui/status';

export interface ForecastRow {
  bin: Bin;
  p: Prediction;
}

interface ForecastTableProps {
  rows: ForecastRow[];
  extraBinIds: string[];
  onAddToRoute: (binId: string) => void;
  onOpenRoutes: () => void;
}

export function ForecastTable({ rows, extraBinIds, onAddToRoute, onOpenRoutes }: ForecastTableProps) {
  return (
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
                ? <Button size="sm" variant="ghost" icon={Check} onClick={onOpenRoutes}>Ajouté</Button>
                : <Button size="sm" variant="secondary" icon={Plus} aria-label={`Ajouter ${bin.id} à la tournée`} onClick={() => onAddToRoute(bin.id)}>Ajouter</Button>}
            </td>
          </tr>
        );
      })}
    </Table>
  );
}
