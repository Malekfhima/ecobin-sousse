import { Check, CheckCircle2, Flag } from 'lucide-react';
import type { Bin, CollectionRoute, DriverScreen } from '../../types';
import { Button, Card, FillBar } from '../ui';
import { BIN_STATUS, StatusBadge } from '../ui/status';
import { DriverHeader, type StopWithBin } from './shared';

interface DriverOrderedListProps {
  route: CollectionRoute;
  stops: StopWithBin[];
  collecting: string | null;
  onCollect: (bin: Bin) => void;
  onNavigate: (screen: DriverScreen) => void;
}

export function DriverOrderedList({ route, stops, collecting, onCollect, onNavigate }: DriverOrderedListProps) {
  const done = stops.filter((s) => s.collected).length;
  return (
    <>
      <DriverHeader route={route} title="Bacs à collecter">
        <p className="font-headline text-lg font-bold tabular-nums shrink-0">{done} / {stops.length}</p>
      </DriverHeader>
      <main className="flex-1 p-4">
        <ol className="flex flex-col gap-3">
          {stops.map(({ bin, collected }, i) => (
            <li key={bin.id}>
              <Card className={`p-4 flex flex-col gap-3 ${bin.status === 'FIRE' && !collected ? 'border-critical-red!' : ''}`}>
                <div className="flex items-start gap-3">
                  <span className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${collected ? 'bg-eco-green-container text-on-eco-green-container' : 'bg-navy text-on-navy'}`}>
                    {collected ? <Check className="w-5 h-5" aria-label="Collecté" /> : i + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <h2 className="font-mono text-sm font-semibold">{bin.id}</h2>
                    <p className="text-sm text-on-surface-variant">{bin.address}</p>
                  </div>
                  {!collected && <StatusBadge meta={BIN_STATUS[bin.status]} />}
                </div>
                {!collected && (
                  <>
                    <p className="flex items-center gap-3 text-xs font-semibold tabular-nums"><FillBar value={bin.fill} />{bin.fill}&nbsp;%</p>
                    {route.status !== 'FINISHED' && (
                      <Button icon={CheckCircle2} loading={collecting === bin.id} disabled={collecting !== null} onClick={() => onCollect(bin)}>Marquer collecté</Button>
                    )}
                  </>
                )}
              </Card>
            </li>
          ))}
        </ol>
        {done === stops.length && (
          <Button size="lg" icon={Flag} className="w-full mt-4" onClick={() => onNavigate('summary')}>Voir le bilan</Button>
        )}
      </main>
    </>
  );
}
