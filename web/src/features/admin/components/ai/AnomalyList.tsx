import { Check } from 'lucide-react';
import { formatDateTime } from '@/lib/format';
import type { Anomaly } from '@/types';
import { Button } from '@/components/ui';
import { SEVERITY, StatusBadge } from '@/components/ui/status';

interface AnomalyListProps {
  anomalies: Anomaly[];
  onResolve: (id: string) => void;
  onDismiss: (id: string) => void;
}

export function AnomalyList({ anomalies, onResolve, onDismiss }: AnomalyListProps) {
  return (
    <ul className="flex flex-col divide-y divide-outline-variant">
      {anomalies.map((a) => (
        <li key={a.id} className="py-3 flex flex-wrap items-center gap-3">
          <div className="flex-1 min-w-52">
            <p className="flex flex-wrap items-center gap-2"><span className="font-mono text-xs font-semibold">{a.binId}</span><StatusBadge meta={SEVERITY[a.severity]} /></p>
            <p className="text-sm mt-1">{a.message}</p>
            <p className="text-xs text-on-surface-variant">{formatDateTime(a.detectedAt)} · {a.method === 'rule' ? 'Règle' : 'Isolation Forest'}</p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" icon={Check} onClick={() => onResolve(a.id)}>Résolue</Button>
            <Button size="sm" variant="ghost" onClick={() => onDismiss(a.id)}>Ignorer</Button>
          </div>
        </li>
      ))}
    </ul>
  );
}
