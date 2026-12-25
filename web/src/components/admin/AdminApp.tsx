import { useEffect, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useAppData } from '../../hooks/useAppData';
import type { AdminRoute, User } from '../../types';
import { Button, FormError } from '../ui';
import { AdminAiView } from './AdminAiView';
import { AdminAlertsCenter } from './AdminAlertsCenter';
import { AdminBinsManager } from './AdminBinsManager';
import { AdminCitizenReports } from './AdminCitizenReports';
import { AdminFleetManager } from './AdminFleetManager';
import { AdminKpisView } from './AdminKpisView';
import { AdminMapDashboard } from './AdminMapDashboard';
import { AdminRouteOptimizer } from './AdminRouteOptimizer';
import { AdminShell } from './AdminShell';
import { AdminTwinView } from './AdminTwinView';

const ROUTES: AdminRoute[] = ['map', 'alerts', 'routes', 'bins', 'fleet', 'reports', 'kpis', 'ai', 'twin'];

/** L'ecran courant est dans l'URL (#/alerts) : rechargement et bouton « retour » fonctionnent. */
function useAdminRoute(): [AdminRoute, (route: AdminRoute) => void] {
  const read = () => ROUTES.find((r) => `#/${r}` === window.location.hash) ?? 'map';
  const [route, setRoute] = useState<AdminRoute>(read);
  useEffect(() => {
    const onChange = () => setRoute(read());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return [route, (next) => { window.location.hash = `/${next}`; }];
}

interface AdminAppProps {
  user: User;
  theme: { dark: boolean; toggle: () => void };
  onLogout: () => void;
}

export function AdminApp({ user, theme, onLogout }: AdminAppProps) {
  const data = useAppData(user);
  const { bins, alerts, drivers, trucks, reports, routes, truckIssues, predictions, anomalies, actions } = data;
  const [route, navigate] = useAdminRoute();
  const [search, setSearch] = useState('');
  /** Bacs ajoutes a la main depuis la carte, en plus des bacs pleins ou en feu. */
  const [extraBinIds, setExtraBinIds] = useState<string[]>([]);

  useEffect(() => setSearch(''), [route]);
  const addToRoute = (id: string) => setExtraBinIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  const activeAlerts = useMemo(() => alerts.filter((a) => a.state !== 'RESOLVED').length, [alerts]);

  return (
    <AdminShell
      user={user}
      online={data.online}
      theme={theme}
      activeRoute={route}
      onNavigate={navigate}
      activeAlertsCount={activeAlerts}
      searchQuery={search}
      onSearchChange={setSearch}
      onLogout={onLogout}
    >
      {data.error && (
        <div className="px-4 lg:px-6 pt-4 flex flex-wrap items-center gap-3">
          <FormError>{data.error}</FormError>
          <Button variant="secondary" onClick={actions.reload}>Réessayer</Button>
        </div>
      )}
      {data.loading ? (
        <div role="status" aria-label="Chargement des données" className="flex-1 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" aria-hidden />
        </div>
      ) : (
        <main className="flex-1 p-4 lg:p-6 flex flex-col gap-5 min-w-0">
          {route === 'map' && (
            <AdminMapDashboard
              bins={bins}
              search={search}
              extraBinIds={extraBinIds}
              predictions={predictions}
              dark={theme.dark}
              onAddToRoute={addToRoute}
              onNavigate={navigate}
            />
          )}
          {route === 'twin' && (
            <AdminTwinView
              bins={bins}
              routes={routes}
              predictions={predictions}
              search={search}
              dark={theme.dark}
              extraBinIds={extraBinIds}
              onAddToRoute={addToRoute}
              onNavigate={navigate}
            />
          )}
          {route === 'ai' && (
            <AdminAiView
              bins={bins}
              predictions={predictions}
              anomalies={anomalies}
              search={search}
              extraBinIds={extraBinIds}
              onAddToRoute={addToRoute}
              onNavigate={navigate}
              actions={actions}
            />
          )}
          {route === 'alerts' && <AdminAlertsCenter alerts={alerts} drivers={drivers} search={search} actions={actions} />}
          {route === 'routes' && (
            <AdminRouteOptimizer
              bins={bins}
              drivers={drivers}
              trucks={trucks}
              routes={routes}
              search={search}
              extraBinIds={extraBinIds}
              onSent={() => setExtraBinIds([])}
              onNavigate={navigate}
              actions={actions}
            />
          )}
          {route === 'bins' && <AdminBinsManager bins={bins} search={search} actions={actions} />}
          {route === 'fleet' && <AdminFleetManager drivers={drivers} trucks={trucks} search={search} actions={actions} />}
          {route === 'reports' && (
            <AdminCitizenReports reports={reports} truckIssues={truckIssues} search={search} actions={actions} />
          )}
          {route === 'kpis' && <AdminKpisView bins={bins} />}
        </main>
      )}
    </AdminShell>
  );
}
