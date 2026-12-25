import { useEffect, useState } from 'react';
import { BellRing, ClipboardList, Flag, History, Home, ListChecks, Loader2, Navigation } from 'lucide-react';
import { useAppData } from '@/hooks/useAppData';
import { useHashRoute } from '@/hooks/useHashRoute';
import type { Bin, DriverScreen, User } from '@/types';
import { AppShell } from '@/components/layout/AppShell';
import type { NavItem } from '@/components/layout/nav';
import { Button, Card, EmptyState, FormError, useRun } from '@/components/ui';
import { DriverAlerts } from '@/features/driver/pages/DriverAlerts';
import { DriverFireAlert } from '@/features/driver/pages/DriverFireAlert';
import { DriverHistory } from '@/features/driver/pages/DriverHistory';
import { DriverHome } from '@/features/driver/pages/DriverHome';
import { DriverNavigation } from '@/features/driver/pages/DriverNavigation';
import { DriverOrderedList } from '@/features/driver/pages/DriverOrderedList';
import { DriverSummary } from '@/features/driver/pages/DriverSummary';

const NAV: Array<NavItem<DriverScreen>> = [
  { id: 'home', label: 'Ma tournée', short: 'Tournée', icon: Home },
  { id: 'list', label: 'Bacs à collecter', short: 'Bacs', icon: ListChecks, search: 'Rechercher un bac ou une adresse...' },
  { id: 'navigation', label: 'Navigation', short: 'Naviguer', icon: Navigation },
  { id: 'alerts', label: 'Alertes', short: 'Alertes', icon: BellRing, search: 'Rechercher une alerte ou un bac...' },
  { id: 'summary', label: 'Bilan du jour', icon: Flag },
  { id: 'history', label: 'Mes tournées', icon: History, search: 'Rechercher une tournée ou un camion...' },
];
/** La fiche d'un incendie n'a rien a rechercher. */
const NAV_WITHOUT_SEARCH = NAV.map((item) => ({ ...item, search: undefined }));
const SCREENS: DriverScreen[] = [...NAV.map((item) => item.id), 'fire-alert'];

interface DriverAppProps {
  user: User;
  theme: { dark: boolean; toggle: () => void };
  onLogout: () => void;
}

export function DriverApp({ user, theme, onLogout }: DriverAppProps) {
  const { bins, alerts, routes, myRoute: route, loading, error, online, actions } = useAppData(user);
  const run = useRun();
  const [screen, navigate] = useHashRoute(SCREENS, 'home');
  const [search, setSearch] = useState('');
  const [collecting, setCollecting] = useState<string | null>(null);
  const [stopId, setStopId] = useState<string | null>(null);
  const [fireId, setFireId] = useState<string | null>(null);
  useEffect(() => setSearch(''), [screen]);

  const stops = (route?.stops ?? []).flatMap((stop) => {
    const bin = bins.find((b) => b.id === stop.binId);
    return bin ? [{ ...stop, bin }] : [];
  });
  const open = alerts.filter((a) => a.state !== 'RESOLVED');
  const myAlerts = open.filter((a) => a.type === 'FIRE' || (a.type === 'FULL' && stops.some((s) => s.binId === a.binId && !s.collected)));
  const fires = open.filter((a) => a.type === 'FIRE');
  const fireAlert = fires.find((a) => a.id === fireId) ?? fires[0];
  const fireBin = bins.find((b) => b.id === fireAlert?.binId);

  const goToStop = (binId: string) => {
    setStopId(binId);
    navigate('navigation');
  };
  const acknowledge = (id: string) => run(actions.acknowledgeAlert(id), 'La municipalité est informée.');
  const collect = async (bin: Bin) => {
    if (!route) return;
    setCollecting(bin.id);
    const last = stops.filter((s) => !s.collected).length === 1;
    const ok = await run(actions.collectStop(route.id, bin.id), `${bin.id} collecté.`);
    setCollecting(null);
    if (!ok) return;
    setStopId(null);
    if (last) navigate('summary');
  };

  const body = () => {
    if (screen === 'alerts' || (screen === 'fire-alert' && !(fireAlert && fireBin))) {
      return (
        <DriverAlerts
          alerts={myAlerts}
          search={search}
          onAcknowledge={acknowledge}
          onSelectStop={goToStop}
          onOpenFire={(id) => {
            setFireId(id);
            navigate('fire-alert');
          }}
        />
      );
    }
    if (screen === 'fire-alert') {
      return (
        <DriverFireAlert alert={fireAlert!} bin={fireBin!} onAcknowledge={() => acknowledge(fireAlert!.id)} onBack={() => navigate('alerts')} />
      );
    }
    if (screen === 'history') return <DriverHistory routes={routes} search={search} />;
    if (screen === 'home') {
      return (
        <DriverHome
          user={user}
          route={route}
          stops={stops}
          bins={bins}
          fireBin={fireBin}
          onNavigate={navigate}
          onSelectStop={goToStop}
          onStart={async () => {
            if (route && (route.status !== 'PLANNED' || (await run(actions.startRoute(route.id), 'Bonne tournée !')))) navigate('list');
          }}
          onReportIssue={actions.reportTruckIssue}
        />
      );
    }
    if (!route) {
      return (
        <Card>
          <EmptyState icon={ClipboardList} title="Aucune tournée aujourd’hui" text="Votre prochaine tournée s’affichera ici dès que la municipalité l’enverra." />
        </Card>
      );
    }
    if (screen === 'list') {
      return <DriverOrderedList route={route} stops={stops} search={search} collecting={collecting} onCollect={collect} onSelectStop={goToStop} onNavigate={navigate} />;
    }
    if (screen === 'navigation') {
      return <DriverNavigation route={route} stops={stops} selectedId={stopId} collecting={collecting} onSelectStop={setStopId} onCollect={collect} onNavigate={navigate} />;
    }
    return <DriverSummary route={route} onFinish={() => run(actions.finishRoute(route.id), 'Tournée terminée.')} onNavigate={navigate} />;
  };

  return (
    <AppShell<DriverScreen>
      user={user}
      tagline="Espace chauffeur"
      affiliation={route ? `Camion ${route.truckCode}` : 'Chauffeur'}
      items={screen === 'fire-alert' ? NAV_WITHOUT_SEARCH : NAV}
      online={online}
      theme={theme}
      activeRoute={screen === 'fire-alert' ? 'alerts' : screen}
      onNavigate={navigate}
      activeAlertsCount={myAlerts.length}
      searchQuery={search}
      onSearchChange={setSearch}
      onLogout={onLogout}
    >
      {error && (
        <div className="px-4 lg:px-6 pt-4 flex flex-wrap items-center gap-3">
          <FormError>{error}</FormError>
          <Button variant="secondary" onClick={actions.reload}>Réessayer</Button>
        </div>
      )}
      {loading ? (
        <div role="status" aria-label="Chargement des données" className="flex-1 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" aria-hidden />
        </div>
      ) : (
        <main className="flex-1 p-4 lg:p-6 flex flex-col gap-5 min-w-0">{body()}</main>
      )}
    </AppShell>
  );
}
