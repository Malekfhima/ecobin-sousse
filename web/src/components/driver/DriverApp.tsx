import { useState } from 'react';
import { ClipboardList, Flag, Flame, Home, KeyRound, ListChecks, Loader2, LogOut, Navigation, type LucideIcon } from 'lucide-react';
import { useAppData } from '../../hooks/useAppData';
import type { Bin, DriverScreen, User } from '../../types';
import { Button, EmptyState, FormError, IconButton, useRun } from '../ui';
import { ChangePasswordModal } from '../ui/ChangePasswordModal';
import { DriverFireAlert } from './DriverFireAlert';
import { DriverHome } from './DriverHome';
import { DriverNavigation } from './DriverNavigation';
import { DriverOrderedList } from './DriverOrderedList';
import { DriverSummary } from './DriverSummary';

const NAV: Array<{ id: DriverScreen; label: string; icon: LucideIcon }> = [
  { id: 'home', label: 'Accueil', icon: Home },
  { id: 'list', label: 'Liste', icon: ListChecks },
  { id: 'navigation', label: 'Naviguer', icon: Navigation },
  { id: 'summary', label: 'Bilan', icon: Flag },
];

export function DriverApp({ user, onLogout }: { user: User; onLogout: () => void }) {
  const { bins, alerts, myRoute: route, loading, error, online, actions } = useAppData(user);
  const run = useRun();
  const [screen, setScreen] = useState<DriverScreen>('home');
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [collecting, setCollecting] = useState<string | null>(null);

  const fireAlert = alerts.find((a) => a.type === 'FIRE' && a.state !== 'RESOLVED');
  const fireBin = bins.find((b) => b.id === fireAlert?.binId);
  const stops = (route?.stops ?? []).flatMap((stop) => {
    const bin = bins.find((b) => b.id === stop.binId);
    return bin ? [{ ...stop, bin }] : [];
  });

  const collect = async (bin: Bin) => {
    if (!route) return;
    setCollecting(bin.id);
    const last = stops.filter((s) => !s.collected).length === 1;
    const ok = await run(actions.collectStop(route.id, bin.id), `${bin.id} collecté.`);
    setCollecting(null);
    if (ok && last) setScreen('summary');
  };

  const body = () => {
    if (loading) {
      return (
        <div role="status" aria-label="Chargement" className="flex-1 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" aria-hidden />
        </div>
      );
    }
    if (screen === 'fire-alert' && fireAlert && fireBin) {
      return (
        <DriverFireAlert
          alert={fireAlert}
          bin={fireBin}
          onAcknowledge={() => run(actions.acknowledgeAlert(fireAlert.id), 'La municipalité est informée.')}
          onBack={() => setScreen('home')}
        />
      );
    }
    if (screen === 'home' || screen === 'fire-alert' || !route) {
      return (
        <DriverHome
          user={user}
          route={route}
          stops={stops}
          online={online}
          fireBin={fireBin}
          onNavigate={setScreen}
          onStart={async () => {
            if (route && (route.status !== 'PLANNED' || (await run(actions.startRoute(route.id), 'Bonne tournée !')))) setScreen('list');
          }}
          onReportIssue={actions.reportTruckIssue}
          noRoute={
            <EmptyState icon={ClipboardList} title="Aucune tournée aujourd’hui" text="Votre prochaine tournée s’affichera ici dès que la municipalité l’enverra." />
          }
        />
      );
    }
    if (screen === 'list') {
      return <DriverOrderedList route={route} stops={stops} collecting={collecting} onCollect={collect} onNavigate={setScreen} />;
    }
    if (screen === 'navigation') {
      return <DriverNavigation route={route} stops={stops} collecting={collecting} onCollect={collect} onNavigate={setScreen} />;
    }
    return (
      <DriverSummary
        route={route}
        onFinish={() => run(actions.finishRoute(route.id), 'Tournée terminée.')}
        onNavigate={setScreen}
      />
    );
  };

  return (
    <div className="min-h-dvh bg-surface-container-low flex flex-col items-center sm:py-6">
      <div className="relative w-full sm:max-w-[430px] flex-1 flex flex-col bg-surface sm:rounded-3xl sm:border sm:border-outline sm:shadow-xl sm:overflow-clip">
        <div className="px-3 py-2 flex items-center gap-2 bg-navy text-on-navy">
          <span className="flex-1 text-xs font-semibold truncate">EcoSousse · Chauffeur</span>
          {fireBin && screen !== 'fire-alert' && (
            <Button size="sm" variant="danger" icon={Flame} onClick={() => setScreen('fire-alert')}>Incendie</Button>
          )}
          <IconButton icon={KeyRound} label="Changer le mot de passe" onClick={() => setPasswordOpen(true)} className="bg-navy-raised! border-navy-line! text-on-navy!" />
          <IconButton icon={LogOut} label="Déconnexion" onClick={onLogout} className="bg-navy-raised! border-navy-line! text-on-navy!" />
        </div>
        {error && <div className="p-3"><FormError>{error}</FormError></div>}
        {body()}
        {screen !== 'fire-alert' && route && (
          <nav aria-label="Navigation chauffeur" className="sticky bottom-0 z-20 bg-surface-container border-t border-outline-variant px-2 py-1.5 grid grid-cols-4 gap-1">
            {NAV.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                aria-current={screen === id ? 'page' : undefined}
                onClick={() => setScreen(id)}
                className={`flex flex-col items-center justify-center min-h-12 rounded-xl ${screen === id ? 'text-primary bg-surface-container-low' : 'text-on-surface-variant'}`}
              >
                <Icon className="w-5 h-5" aria-hidden />
                <span className="text-[11px] font-semibold mt-0.5">{label}</span>
              </button>
            ))}
          </nav>
        )}
      </div>
      {passwordOpen && <ChangePasswordModal onClose={() => setPasswordOpen(false)} />}
    </div>
  );
}
