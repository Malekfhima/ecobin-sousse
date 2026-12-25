import { useState } from 'react';
import { ArrowLeft, Flame, Navigation, Siren } from 'lucide-react';
import { formatDateTime, formatDelta, formatNumber } from '@/lib/format';
import type { AlertItem, Bin } from '@/types';
import { Button } from '@/components/ui';
import { googleMapsUrl } from '@/features/driver/components/shared';

interface DriverFireAlertProps {
  alert: AlertItem;
  bin: Bin;
  onAcknowledge: () => Promise<unknown>;
  onBack: () => void;
}

export function DriverFireAlert({ alert, bin, onAcknowledge, onBack }: DriverFireAlertProps) {
  const [busy, setBusy] = useState(false);
  return (
    <section aria-label="Alerte incendie" className="w-full max-w-2xl mx-auto flex-1 lg:flex-none rounded-2xl bg-critical-red text-on-critical-red p-6 flex flex-col justify-between gap-6">
      <div className="flex items-center justify-between gap-2">
        <button type="button" onClick={onBack} aria-label="Retour" className="w-11 h-11 rounded-full bg-white/20 flex items-center justify-center">
          <ArrowLeft className="w-5 h-5" aria-hidden />
        </button>
        <span className="inline-flex items-center gap-1.5 text-sm font-bold"><Siren className="w-5 h-5" aria-hidden /> Urgence</span>
        <span className="text-xs font-semibold tabular-nums">{formatDateTime(alert.createdAt)}</span>
      </div>

      <div className="flex flex-col items-center text-center gap-4">
        <span className="w-24 h-24 rounded-full bg-white text-critical-red flex items-center justify-center shadow-lg">
          <Flame className="w-12 h-12" aria-hidden />
        </span>
        <h1 className="font-headline text-3xl font-bold">Incendie détecté</h1>
        <p><span className="block font-mono text-xl font-bold">{bin.id}</span>{bin.address}</p>
        <dl className="w-full bg-surface-container text-on-surface rounded-2xl p-4 grid grid-cols-2 gap-3 text-left">
          <div><dt className="text-xs text-on-surface-variant">Température</dt><dd className="font-headline text-lg font-bold">{formatNumber(bin.temp, 1, '°C')}</dd></div>
          <div><dt className="text-xs text-on-surface-variant">Évolution</dt><dd className="font-headline text-lg font-bold">{formatDelta(bin.tempDelta)}</dd></div>
        </dl>
        <p className="text-sm">En cas de flammes, gardez vos distances et appelez la protection civile : <a href="tel:198" className="font-bold underline">198</a>.</p>
      </div>

      <div className="flex flex-col gap-3">
        {alert.state === 'NEW' ? (
          <Button
            size="lg"
            variant="secondary"
            icon={Navigation}
            loading={busy}
            onClick={async () => {
              setBusy(true);
              await onAcknowledge();
              setBusy(false);
            }}
          >
            J’y vais
          </Button>
        ) : (
          <>
            <p className="text-center text-sm font-semibold">Prise en charge{alert.driverName && ` par ${alert.driverName}`}</p>
            <a href={googleMapsUrl(bin)} target="_blank" rel="noreferrer" className="min-h-14 rounded-2xl bg-surface-container text-on-surface font-semibold inline-flex items-center justify-center gap-2">
              <Navigation className="w-5 h-5" aria-hidden /> Ouvrir l’itinéraire
            </a>
          </>
        )}
      </div>
    </section>
  );
}
