import { useState } from 'react';
import { Check, CheckCircle2, Flag, Navigation, SearchX } from 'lucide-react';
import { matches } from '@/lib/format';
import type { Bin, CollectionRoute, DriverScreen } from '@/types';
import { Button, Card, EmptyState, FillBar, PageHeader, Segmented } from '@/components/ui';
import { BIN_STATUS, StatusBadge } from '@/components/ui/status';
import type { StopWithBin } from '@/features/driver/components/shared';

interface DriverOrderedListProps {
  route: CollectionRoute;
  stops: StopWithBin[];
  search: string;
  collecting: string | null;
  onCollect: (bin: Bin) => void;
  onSelectStop: (binId: string) => void;
  onNavigate: (screen: DriverScreen) => void;
}

export function DriverOrderedList({ route, stops, search, collecting, onCollect, onSelectStop, onNavigate }: DriverOrderedListProps) {
  const [filter, setFilter] = useState<'ALL' | 'TODO' | 'DONE'>('ALL');
  const done = stops.filter((s) => s.collected).length;
  const visible = stops
    .map((stop, i) => ({ ...stop, position: i + 1 }))
    .filter((s) => filter === 'ALL' || s.collected === (filter === 'DONE'))
    .filter((s) => matches(search, s.bin.id, s.bin.address, s.bin.district));

  return (
    <>
      <PageHeader title="Bacs à collecter" subtitle={`Tournée ${route.id} · Camion ${route.truckCode} · dans l’ordre de passage`}>
        <Segmented
          label="Filtrer les arrêts"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'ALL', label: `Tous (${stops.length})` },
            { value: 'TODO', label: `Restants (${stops.length - done})` },
            { value: 'DONE', label: `Collectés (${done})` },
          ]}
        />
      </PageHeader>

      {done === stops.length && (
        <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-semibold">Tous les bacs sont collectés.</p>
          <Button icon={Flag} onClick={() => onNavigate('summary')}>Voir le bilan</Button>
        </Card>
      )}

      {visible.length === 0 ? (
        <Card><EmptyState icon={SearchX} title="Aucun arrêt" text="Modifiez la recherche ou le filtre." /></Card>
      ) : (
        <ol className="grid grid-cols-1 xl:grid-cols-2 gap-3">
          {visible.map(({ bin, collected, position }) => (
            <li key={bin.id}>
              <Card className={`h-full p-4 flex flex-col gap-3 ${bin.status === 'FIRE' && !collected ? 'border-critical-red!' : ''}`}>
                <div className="flex items-start gap-3">
                  <span className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${collected ? 'bg-eco-green-container text-on-eco-green-container' : 'bg-navy text-on-navy'}`}>
                    {collected ? <Check className="w-5 h-5" aria-label="Collecté" /> : position}
                  </span>
                  <div className="flex-1 min-w-0">
                    <h2 className="font-mono text-sm font-semibold">{bin.id}</h2>
                    <p className="text-sm text-on-surface-variant">{bin.address}</p>
                  </div>
                  {!collected && <StatusBadge meta={BIN_STATUS[bin.status]} />}
                </div>
                {!collected && (
                  <>
                    <div className="flex items-center gap-3 text-xs font-semibold tabular-nums"><FillBar value={bin.fill} />{bin.fill}&nbsp;%</div>
                    {route.status !== 'FINISHED' && (
                      <div className="flex flex-wrap gap-2">
                        <Button className="flex-1" variant="secondary" icon={Navigation} onClick={() => onSelectStop(bin.id)}>Y aller</Button>
                        <Button className="flex-1" icon={CheckCircle2} loading={collecting === bin.id} disabled={collecting !== null} onClick={() => onCollect(bin)}>Marquer collecté</Button>
                      </div>
                    )}
                  </>
                )}
              </Card>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
