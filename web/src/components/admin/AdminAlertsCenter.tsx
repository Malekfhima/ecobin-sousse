import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  BatteryWarning,
  Check,
  CheckCircle2,
  Flame,
  Truck,
  Wrench,
} from 'lucide-react';
import { AlertItem, AlertState, Driver } from '../../types';

interface AdminAlertsCenterProps {
  alerts: AlertItem[];
  drivers: Driver[];
  resolvedTodayCount: number;
  searchQuery: string;
  onAssignAlert: (alertId: string, driverName: string) => void;
  onResolveAlert: (alertId: string) => void;
}

export const AdminAlertsCenter: React.FC<AdminAlertsCenterProps> = ({
  alerts,
  drivers,
  resolvedTodayCount,
  searchQuery,
  onAssignAlert,
  onResolveAlert,
}) => {
  const [filterState, setFilterState] = useState<'ALL' | AlertState>('ALL');
  const [assigningAlertId, setAssigningAlertId] = useState<string | null>(null);
  const [selectedDriver, setSelectedDriver] = useState<string>(
    drivers.find((d) => d.status !== 'Hors service')?.name ?? 'Karim Ben Salah'
  );

  const counts = useMemo(() => {
    return {
      newCount: alerts.filter((a) => a.state === 'NEW').length,
      inProgressCount: alerts.filter((a) => a.state === 'IN_PROGRESS').length,
    };
  }, [alerts]);

  const filteredAlerts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...alerts]
      .sort((a, b) => {
        const orderState: Record<AlertState, number> = {
          NEW: 0,
          IN_PROGRESS: 1,
          RESOLVED: 2,
        };
        const orderType = { FIRE: 0, CRITICAL_FILL: 1, LOW_BATTERY: 2 };
        if (orderState[a.state] !== orderState[b.state]) {
          return orderState[a.state] - orderState[b.state];
        }
        return orderType[a.type] - orderType[b.type];
      })
      .filter((a) => {
        if (filterState !== 'ALL' && a.state !== filterState) return false;
        if (
          q &&
          !a.binId.toLowerCase().includes(q) &&
          !a.title.toLowerCase().includes(q) &&
          !a.detail.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      });
  }, [alerts, filterState, searchQuery]);

  const availableDrivers = drivers.filter((d) => d.status !== 'Hors service');

  const handleConfirmAssign = (alertId: string) => {
    onAssignAlert(alertId, selectedDriver);
    setAssigningAlertId(null);
  };

  return (
    <main className="flex-1 p-4 lg:p-6 flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl font-bold text-light-on-surface dark:text-dark-on-surface tracking-tight">
            Centre d’alertes temps réel
          </h1>
          <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
            Priorité automatique : incendie, seuil critique (≥ 80 %) et batterie ESP32 faible.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFilterState(filterState === 'NEW' ? 'ALL' : 'NEW')}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold tabular-nums transition-all ${
              filterState === 'NEW'
                ? 'bg-critical-red text-on-critical-red'
                : 'bg-critical-container text-on-critical-container'
            }`}
          >
            {counts.newCount} Nouvelles
          </button>
          <button
            type="button"
            onClick={() =>
              setFilterState(filterState === 'IN_PROGRESS' ? 'ALL' : 'IN_PROGRESS')
            }
            className={`px-3 py-1.5 rounded-full text-xs font-semibold tabular-nums transition-all ${
              filterState === 'IN_PROGRESS'
                ? 'bg-warning-yellow text-on-warning-yellow'
                : 'bg-warning-container text-on-warning-container'
            }`}
          >
            {counts.inProgressCount} En cours
          </button>
          <button
            type="button"
            onClick={() =>
              setFilterState(filterState === 'RESOLVED' ? 'ALL' : 'RESOLVED')
            }
            className={`px-3 py-1.5 rounded-full text-xs font-semibold tabular-nums transition-all ${
              filterState === 'RESOLVED'
                ? 'bg-eco-green text-on-eco-green'
                : 'bg-eco-green-container text-on-eco-green-container'
            }`}
          >
            {resolvedTodayCount} Résolues aujourd’hui
          </button>
        </div>
      </div>

      {/* Alerts Feed */}
      <section aria-label="Liste des alertes" className="flex flex-col gap-3">
        {filteredAlerts.map((alert) => {
          const isFire = alert.type === 'FIRE' && alert.state !== 'RESOLVED';
          const isResolved = alert.state === 'RESOLVED';

          return (
            <article
              key={alert.id}
              className={`rounded-xl p-4 lg:p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm transition-colors ${
                isFire
                  ? 'bg-light-surface-container dark:bg-dark-surface-container border-2 border-critical-red'
                  : isResolved
                  ? 'bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant'
                  : 'bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant'
              }`}
            >
              <div className="flex items-start gap-3.5 min-w-0 flex-1">
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                    isResolved
                      ? 'bg-eco-green-container text-on-eco-green-container'
                      : alert.type === 'FIRE'
                      ? 'bg-critical-red text-on-critical-red'
                      : alert.type === 'CRITICAL_FILL'
                      ? 'bg-critical-container text-on-critical-container'
                      : 'bg-warning-container text-on-warning-container'
                  }`}
                >
                  {isResolved ? (
                    <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
                  ) : alert.type === 'FIRE' ? (
                    <Flame className="w-6 h-6" aria-hidden="true" />
                  ) : alert.type === 'CRITICAL_FILL' ? (
                    <AlertOctagon className="w-6 h-6" aria-hidden="true" />
                  ) : (
                    <BatteryWarning className="w-6 h-6" aria-hidden="true" />
                  )}
                </div>

                <div className="flex flex-col gap-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                      {alert.binId}
                    </span>
                    {!isResolved && alert.type === 'FIRE' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-critical-red text-on-critical-red text-xs font-semibold">
                        <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                        Incendie prioritaire
                      </span>
                    )}
                    {!isResolved && alert.type === 'CRITICAL_FILL' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-critical-container text-on-critical-container text-xs font-semibold">
                        <AlertOctagon className="w-3.5 h-3.5" aria-hidden="true" />
                        Bac plein ≥ 80 %
                      </span>
                    )}
                    {!isResolved && alert.type === 'LOW_BATTERY' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-warning-container text-on-warning-container text-xs font-semibold">
                        <BatteryWarning className="w-3.5 h-3.5" aria-hidden="true" />
                        Batterie faible
                      </span>
                    )}
                    {alert.state === 'NEW' && (
                      <span className="px-2.5 py-0.5 rounded-full bg-critical-container text-on-critical-container text-xs font-semibold">
                        Nouvelle
                      </span>
                    )}
                    {alert.state === 'IN_PROGRESS' && (
                      <span className="px-2.5 py-0.5 rounded-full bg-warning-container text-on-warning-container text-xs font-semibold">
                        En cours • {alert.assignedDriverName}
                      </span>
                    )}
                    {isResolved && (
                      <span className="px-2.5 py-0.5 rounded-full bg-eco-green-container text-on-eco-green-container text-xs font-semibold">
                        Résolue
                      </span>
                    )}
                  </div>
                  <p className="font-semibold text-base text-light-on-surface dark:text-dark-on-surface">
                    {alert.title}
                  </p>
                  <p className="text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    Horodatage : {alert.timestamp} · Temps de réaction : {alert.reactionTime}
                  </p>
                </div>
              </div>

              {!isResolved && (
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {assigningAlertId === alert.id ? (
                    <div className="flex items-center gap-2">
                      <select
                        value={selectedDriver}
                        onChange={(e) => setSelectedDriver(e.target.value)}
                        aria-label="Choisir un chauffeur"
                        className="px-3 py-2 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline dark:border-dark-outline text-xs font-semibold"
                      >
                        {availableDrivers.map((d) => (
                          <option key={d.id} value={d.name}>
                            {d.name} ({d.truckId})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => handleConfirmAssign(alert.id)}
                        className="min-h-[40px] px-3 rounded-xl bg-light-primary text-light-on-primary text-xs font-semibold whitespace-nowrap"
                      >
                        Confirmer
                      </button>
                      <button
                        type="button"
                        onClick={() => setAssigningAlertId(null)}
                        className="min-h-[40px] px-3 rounded-xl border border-light-outline dark:border-dark-outline text-xs font-semibold"
                      >
                        Annuler
                      </button>
                    </div>
                  ) : alert.state === 'NEW' ? (
                    <button
                      type="button"
                      onClick={() => setAssigningAlertId(alert.id)}
                      className={`inline-flex items-center gap-2 min-h-[46px] px-4 rounded-xl text-sm font-semibold hover:opacity-95 whitespace-nowrap ${
                        alert.type === 'FIRE'
                          ? 'bg-critical-red text-on-critical-red'
                          : 'bg-light-primary text-light-on-primary'
                      }`}
                    >
                      {alert.type === 'LOW_BATTERY' ? (
                        <Wrench className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Truck className="w-4 h-4" aria-hidden="true" />
                      )}
                      <span>Assigner à un chauffeur</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onResolveAlert(alert.id)}
                      className="inline-flex items-center gap-2 min-h-[46px] px-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline dark:border-dark-outline text-sm font-semibold text-light-on-surface dark:text-dark-on-surface hover:border-eco-green whitespace-nowrap"
                    >
                      <Check className="w-4 h-4" aria-hidden="true" />
                      <span>Marquer résolue</span>
                    </button>
                  )}
                </div>
              )}
            </article>
          );
        })}

        {filteredAlerts.length === 0 && (
          <div className="bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-8 text-center">
            <p className="font-semibold text-base">Aucune alerte dans cette vue</p>
            <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
              Modifiez le filtre pour afficher toutes les alertes du réseau.
            </p>
          </div>
        )}
      </section>
    </main>
  );
};
