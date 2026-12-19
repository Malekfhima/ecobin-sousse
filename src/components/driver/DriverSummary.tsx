import React from 'react';
import { CheckCircle2, Home } from 'lucide-react';
import { CollectionRoute, DriverRoute } from '../../types';

interface DriverSummaryProps {
  route: CollectionRoute;
  totalBinsCount: number;
  onNavigate: (r: DriverRoute) => void;
}

export const DriverSummary: React.FC<DriverSummaryProps> = ({
  route,
  totalBinsCount,
  onNavigate,
}) => {
  const collectedCount = route.stops.filter((s) => s.collected).length;
  const totalStops = route.stops.length;
  const avoided = Math.max(0, totalBinsCount - totalStops);
  const completed = collectedCount === totalStops && totalStops > 0;

  return (
    <div className="flex flex-col flex-1 bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
      <header className="bg-navy-sidebar text-on-navy-sidebar px-4 py-3 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-medium text-dark-on-surface-variant truncate">
            Tournée {route.id} • Camion {route.truckId}
          </p>
          <h1 className="font-headline text-lg font-semibold text-on-navy-sidebar">
            Fin de tournée
          </h1>
        </div>
        <span
          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold shrink-0 ${
            completed
              ? 'bg-eco-green-container text-on-eco-green-container'
              : 'bg-warning-container text-on-warning-container'
          }`}
        >
          {completed ? 'Terminée' : 'En cours'}
        </span>
      </header>

      <main className="flex-1 p-5 flex flex-col items-center justify-center gap-6 pb-24">
        <div className="w-20 h-20 rounded-full bg-eco-green-container text-on-eco-green-container flex items-center justify-center">
          <CheckCircle2 className="w-10 h-10" aria-hidden="true" />
        </div>

        <div className="text-center flex flex-col gap-1">
          <h2 className="font-headline text-xl font-bold">
            {completed
              ? 'Tournée terminée avec succès'
              : 'Bilan intermédiaire de la tournée'}
          </h2>
          <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {completed
              ? 'Tous les bacs prioritaires de Sousse ont été collectés et synchronisés.'
              : `${collectedCount} bac(s) collecté(s) sur ${totalStops} dans l’itinéraire assigné.`}
          </p>
        </div>

        <div className="w-full grid grid-cols-2 gap-3">
          <article className="bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-4 text-center">
            <p className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
              Bacs collectés
            </p>
            <p className="font-headline text-2xl font-bold text-light-primary dark:text-dark-primary tabular-nums">
              {collectedCount} / {totalStops}
            </p>
          </article>
          <article className="bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-4 text-center">
            <p className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
              Distance parcourue
            </p>
            <p className="font-headline text-2xl font-bold tabular-nums">
              {route.distanceKm.toFixed(1).replace('.', ',')} km
            </p>
          </article>
          <article className="bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-4 text-center">
            <p className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
              Durée totale
            </p>
            <p className="font-headline text-2xl font-bold tabular-nums">
              {route.durationMin} min
            </p>
          </article>
          <article className="bg-eco-green-container border border-eco-green rounded-2xl p-4 text-center">
            <p className="text-xs font-medium text-on-eco-green-container mb-1">
              Bacs vides évités
            </p>
            <p className="font-headline text-2xl font-bold text-on-eco-green-container tabular-nums">
              {avoided}
            </p>
          </article>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="w-full inline-flex items-center justify-center gap-2 min-h-[56px] px-6 rounded-2xl bg-light-primary text-light-on-primary text-sm font-semibold hover:opacity-95"
        >
          <Home className="w-5 h-5" aria-hidden="true" />
          <span>Retour à l’accueil</span>
        </button>
      </main>
    </div>
  );
};
