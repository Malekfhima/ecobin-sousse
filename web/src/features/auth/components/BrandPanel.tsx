import { Activity, AlertTriangle, CheckCircle2, Flame, Recycle, Route } from 'lucide-react';

/** Presentation du projet, a gauche du formulaire de connexion. */
export function BrandPanel() {
  return (
    <section
      aria-label="Présentation EcoSousse IoT"
      className="bg-navy text-on-navy p-6 lg:p-8 flex flex-col justify-between gap-6"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-eco-green flex items-center justify-center text-on-eco-green shrink-0">
            <Recycle className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <p className="font-headline text-xl font-semibold text-on-navy tracking-tight">
              EcoSousse IoT
            </p>
            <p className="text-xs font-medium text-on-navy-muted">
              SmartWaste IoT Suite • Sousse
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-6 my-auto py-4">
        <div className="flex flex-col gap-3 max-w-lg">
          <h1 className="font-display text-3xl lg:text-[36px] font-bold text-on-navy leading-tight tracking-tight [text-wrap:balance]">
            Des conteneurs connectés pour une ville plus propre
          </h1>
          <p className="text-base text-on-navy-muted leading-relaxed">
            Supervisez le remplissage en temps réel, prévenez les départs
            d’incendie et optimisez chaque tournée de collecte à Sousse.
          </p>
        </div>

        {/* Stylized Map Illustration */}
        <div className="hidden sm:block rounded-xl bg-navy-raised border border-navy-line p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span className="text-xs font-semibold text-on-navy-muted">
              Exemple de tournée
            </span>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-on-navy-muted">
                <CheckCircle2 className="w-3.5 h-3.5 text-eco-green" aria-hidden="true" />
                Normal
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-on-navy-muted">
                <AlertTriangle className="w-3.5 h-3.5 text-warning-yellow" aria-hidden="true" />
                50–79 %
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-on-navy-muted">
                <Flame className="w-3.5 h-3.5 text-red-400" aria-hidden="true" />
                Critique
              </span>
            </div>
          </div>
          <svg
            viewBox="0 0 520 180"
            preserveAspectRatio="xMidYMid slice"
            className="w-full h-40 rounded-lg bg-navy"
            role="img"
            aria-label="Carte stylisée de Sousse avec marqueurs verts, jaunes et rouges"
          >
            <path
              d="M 0 36 Q 160 52, 330 28 T 520 44 L 520 0 L 0 0 Z"
              fill="#1E293B"
            />
            <path
              d="M 40 150 Q 190 100, 340 120 T 490 70"
              fill="none"
              stroke="#334155"
              strokeWidth="3"
            />
            <path d="M 110 40 L 145 170" fill="none" stroke="#334155" strokeWidth="2" />
            <path d="M 270 32 L 250 170" fill="none" stroke="#334155" strokeWidth="2" />
            <path d="M 390 36 L 420 170" fill="none" stroke="#334155" strokeWidth="2" />
            <path
              d="M 132 108 L 256 96 L 368 82 L 430 124"
              fill="none"
              stroke="#0EA5E9"
              strokeWidth="2.5"
              strokeDasharray="6 4"
              className="route-flow-line"
            />
            <circle cx="90" cy="84" r="9" fill="#16A34A" stroke="#0F172A" strokeWidth="2.5" />
            <circle cx="198" cy="140" r="9" fill="#16A34A" stroke="#0F172A" strokeWidth="2.5" />
            <circle cx="430" cy="124" r="9" fill="#16A34A" stroke="#0F172A" strokeWidth="2.5" />
            <circle cx="256" cy="96" r="10" fill="#EAB308" stroke="#0F172A" strokeWidth="2.5" />
            <circle cx="312" cy="142" r="9" fill="#EAB308" stroke="#0F172A" strokeWidth="2.5" />
            <circle cx="132" cy="108" r="16" fill="#DC2626" fillOpacity="0.28" />
            <circle cx="132" cy="108" r="10" fill="#DC2626" stroke="#FFFFFF" strokeWidth="2" />
            <circle cx="368" cy="82" r="10" fill="#DC2626" stroke="#FFFFFF" strokeWidth="2" />
          </svg>
        </div>

        {/* 3 Highlights */}
        <ul className="hidden lg:grid grid-cols-3 gap-3">
          <li className="p-3 rounded-xl bg-navy-raised border border-navy-line flex flex-col gap-2">
            <div className="w-9 h-9 rounded-lg bg-smart-accent-container text-on-smart-accent-container flex items-center justify-center">
              <Activity className="w-5 h-5" aria-hidden="true" />
            </div>
            <p className="text-sm font-semibold text-on-navy">Suivi en temps réel</p>
            <p className="text-xs text-on-navy-muted leading-relaxed">
              Remplissage et batterie des capteurs en direct.
            </p>
          </li>
          <li className="p-3 rounded-xl bg-navy-raised border border-navy-line flex flex-col gap-2">
            <div className="w-9 h-9 rounded-lg bg-critical-container text-on-critical-container flex items-center justify-center">
              <Flame className="w-5 h-5" aria-hidden="true" />
            </div>
            <p className="text-sm font-semibold text-on-navy">Alertes incendie</p>
            <p className="text-xs text-on-navy-muted leading-relaxed">
              Détection thermique immédiate et intervention prioritaire.
            </p>
          </li>
          <li className="p-3 rounded-xl bg-navy-raised border border-navy-line flex flex-col gap-2">
            <div className="w-9 h-9 rounded-lg bg-eco-green-container text-on-eco-green-container flex items-center justify-center">
              <Route className="w-5 h-5" aria-hidden="true" />
            </div>
            <p className="text-sm font-semibold text-on-navy">Tournées optimisées</p>
            <p className="text-xs text-on-navy-muted leading-relaxed">
              Moins de kilomètres parcourus et aucun bac vide collecté.
            </p>
          </li>
        </ul>
      </div>

      <p className="hidden lg:block text-xs font-medium text-on-navy-muted">
        © 2026 Municipalité de Sousse — Plateforme SmartWaste IoT
      </p>
    </section>
  );
}
