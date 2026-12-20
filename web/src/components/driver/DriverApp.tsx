import React, { useState } from 'react';
import {
  Building2,
  Flag,
  Flame,
  Home,
  ListChecks,
  LogOut,
  Navigation,
} from 'lucide-react';
import { Bin, CollectionRoute, DriverRoute } from '../../types';
import { api } from '../../lib/api';
import { DriverFireAlert } from './DriverFireAlert';
import { DriverHome } from './DriverHome';
import { DriverNavigation } from './DriverNavigation';
import { DriverOrderedList } from './DriverOrderedList';
import { DriverSummary } from './DriverSummary';

interface DriverAppProps {
  bins: Bin[];
  route: CollectionRoute;
  fireAcknowledged: boolean;
  onStartRoute: () => void;
  onMarkCollected: (binId: string) => void;
  onAcknowledgeFire: () => void;
  onReportIssue: (msg: string) => void;
  onSwitchToAdmin: () => void;
  onLogout: () => void;
}

export const DriverApp: React.FC<DriverAppProps> = ({
  bins,
  route,
  fireAcknowledged,
  onStartRoute,
  onMarkCollected,
  onAcknowledgeFire,
  onReportIssue,
  onSwitchToAdmin,
  onLogout,
}) => {
  const [activeScreen, setActiveScreen] = useState<DriverRoute>('home');
  const [showPwd, setShowPwd] = useState(false);
  const [curPwd, setCurPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [pwdMsg, setPwdMsg] = useState<string | null>(null);
  const fireBin = bins.find((b) => b.status === 'FIRE');

  const navItems: Array<{
    id: DriverRoute;
    label: string;
    icon: React.FC<{ className?: string }>;
  }> = [
    { id: 'home', label: 'Accueil', icon: Home },
    { id: 'list', label: 'Liste', icon: ListChecks },
    { id: 'navigation', label: 'Naviguer', icon: Navigation },
    { id: 'summary', label: 'Bilan', icon: Flag },
  ];

  return (
    <div className="min-h-screen bg-light-surface-container-low dark:bg-[#080d1a] flex flex-col items-center">
      {/* Compact Desktop Switcher Bar */}
      <div className="w-full max-w-[430px] px-3 py-2.5 flex items-center justify-between gap-2 text-xs">
        <button
          type="button"
          onClick={onSwitchToAdmin}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-light-surface-container dark:bg-dark-surface-container border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface font-semibold hover:border-smart-accent whitespace-nowrap"
        >
          <Building2 className="w-3.5 h-3.5 text-light-primary dark:text-dark-primary" aria-hidden="true" />
          <span>Espace Admin</span>
        </button>

        <div className="flex items-center gap-1.5">
          {fireBin && activeScreen !== 'fire-alert' && (
            <button
              type="button"
              onClick={() => setActiveScreen('fire-alert')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-critical-red text-on-critical-red font-semibold whitespace-nowrap"
            >
              <Flame className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Alerte</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => { setShowPwd(true); setCurPwd(''); setNewPwd(''); setPwdMsg(null); }}
            aria-label="Changer le mot de passe"
            className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-light-surface-container dark:bg-dark-surface-container border border-light-outline dark:border-dark-outline text-light-on-surface-variant"
          >
            <span className="text-[10px] font-semibold">Mdp</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            aria-label="Déconnexion"
            className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-light-surface-container dark:bg-dark-surface-container border border-light-outline dark:border-dark-outline text-light-on-surface-variant"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Mobile App Frame (390px wide on desktop, full width on phone) */}
      <div className="relative w-full sm:max-w-[390px] flex-1 flex flex-col bg-light-surface dark:bg-dark-surface sm:rounded-3xl sm:border sm:border-light-outline dark:sm:border-dark-outline sm:shadow-xl overflow-hidden sm:mb-6">
        {activeScreen === 'home' && (
          <DriverHome
            route={route}
            bins={bins}
            fireBin={fireBin}
            onStartRoute={onStartRoute}
            onNavigate={setActiveScreen}
            onReportIssue={onReportIssue}
          />
        )}

        {activeScreen === 'list' && (
          <DriverOrderedList
            route={route}
            bins={bins}
            fireBin={fireBin}
            onMarkCollected={onMarkCollected}
            onNavigate={setActiveScreen}
          />
        )}

        {activeScreen === 'navigation' && (
          <DriverNavigation
            route={route}
            bins={bins}
            onMarkCollected={onMarkCollected}
          />
        )}

        {activeScreen === 'summary' && (
          <DriverSummary
            route={route}
            totalBinsCount={bins.length}
            onNavigate={setActiveScreen}
          />
        )}

        {activeScreen === 'fire-alert' && (
          <DriverFireAlert
            fireBin={fireBin}
            acknowledged={fireAcknowledged}
            onAcknowledge={onAcknowledgeFire}
            onGoNavigate={() => setActiveScreen('navigation')}
            onBack={() => setActiveScreen('home')}
          />
        )}

        {/* Fixed Bottom Driver Navigation Bar (hidden on full-screen fire takeover) */}
        {activeScreen !== 'fire-alert' && (
          <nav
            aria-label="Navigation chauffeur"
            className="fixed sm:sticky bottom-0 left-0 right-0 z-30 bg-light-surface-container/95 dark:bg-dark-surface-container/95 backdrop-blur-md border-t border-light-outline-variant dark:border-dark-outline-variant px-2 py-1.5 grid grid-cols-4 gap-1"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeScreen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveScreen(item.id)}
                  className={`flex flex-col items-center justify-center min-h-[48px] rounded-xl transition-colors ${
                    isActive
                      ? 'text-light-primary dark:text-dark-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  <Icon className="w-5 h-5" aria-hidden="true" />
                  <span className="text-[11px] font-semibold mt-0.5">{item.label}</span>
                </button>
              );
            })}
          </nav>
        )}
      </div>
      {showPwd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-sm bg-light-surface-container dark:bg-dark-surface-container rounded-xl p-6 shadow-xl">
            <h3 className="font-headline text-lg font-bold mb-3">Changer le mot de passe</h3>
            <input className="w-full rounded-xl border px-3 py-2 text-sm mb-2" type="password" placeholder="Mot de passe actuel" value={curPwd} onChange={(e) => setCurPwd(e.target.value)} />
            <input className="w-full rounded-xl border px-3 py-2 text-sm mb-2" type="password" placeholder="Nouveau mot de passe" value={newPwd} onChange={(e) => setNewPwd(e.target.value)} />
            {pwdMsg && <p className="text-xs mb-2">{pwdMsg}</p>}
            <div className="flex justify-end gap-2 mt-2">
              <button type="button" onClick={() => setShowPwd(false)} className="px-4 py-2 rounded-xl border text-sm font-semibold">Annuler</button>
              <button type="button" onClick={async () => {
                try {
                  await api.post('/api/v1/auth/change-password', { current_password: curPwd, new_password: newPwd });
                  setPwdMsg('Mot de passe modifié.');
                  setTimeout(() => setShowPwd(false), 800);
                } catch (e) {
                  setPwdMsg('Échec du changement de mot de passe.');
                }
              }} className="px-4 py-2 rounded-xl bg-light-primary text-light-on-primary text-sm font-semibold">Valider</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
