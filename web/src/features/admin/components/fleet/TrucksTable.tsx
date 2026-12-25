import { Pencil, Trash2 } from 'lucide-react';
import type { Truck } from '@/types';
import { IconButton, Table } from '@/components/ui';
import { CREW_STATUS, StatusBadge } from '@/components/ui/status';

interface TrucksTableProps {
  trucks: Truck[];
  onEdit: (truck: Truck) => void;
  onDelete: (truck: Truck) => void;
}

export function TrucksTable({ trucks, onEdit, onDelete }: TrucksTableProps) {
  return (
    <Table columns={[{ label: 'Camion' }, { label: 'Immatriculation' }, { label: 'Capacité', right: true }, { label: 'Carburant', right: true }, { label: 'Statut' }, { label: 'Chauffeur' }, { label: 'Actions', right: true }]}>
      {trucks.map((t) => (
        <tr key={t.id} className="hover:bg-surface-container-low">
          <td className="font-mono text-xs font-semibold">{t.code}</td>
          <td className="tabular-nums">{t.plate}</td>
          <td className="text-right tabular-nums">{t.capacityM3} m³</td>
          <td className="text-right tabular-nums">{t.fuelPct} %</td>
          <td><StatusBadge meta={CREW_STATUS[t.status]} /></td>
          <td>{t.driverName ?? '—'}</td>
          <td className="text-right">
            <span className="inline-flex gap-1.5">
              <IconButton icon={Pencil} label={`Modifier ${t.code}`} onClick={() => onEdit(t)} />
              <IconButton icon={Trash2} danger label={`Supprimer ${t.code}`} onClick={() => onDelete(t)} />
            </span>
          </td>
        </tr>
      ))}
    </Table>
  );
}
