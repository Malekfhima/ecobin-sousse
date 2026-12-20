import React, { useMemo, useState } from 'react';
import { CheckCircle2, ImageOff, Wrench } from 'lucide-react';
import { CitizenReport, ReportState } from '../../types';

interface AdminCitizenReportsProps {
  reports: CitizenReport[];
  truckIssueReports: Array<{
    id: string;
    truckId: string;
    driverName: string;
    message: string;
    createdAt: string;
  }>;
  searchQuery: string;
  onUpdateState: (reportId: string, nextState: ReportState) => void;
}

export const AdminCitizenReports: React.FC<AdminCitizenReportsProps> = ({
  reports,
  truckIssueReports,
  searchQuery,
  onUpdateState,
}) => {
  const [filter, setFilter] = useState<'ALL' | ReportState>('ALL');

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reports.filter((r) => {
      if (filter !== 'ALL' && r.state !== filter) return false;
      if (
        q &&
        !r.id.toLowerCase().includes(q) &&
        !r.binId.toLowerCase().includes(q) &&
        !r.title.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [reports, filter, searchQuery]);

  return (
    <main className="flex-1 p-4 lg:p-6 flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl font-bold text-light-on-surface dark:text-dark-on-surface tracking-tight">
            Signalements des habitants
          </h1>
          <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
            Retours citoyens envoyés depuis l’application mobile EcoSousse avec photo et position GPS.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
          {(['ALL', 'Reçu', 'En traitement', 'Résolu'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                filter === tab
                  ? 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface shadow-sm'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              {tab === 'ALL' ? 'Tous' : tab}
            </button>
          ))}
        </div>
      </div>

      {/* Driver Truck Issue Incidents if any reported from mobile view */}
      {truckIssueReports.length > 0 && (
        <section className="flex flex-col gap-2">
          {truckIssueReports.map((issue) => (
            <div
              key={issue.id}
              className="p-4 rounded-xl bg-warning-container border border-warning-yellow text-on-warning-container flex items-center gap-3"
            >
              <Wrench className="w-5 h-5 shrink-0" aria-hidden="true" />
              <div className="text-sm">
                <span className="font-mono font-semibold mr-2">{issue.id}</span>
                <span className="font-semibold">
                  Signalement camion {issue.truckId} ({issue.driverName}, {issue.createdAt}) :
                </span>{' '}
                <span>{issue.message}</span>
              </div>
            </div>
          ))}
        </section>
      )}

      <section className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
        {filteredReports.map((report) => (
          <article
            key={report.id}
            className="bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl overflow-hidden shadow-sm flex flex-col"
          >
            <div className="relative h-56 bg-light-surface-container-low dark:bg-dark-surface-container-low overflow-hidden">
              {report.imageUrl ? (
                <img
                  src={report.imageUrl}
                  alt={report.imageAlt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-light-on-surface-variant gap-2">
                  <ImageOff className="w-8 h-8" aria-hidden="true" />
                  <span className="text-xs font-medium">Photo indisponible</span>
                </div>
              )}
            </div>

            <div className="p-5 flex-1 flex flex-col justify-between gap-4">
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                    {report.id} • {report.binId}
                  </span>
                  {report.state === 'Reçu' && (
                    <span className="px-2.5 py-0.5 rounded-full bg-critical-container text-on-critical-container text-xs font-semibold whitespace-nowrap">
                      Reçu
                    </span>
                  )}
                  {report.state === 'En traitement' && (
                    <span className="px-2.5 py-0.5 rounded-full bg-warning-container text-on-warning-container text-xs font-semibold whitespace-nowrap">
                      En traitement
                    </span>
                  )}
                  {report.state === 'Résolu' && (
                    <span className="px-2.5 py-0.5 rounded-full bg-eco-green-container text-on-eco-green-container text-xs font-semibold whitespace-nowrap">
                      Résolu
                    </span>
                  )}
                </div>

                <h2 className="font-semibold text-base text-light-on-surface dark:text-dark-on-surface">
                  {report.title}
                </h2>
                <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                  {report.message}
                </p>
                <p className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  GPS : {report.gps} · Par {report.author} à {report.time}
                </p>
              </div>

              <div className="flex items-center gap-2 pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant">
                {report.state === 'Reçu' && (
                  <>
                    <button
                      type="button"
                      onClick={() => onUpdateState(report.id, 'En traitement')}
                      className="flex-1 min-h-[44px] px-3 rounded-xl bg-light-primary text-light-on-primary text-xs font-semibold hover:opacity-95"
                    >
                      Passer en traitement
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateState(report.id, 'Résolu')}
                      className="min-h-[44px] px-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline dark:border-dark-outline text-xs font-semibold"
                    >
                      Résoudre
                    </button>
                  </>
                )}
                {report.state === 'En traitement' && (
                  <button
                    type="button"
                    onClick={() => onUpdateState(report.id, 'Résolu')}
                    className="flex-1 min-h-[44px] px-3 rounded-xl bg-eco-green-container text-on-eco-green-container text-xs font-semibold hover:opacity-95"
                  >
                    Marquer résolu
                  </button>
                )}
                {report.state === 'Résolu' && (
                  <div className="flex-1 min-h-[44px] px-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-primary dark:text-dark-primary text-xs font-semibold flex items-center justify-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    <span>Signalement clôturé</span>
                  </div>
                )}
              </div>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
};
