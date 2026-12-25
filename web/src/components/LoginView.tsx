import { useState } from 'react';
import { Activity, AlertTriangle, CheckCircle2, Eye, EyeOff, Flame, LogIn, Recycle, Route } from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import type { User } from '../types';
import { Button, Card, Field, FormError, Input } from './ui';

interface LoginViewProps {
  onLogin: (session: { token: string; user: User }, remember: boolean) => void;
}

export function LoginView({ onLogin }: LoginViewProps) {
  const [mode, setMode] = useState<'login' | 'setup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [showHelp, setShowHelp] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const setup = mode === 'setup';

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const session = setup
        ? await api.post('/auth/register', { name, email, password, role: 'admin' })
        : await api.post('/auth/login', { email, password });
      onLogin(session, remember);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2">
      {/* Left Column: Brand, Slogan, Map Illustration, Highlights */}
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

      {/* Right Column: Login / first admin card */}
      <main className="flex items-center justify-center p-6">
        <Card className="w-full max-w-md p-6 flex flex-col gap-5">
          <header>
            <h2 className="font-headline text-2xl font-bold tracking-tight">{setup ? 'Première installation' : 'Connexion'}</h2>
            <p className="text-sm text-on-surface-variant mt-1">
              {setup
                ? 'Créez le compte administrateur. Les comptes suivants se créent depuis l’application.'
                : 'Espace réservé à la municipalité et aux chauffeurs.'}
            </p>
          </header>
          <FormError>{error}</FormError>
          <form onSubmit={submit} className="flex flex-col gap-4">
            {setup && (
              <Field label="Nom complet">
                <Input required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
              </Field>
            )}
            <Field label="Adresse e-mail">
              <Input required type="email" autoComplete="username" placeholder="nom@sousse.tn" value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            <div className="relative">
              <Field label="Mot de passe" hint={setup ? '6 caractères minimum.' : undefined}>
                <Input
                  required
                  minLength={setup ? 6 : undefined}
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={setup ? 'new-password' : 'current-password'}
                  className="pr-12"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </Field>
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                className="absolute right-1.5 top-[26px] p-2 rounded-lg text-on-surface-variant"
              >
                {showPassword ? <EyeOff className="w-4 h-4" aria-hidden /> : <Eye className="w-4 h-4" aria-hidden />}
              </button>
            </div>
            <div className="flex items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 text-sm text-on-surface-variant cursor-pointer">
                <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="accent-primary w-4 h-4" />
                Se souvenir de moi
              </label>
              {!setup && (
                <button type="button" aria-expanded={showHelp} onClick={() => setShowHelp((v) => !v)} className="text-xs font-semibold text-secondary hover:underline">
                  Mot de passe oublié ?
                </button>
              )}
            </div>
            {showHelp && !setup && (
              <p className="p-3 rounded-xl bg-smart-accent-container text-on-smart-accent-container text-sm">
                Demandez à un administrateur de réinitialiser votre mot de passe.
              </p>
            )}
            <Button type="submit" icon={LogIn} loading={busy}>{setup ? 'Créer le compte' : 'Se connecter'}</Button>
          </form>
          <p className="pt-4 border-t border-outline-variant text-center">
            <Button variant="ghost" size="sm" onClick={() => { setMode(setup ? 'login' : 'setup'); setError(null); }}>
              {setup ? 'J’ai déjà un compte' : 'Première installation ? Créer l’administrateur'}
            </Button>
          </p>
        </Card>
      </main>
    </div>
  );
}
