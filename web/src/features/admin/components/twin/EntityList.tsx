import { Truck } from 'lucide-react';
import { type TruckPosition } from '@/lib/geo';
import type { Bin } from '@/types';
import { BIN_STATUS } from '@/components/ui/status';

export function EntityList({ bins, trucks, onSelectBin, onSelectTruck }: {
  bins: Bin[];
  trucks: TruckPosition[];
  onSelectBin: (id: string) => void;
  onSelectTruck: (code: string) => void;
}) {
  const row = 'w-full flex items-center gap-3 p-3 rounded-xl text-left hover:bg-surface-container-low';
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="font-headline font-semibold">Camions en tournée ({trucks.length})</h2>
        {trucks.length === 0 && <p className="text-sm text-on-surface-variant mt-1">Aucune tournée en cours.</p>}
        <ul>
          {trucks.map((t) => (
            <li key={t.routeId}>
              <button type="button" className={row} onClick={() => onSelectTruck(t.code)}>
                <Truck className="w-5 h-5 text-secondary" aria-hidden />
                <span className="flex-1"><span className="block font-mono text-sm font-semibold">{t.code}</span><span className="block text-xs text-on-surface-variant">{t.driverName}</span></span>
                <span className="text-sm tabular-nums">{t.collected} / {t.total}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h2 className="font-headline font-semibold">Bacs ({bins.length})</h2>
        <ul className="max-h-[50vh] overflow-y-auto">
          {bins.map((b) => {
            const Icon = BIN_STATUS[b.status].icon;
            return (
              <li key={b.id}>
                <button type="button" className={row} onClick={() => onSelectBin(b.id)}>
                  <Icon className={`w-5 h-5 shrink-0 ${b.status === 'OK' ? 'text-eco-green' : b.status === 'WARNING' ? 'text-warning-yellow' : 'text-critical-red'}`} aria-label={BIN_STATUS[b.status].label} />
                  <span className="flex-1 min-w-0"><span className="block font-mono text-sm font-semibold">{b.id}</span><span className="block text-xs text-on-surface-variant truncate">{b.address}</span></span>
                  <span className="text-sm font-semibold tabular-nums">{b.fill} %</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
