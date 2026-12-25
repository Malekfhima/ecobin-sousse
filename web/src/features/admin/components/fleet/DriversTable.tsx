import { KeyRound, Pencil, Trash2 } from 'lucide-react';
import { initials } from '@/lib/format';
import type { Driver } from '@/types';
import { IconButton, Table } from '@/components/ui';
import { CREW_STATUS, StatusBadge } from '@/components/ui/status';

interface DriversTableProps {
  drivers: Driver[];
  onEdit: (driver: Driver) => void;
  onResetPassword: (driver: Driver) => void;
  onDelete: (driver: Driver) => void;
}

export function DriversTable({ drivers, onEdit, onResetPassword, onDelete }: DriversTableProps) {
  return (
    <Table columns={[{ label: 'Chauffeur' }, { label: 'Téléphone' }, { label: 'Permis' }, { label: 'Camion' }, { label: 'Statut' }, { label: 'Actions', right: true }]}>
      {drivers.map((d) => (
        <tr key={d.id} className="hover:bg-surface-container-low">
          <td>
            <span className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-full bg-surface-container-high flex items-center justify-center text-xs font-semibold shrink-0">{initials(d.name)}</span>
              <span>
                <span className="block font-semibold">{d.name}</span>
                <span className="block text-xs text-on-surface-variant">{d.email ?? 'Sans compte'}</span>
              </span>
            </span>
          </td>
          <td className="tabular-nums">{d.phone ?? '—'}</td>
          <td>{d.license ?? '—'}</td>
          <td className="font-mono text-xs">{d.truckCode ?? '—'}</td>
          <td><StatusBadge meta={CREW_STATUS[d.status]} /></td>
          <td className="text-right">
            <span className="inline-flex gap-1.5">
              <IconButton icon={Pencil} label={`Modifier ${d.name}`} onClick={() => onEdit(d)} />
              {d.userId && (
                <IconButton icon={KeyRound} label={`Réinitialiser le mot de passe de ${d.name}`} onClick={() => onResetPassword(d)} />
              )}
              <IconButton icon={Trash2} danger label={`Supprimer ${d.name}`} onClick={() => onDelete(d)} />
            </span>
          </td>
        </tr>
      ))}
    </Table>
  );
}
