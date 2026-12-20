import React, { useMemo, useState } from 'react';
import { WEEKLY_FILL_HISTORY } from '../../data/seedData';
import { Bin } from '../../types';

interface AdminKpisViewProps {
  bins: Bin[];
}

export const AdminKpisView: React.FC<AdminKpisViewProps> = ({ bins }) => {
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);
  const [period, setPeriod] = useState<'Décembre 2026' | 'Novembre 2026'>('Décembre 2026');

  const distribution = useMemo(() => {
    const total = Math.max(1, bins.length);
    const ok = bins.filter((b) => b.status === 'OK').length;
    const warning = bins.filter((b) => b.status === 'WARNING').length;
    const critical = bins.filter((b) => b.status === 'CRITICAL').length;
    const fire = bins.filter((b) => b.status === 'FIRE').length;
    return [
      {
        label: 'Verts (< 50 %)',
        count: ok,
        pct: Math.round((ok / total) * 100),
        barClass: 'bg-eco-green',
      },
      {
        label: 'Jaunes (50-79 %)',
        count: warning,
        pct: Math.round((warning / total) * 100),
        barClass: 'bg-warning-yellow',
      },
      {
        label: 'Rouges (≥ 80 %)',
        count: critical,
        pct: Math.round((critical / total) * 100),
        barClass: 'bg-critical-red',
      },
      {
        label: 'Alerte incendie',
        count: fire,
        pct: Math.round((fire / total) * 100),
        barClass: 'bg-critical-red',
      },
    ];
  }, [bins]);

  const kpis =
    period === 'Décembre 2026'
      ? {
          avoidedPct: '74 %',
          avoidedDelta: '+18 % par rapport aux tournées fixes',
          kmSaved: '412 km',
          kmNote: 'Soit ~148 L de carburant économisés',
          fireTime: '2m 45s',
        }
      : {
          avoidedPct: '69 %',
          avoidedDelta: '+13 % par rapport aux tournées fixes',
          kmSaved: '368 km',
          kmNote: 'Soit ~132 L de carburant économisés',
          fireTime: '3m 10s',
        };

  return (
    <main className="flex-1 p-4 lg:p-6 flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl font-bold text-light-on-surface dark:text-dark-on-surface tracking-tight">
            Performance &amp; Indicateurs KPI
          </h1>
          <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
            Impact de la collecte intelligente sur les 30 derniers jours à Sousse
          </p>
        </div>

        <select
          value={period}
          onChange={(e) =>
            setPeriod(e.target.value as 'Décembre 2026' | 'Novembre 2026')
          }
          aria-label="Période d'analyse"
          className="px-3.5 py-2 rounded-xl bg-light-surface-container dark:bg-dark-surface-container border border-light-outline dark:border-dark-outline text-xs font-semibold"
        >
          <option value="Décembre 2026">Décembre 2026</option>
          <option value="Novembre 2026">Novembre 2026</option>
        </select>
      </div>

      {/* Top 3 KPI Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <article className="bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-5 shadow-sm">
          <p className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
            Bacs vides évités par tournée
          </p>
          <p className="font-headline text-4xl font-bold text-light-primary dark:text-dark-primary tabular-nums">
            {kpis.avoidedPct}
          </p>
          <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
            {kpis.avoidedDelta}
          </p>
        </article>
        <article className="bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-5 shadow-sm">
          <p className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
            Kilomètres économisés (mois)
          </p>
          <p className="font-headline text-4xl font-bold text-light-secondary dark:text-dark-secondary tabular-nums">
            {kpis.kmSaved}
          </p>
          <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
            {kpis.kmNote}
          </p>
        </article>
        <article className="bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-5 shadow-sm">
          <p className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
            Temps moyen réaction incendie
          </p>
          <p className="font-headline text-4xl font-bold text-on-critical-container dark:text-red-400 tabular-nums">
            {kpis.fireTime}
          </p>
          <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
            Objectif municipal : &lt; 5 min
          </p>
        </article>
      </section>

      {/* Charts Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Bar Chart: Fill History */}
        <div className="lg:col-span-8 bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-5 flex flex-col gap-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-headline text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
              Historique de remplissage moyen (7 derniers jours)
            </h2>
            {hoveredDay && (
              <span className="text-xs font-semibold text-light-secondary dark:text-dark-secondary tabular-nums">
                {hoveredDay}
              </span>
            )}
          </div>

          <svg
            viewBox="0 0 600 230"
            className="w-full h-56"
            role="img"
            aria-label="Graphique de remplissage moyen sur 7 jours"
          >
            {/* Reference grid lines */}
            {[40, 90, 140, 190].map((y) => (
              <line
                key={y}
                x1="20"
                y1={y}
                x2="580"
                y2={y}
                className="stroke-light-outline-variant dark:stroke-dark-outline"
                strokeDasharray="4 4"
              />
            ))}
            {WEEKLY_FILL_HISTORY.map((item, idx) => {
              const x = 40 + idx * 78;
              const barHeight = Math.round((item.avgFill / 100) * 165);
              const y = 190 - barHeight;
              return (
                <g
                  key={item.day}
                  className="cursor-pointer"
                  onMouseEnter={() =>
                    setHoveredDay(
                      `${item.day} : ${item.avgFill} % · ${item.collected} collectes`
                    )
                  }
                  onMouseLeave={() => setHoveredDay(null)}
                >
                  <rect
                    x={x}
                    y={y}
                    width="46"
                    height={barHeight}
                    rx="8"
                    fill={item.color}
                  />
                  <text
                    x={x + 23}
                    y={y - 8}
                    textAnchor="middle"
                    className="fill-light-on-surface dark:fill-dark-on-surface font-mono"
                    fontSize="11"
                    fontWeight="600"
                  >
                    {item.avgFill}%
                  </text>
                  <text
                    x={x + 23}
                    y="214"
                    textAnchor="middle"
                    className="fill-light-on-surface-variant dark:fill-dark-on-surface-variant"
                    fontSize="12"
                    fontWeight="500"
                  >
                    {item.day}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Status Distribution */}
        <div className="lg:col-span-4 bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-5 flex flex-col justify-between gap-4 shadow-sm">
          <h2 className="font-headline text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
            Répartition des statuts
          </h2>
          <div className="flex flex-col gap-4 my-auto">
            {distribution.map((row) => (
              <div key={row.label}>
                <div className="flex justify-between text-xs font-semibold mb-1.5">
                  <span>{row.label}</span>
                  <span className="tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {row.count} {row.count > 1 ? 'bacs' : 'bac'} ({row.pct} %)
                  </span>
                </div>
                <div className="w-full h-3 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${row.barClass}`}
                    style={{ width: `${row.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
};
