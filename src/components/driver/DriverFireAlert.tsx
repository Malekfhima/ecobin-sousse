import React from 'react';
import { ArrowLeft, CheckCircle2, Flame, Navigation, Siren } from 'lucide-react';
import { Bin } from '../../types';

interface DriverFireAlertProps {
  fireBin?: Bin;
  acknowledged: boolean;
  onAcknowledge: () => void;
  onGoNavigate: () => void;
  onBack: () => void;
}

export const DriverFireAlert: React.FC<DriverFireAlertProps> = ({
  fireBin,
  acknowledged,
  onAcknowledge,
  onGoNavigate,
  onBack,
}) => {
  const target = fireBin ?? {
    id: 'BIN-019',
    address: 'Médina Bab Bhar, Rue de France — Sousse',
    temp: 58.4,
    tempDelta: '+3,4 °C/min',
    lastSeen: '14:11',
  };

  return (
    <main className="min-h-[680px] flex-1 bg-critical-red text-on-critical-red p-6 flex flex-col justify-between gap-6">
      <header className="flex items-center justify-between gap-2 pt-2">
        <button
          type="button"
          onClick={onBack}
          aria-label="Retour à l'accueil"
          className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white shrink-0"
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
        </button>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-surface-container text-on-critical-container text-xs font-semibold">
          <Siren className="w-4 h-4" aria-hidden="true" />
          URGENCE PRIORITAIRE
        </span>
        <span className="font-mono text-xs font-semibold tabular-nums">
          {target.lastSeen}
        </span>
      </header>

      <section className="flex flex-col items-center text-center gap-5">
        <div className="w-24 h-24 rounded-full bg-light-surface-container text-critical-red flex items-center justify-center shadow-lg">
          <Flame className="w-12 h-12" aria-hidden="true" />
        </div>

        <div className="flex flex-col gap-1.5">
          <h1 className="font-headline text-3xl font-bold leading-tight">
            Alerte incendie détectée
          </h1>
          <p className="font-mono text-xl font-bold">{target.id}</p>
          <p className="text-base text-white/95">{target.address}</p>
        </div>

        <div className="w-full bg-light-surface-container text-light-on-surface rounded-2xl p-4 grid grid-cols-2 gap-3 text-left shadow-sm">
          <div>
            <p className="text-xs font-medium text-light-on-surface-variant">
              Température
            </p>
            <p className="font-headline text-xl font-bold text-on-critical-container tabular-nums">
              {target.temp.toFixed(1).replace('.', ',')} °C
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-light-on-surface-variant">
              Hausse rapide
            </p>
            <p className="font-headline text-xl font-bold text-on-critical-container tabular-nums">
              {target.tempDelta}
            </p>
          </div>
          <div className="col-span-2 pt-3 border-t border-light-outline-variant flex items-center justify-between">
            <span className="text-xs font-semibold text-light-on-surface-variant">
              Distance depuis votre camion
            </span>
            <span className="text-sm font-bold text-light-on-surface tabular-nums">
              1,2 km (4 min)
            </span>
          </div>
        </div>
      </section>

      <footer className="flex flex-col gap-3 pb-2">
        {acknowledged ? (
          <button
            type="button"
            onClick={onGoNavigate}
            className="w-full inline-flex items-center justify-center gap-2 min-h-[64px] px-6 rounded-2xl bg-light-surface-container text-light-primary shadow-lg font-headline text-lg font-bold"
          >
            <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
            <span>Prise en charge confirmée — Naviguer</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              onAcknowledge();
            }}
            className="w-full inline-flex items-center justify-center gap-2 min-h-[64px] px-6 rounded-2xl bg-light-surface-container text-on-critical-container shadow-lg font-headline text-lg font-bold hover:opacity-95"
          >
            <Navigation className="w-6 h-6" aria-hidden="true" />
            <span>J’y vais</span>
          </button>
        )}
        <p className="text-xs font-medium text-center text-white/90">
          La municipalité sera informée immédiatement de votre prise en charge.
        </p>
      </footer>
    </main>
  );
};
