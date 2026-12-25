import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3, BellRing, Box, BrainCircuit, Loader2, Map, MessageSquareWarning, Route, Trash2, Truck,
} from 'lucide-react';
import { useAppData } from '@/hooks/useAppData';
import { useHashRoute } from '@/hooks/useHashRoute';
import type { AdminRoute, User } from '@/types';
import { AppShell } from '@/components/layout/AppShell';
import type { NavItem } from '@/components/layout/nav';
import { Button, FormError } from '@/components/ui';
import { AdminAiView } from '@/features/admin/pages/AdminAiView';
import { AdminAlertsCenter } from '@/features/admin/pages/AdminAlertsCenter';
import { AdminBinsManager } from '@/features/admin/pages/AdminBinsManager';
import { AdminCitizenReports } from '@/features/admin/pages/AdminCitizenReports';
import { AdminFleetManager } from '@/features/admin/pages/AdminFleetManager';
import { AdminKpisView } from '@/features/admin/pages/AdminKpisView';
import { AdminMapDashboard } from '@/features/admin/pages/AdminMapDashboard';
import { AdminRouteOptimizer } from '@/features/admin/pages/AdminRouteOptimizer';
import { AdminTwinView } from '@/features/admin/pages/AdminTwinView';

const NAV: Array<NavItem<AdminRoute>> = [
  { id: 'map', label: 'Carte des bacs', icon: Map, search: 'Rechercher un bac (ex: BIN-014) ou quartier...' },
  { id: 'twin', label: 'Jumeau 3D', icon: Box, search: 'Rechercher un bac ou quartier...' },
  { id: 'alerts', label: "Centre d'alertes", icon: BellRing, search: 'Rechercher une alerte ou un bac...' },
  { id: 'ai', label: 'Analyse IA', icon: BrainCircuit, search: 'Rechercher un bac ou quartier...' },
  { id: 'routes', label: 'Tournées', icon: Route, search: 'Rechercher un bac éligible ou quartier...' },
  { id: 'bins', label: 'Gestion des bacs', icon: Trash2, search: 'Filtrer par ID, adresse ou type de déchet...' },
  { id: 'fleet', label: 'Chauffeurs & camions', icon: Truck, search: 'Rechercher un chauffeur ou un camion...' },
  { id: 'reports', label: 'Signalements', icon: MessageSquareWarning, search: 'Rechercher un numéro de suivi (TRK-...)...' },
  { id: 'kpis', label: 'Indicateurs', icon: BarChart3 },
];
const ROUTES = NAV.map((item) => item.id);

interface AdminAppProps {
  user: User;
  theme: { dark: boolean; toggle: () => void };
  onLogout: () => void;
}

export function AdminApp({ user, theme, onLogout }: AdminAppProps) {
  const data = useAppData(user);
  const { bins, alerts, drivers, trucks, reports, routes, truckIssues, predictions, anomalies, actions } = data;
  const [route, navigate] = useHashRoute(ROUTES, 'map');
  const [search, setSearch] = useState('');
  /** Bacs ajoutes a la main depuis la carte, en plus des bacs pleins ou en feu. */
  const [extraBinIds, setExtraBinIds] = useState<string[]>([]);

  useEffect(() => setSearch(''), [route]);
  const addToRoute = (id: string) => setExtraBinIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  const activeAlerts = useMemo(() => alerts.filter((a) => a.state !== 'RESOLVED').length, [alerts]);

  return (
    <AppShell
      user={user}
      tagline="Smart City IoT"
      affiliation="Municipalité de Sousse"
      items={NAV}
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
    </AppShell>
  );
}
