import { useMemo, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import type { Actions } from '@/lib/actions';
import { byUrgency, formatDateTime, matches } from '@/lib/format';
import type { Bin } from '@/types';
import { Button, Card, EmptyState, FillBar, FormModal, IconButton, PageHeader, Table, useRun } from '@/components/ui';
import { BIN_STATUS, StatusBadge } from '@/components/ui/status';
import { BinForm } from '../components/bins/BinForm';

const PAGE_SIZE = 10;

export function AdminBinsManager({ bins, search, actions }: { bins: Bin[]; search: string; actions: Actions }) {
  const run = useRun();
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Bin | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Bin | null>(null);

  const filtered = useMemo(
    () => bins.filter((b) => matches(search, b.id, b.address, b.wasteType, b.district)).sort(byUrgency),
    [bins, search]
  );
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const start = (current - 1) * PAGE_SIZE;

  return (
    <>
      <PageHeader title="Gestion des bacs" subtitle="Conteneurs équipés de capteurs, du plus urgent au moins urgent.">
        <Button icon={Plus} onClick={() => setEditing('new')}>Ajouter un bac</Button>
      </PageHeader>

      <Card className="overflow-hidden">
        {filtered.length === 0 ? (
          <EmptyState
            icon={Trash2}
            title={bins.length ? 'Aucun résultat' : 'Aucun bac enregistré'}
            text={bins.length ? 'Modifiez votre recherche.' : 'Ajoutez un premier bac avec l’identifiant de son capteur.'}
          />
        ) : (
          <>
            <Table
              columns={[
                { label: 'Bac' }, { label: 'Emplacement' }, { label: 'Type' }, { label: 'Capacité', right: true },
                { label: 'Remplissage' }, { label: 'État' }, { label: 'Dernière mesure' }, { label: 'Actions', right: true },
              ]}
            >
              {filtered.slice(start, start + PAGE_SIZE).map((bin) => (
                <tr key={bin.id} className="hover:bg-surface-container-low">
                  <td className="font-mono text-xs font-semibold">{bin.id}</td>
                  <td>
                    <span className="block max-w-64 truncate" title={bin.address}>{bin.address}</span>
                    <span className="block text-xs text-on-surface-variant">{bin.district}</span>
                  </td>
                  <td className="text-on-surface-variant">{bin.wasteType}</td>
                  <td className="text-right tabular-nums">{bin.capacityL.toLocaleString('fr-FR')} L</td>
                  <td>
                    <span className="flex items-center gap-2 tabular-nums font-semibold text-xs">
                      <FillBar value={bin.fill} className="w-20!" />{bin.fill} %
                    </span>
                  </td>
                  <td><StatusBadge meta={BIN_STATUS[bin.status]} /></td>
                  <td className="text-on-surface-variant tabular-nums">{formatDateTime(bin.lastSeen)}</td>
                  <td className="text-right">
                    <span className="inline-flex gap-1.5">
                      <IconButton icon={Pencil} label={`Modifier ${bin.id}`} onClick={() => setEditing(bin)} />
                      <IconButton icon={Trash2} label={`Supprimer ${bin.id}`} danger onClick={() => setDeleting(bin)} />
                    </span>
                  </td>
                </tr>
              ))}
            </Table>
            <div className="px-4 py-3 border-t border-outline-variant flex items-center justify-between gap-2">
              <p className="text-xs text-on-surface-variant tabular-nums">
                {start + 1}–{Math.min(start + PAGE_SIZE, filtered.length)} sur {filtered.length}
              </p>
              <div className="flex gap-2">
                <Button size="sm" variant="secondary" disabled={current <= 1} onClick={() => setPage(current - 1)}>Précédent</Button>
                <Button size="sm" variant="secondary" disabled={current >= pages} onClick={() => setPage(current + 1)}>Suivant</Button>
              </div>
            </div>
          </>
        )}
      </Card>

      {editing && (
        <BinForm
          bin={editing === 'new' ? null : editing}
          bins={bins}
          actions={actions}
          onClose={() => setEditing(null)}
        />
      )}
      {deleting && (
        <FormModal
          title={`Supprimer ${deleting.id} ?`}
          submitLabel="Supprimer"
          danger
          onClose={() => setDeleting(null)}
          onSubmit={async () => {
            await actions.deleteBin(deleting.id);
            run(Promise.resolve(), `Bac ${deleting.id} supprimé.`);
          }}
        >
          <p className="text-sm text-on-surface-variant">
            Le bac « {deleting.address} » et ses alertes seront supprimés définitivement.
          </p>
        </FormModal>
      )}
    </>
  );
}
