import { useMemo, useState } from 'react';
import { Check, ImageOff, MapPin, MessageSquare, Wrench } from 'lucide-react';
import type { Actions } from '@/lib/actions';
import { formatDateTime, matches } from '@/lib/format';
import type { CitizenReport, ReportState, TruckIssue } from '@/types';
import { Button, Card, EmptyState, PageHeader, Segmented, useRun } from '@/components/ui';
import { REPORT_STATE, StatusBadge } from '@/components/ui/status';

const TYPE_LABELS: Record<string, string> = {
  OVERFLOW: 'Bac débordant',
  DAMAGED: 'Bac endommagé',
  SMELL: 'Odeur persistante',
  OTHER: 'Autre problème',
};

interface AdminCitizenReportsProps {
  reports: CitizenReport[];
  truckIssues: TruckIssue[];
  search: string;
  actions: Actions;
}

export function AdminCitizenReports({ reports, truckIssues, search, actions }: AdminCitizenReportsProps) {
  const run = useRun();
  const [filter, setFilter] = useState<'ALL' | ReportState>('ALL');
  const count = (state: ReportState) => reports.filter((r) => r.state === state).length;
  const visible = useMemo(
    () =>
      reports.filter(
        (r) =>
          (filter === 'ALL' || r.state === filter) &&
          matches(search, r.trackingNumber, r.binId, TYPE_LABELS[r.type], r.message, r.author)
      ),
    [reports, filter, search]
  );
  const setState = (r: CitizenReport, state: ReportState) =>
    run(actions.setReportState(r.id, state), `${r.trackingNumber} : ${REPORT_STATE[state].label.toLowerCase()}. L’habitant est prévenu.`);

  return (
    <>
      <PageHeader title="Signalements" subtitle="Envoyés par les habitants depuis l’application mobile.">
        <Segmented
          label="Filtrer les signalements"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'ALL', label: `Tous (${reports.length})` },
            { value: 'RECEIVED', label: `Reçus (${count('RECEIVED')})` },
            { value: 'IN_PROGRESS', label: `En traitement (${count('IN_PROGRESS')})` },
            { value: 'RESOLVED', label: `Résolus (${count('RESOLVED')})` },
          ]}
        />
      </PageHeader>

      {truckIssues.filter((i) => !i.read).map((issue) => (
        <div key={issue.id} className="p-4 rounded-2xl bg-warning-container text-on-warning-container flex flex-wrap items-center gap-3">
          <Wrench className="w-5 h-5 shrink-0" aria-hidden />
          <div className="flex-1 min-w-48 text-sm">
            <p className="font-semibold">{issue.title} <span className="font-normal">· {formatDateTime(issue.createdAt)}</span></p>
            <p>{issue.message}</p>
          </div>
          <Button size="sm" variant="secondary" icon={Check} onClick={() => run(actions.dismissTruckIssue(issue.id))}>Vu</Button>
        </div>
      ))}

      {visible.length === 0 && (
        <Card>
          <EmptyState icon={MessageSquare} title="Aucun signalement" text="Les nouveaux signalements apparaissent ici en temps réel." />
        </Card>
      )}

      <ul className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4">
        {visible.map((r) => (
          <li key={r.id}>
            <Card className="h-full overflow-hidden flex flex-col">
              {r.imageUrl ? (
                <a href={r.imageUrl} target="_blank" rel="noreferrer">
                  <img src={r.imageUrl} alt={`Photo du signalement ${r.trackingNumber}`} loading="lazy" className="w-full h-48 object-cover" />
                </a>
              ) : (
                <p className="h-14 bg-surface-container-low flex items-center justify-center gap-2 text-xs text-on-surface-variant">
                  <ImageOff className="w-4 h-4" aria-hidden /> Sans photo
                </p>
              )}
              <div className="p-5 flex-1 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-on-surface-variant">{r.trackingNumber}</span>
                  <StatusBadge meta={REPORT_STATE[r.state]} />
                </div>
                <h2 className="font-semibold">{TYPE_LABELS[r.type] ?? r.type}{r.binId && ` — ${r.binId}`}</h2>
                {r.message && <p className="text-sm text-on-surface-variant wrap-break-word">{r.message}</p>}
                <p className="text-xs text-on-surface-variant mt-auto pt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span>{r.author ?? 'Compte supprimé'} · {formatDateTime(r.createdAt)}</span>
                  {r.position && (
                    <a
                      href={`https://www.openstreetmap.org/?mlat=${r.position[0]}&mlon=${r.position[1]}#map=18/${r.position[0]}/${r.position[1]}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-secondary hover:underline"
                    >
                      <MapPin className="w-3.5 h-3.5" aria-hidden /> Voir la position
                    </a>
                  )}
                </p>
                {r.state !== 'RESOLVED' && (
                  <div className="flex gap-2 pt-3 border-t border-outline-variant">
                    {r.state === 'RECEIVED' && (
                      <Button size="sm" className="flex-1" onClick={() => setState(r, 'IN_PROGRESS')}>Prendre en charge</Button>
                    )}
                    <Button size="sm" variant="success" className="flex-1" onClick={() => setState(r, 'RESOLVED')}>Marquer résolu</Button>
                  </div>
                )}
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </>
  );
}
