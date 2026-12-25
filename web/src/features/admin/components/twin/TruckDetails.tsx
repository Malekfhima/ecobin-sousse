import { Truck } from 'lucide-react';
import { type TruckPosition } from '@/lib/geo';

export function TruckDetails({ truck }: { truck: TruckPosition }) {
  const rows = [
    ['Chauffeur', truck.driverName],
    ['Tournée', truck.routeId],
    ['Bacs collectés', `${truck.collected} / ${truck.total}`],
    ['Dernier arrêt confirmé', truck.lastBinId ?? 'Dépôt'],
  ];
  return (
    <div className="flex flex-col gap-4">
      <h2 className="flex items-center gap-2 font-mono text-lg font-bold"><Truck className="w-5 h-5" aria-hidden />{truck.code}</h2>
      <dl className="flex flex-col gap-3 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3"><dt className="text-on-surface-variant">{label}</dt><dd className="font-semibold text-right">{value}</dd></div>
        ))}
      </dl>
      <p className="p-3 rounded-xl bg-surface-container-low text-xs text-on-surface-variant">
        Position du dernier bac collecté : le suivi GPS en direct n’est pas encore installé.
      </p>
    </div>
  );
}
