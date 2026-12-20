import React, { useState } from 'react';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Flame,
  Info,
  Lock,
  LogIn,
  Mail,
  Recycle,
  Route,
  Truck,
} from 'lucide-react';
import { Role } from '../types';
import { api, setToken } from '../lib/api';

interface LoginViewProps {
  activeBinsCount: number;
  onLogin: (role: Role) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ activeBinsCount, onLogin }) => {
  const [role, setRole] = useState<Role>('admin');
  const [email, setEmail] = useState('admin@sousse.tn');
  const [password, setPassword] = useState('admin123');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);
  const [showRegister, setShowRegister] = useState(false);
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regRole] = useState<'admin'>('admin');
  const [regMsg, setRegMsg] = useState<string | null>(null);
  const [regLoading, setRegLoading] = useState(false);

  const handleSelectRole = (nextRole: Role) => {
    setRole(nextRole);
    setErrorMessage(null);
    setForgotSent(false);
    setEmail(
      nextRole === 'admin'
        ? 'admin@sousse.tn'
        : 'driver1@sousse.tn'
    );
    setPassword(nextRole === 'admin' ? 'admin123' : 'driver123');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@') || password.trim().length < 4) {
      setErrorMessage('Vérifiez votre adresse e-mail ou votre mot de passe.');
      return;
    }
    setErrorMessage(null);
    setLoading(true);
    try {
      const res: any = await api.post('/api/v1/auth/login', { email: trimmedEmail, password });
      if (res?.token) {
        setToken(res.token);
        window.dispatchEvent(new Event('ecosousse:auth'));
      }
      const backendRole = res?.user?.role === 'citizen' ? 'driver' : 'admin';
      // map backend roles to web roles (admin/driver)
      const webRole: Role = res?.user?.role === 'driver' ? 'driver' : 'admin';
      onLogin(webRole);
    } catch (err: any) {
      setErrorMessage('Identifiants incorrects ou serveur indisponible.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegMsg(null);
    setRegLoading(true);
    try {
      await api.post('/api/v1/auth/register', { name: regName, email: regEmail, password: regPassword, role: regRole });
      setRegMsg('Compte créé. Vous pouvez vous connecter.');
      setRegName('');
      setRegEmail('');
      setRegPassword('');
    } catch (err: any) {
      const msg = String(err?.message || '');
      if (msg.includes('409') || msg.includes('EMAIL_EXISTS')) {
        setRegMsg('Ce compte existe déjà. Connectez-vous.');
      } else {
        setRegMsg("Inscription impossible. Vérifiez les champs.");
      }
    } finally {
      setRegLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2">
      {showRegister && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md bg-light-surface-container dark:bg-dark-surface-container rounded-xl p-6 shadow-xl">
            <h3 className="font-headline text-xl font-bold mb-4">Créer un compte</h3>
            <form onSubmit={handleRegister} className="flex flex-col gap-3">
              <input className="rounded-xl border px-3 py-2 text-sm" placeholder="Nom complet" value={regName} onChange={(e) => setRegName(e.target.value)} required />
              <input className="rounded-xl border px-3 py-2 text-sm" type="email" placeholder="E-mail" value={regEmail} onChange={(e) => setRegEmail(e.target.value)} required />
              <input className="rounded-xl border px-3 py-2 text-sm" type="password" placeholder="Mot de passe" value={regPassword} onChange={(e) => setRegPassword(e.target.value)} required />
              {regMsg && <p className="text-xs text-light-on-surface-variant">{regMsg}</p>}
              <div className="flex justify-end gap-2 mt-2">
                <button type="button" onClick={() => setShowRegister(false)} className="px-4 py-2 rounded-xl border text-sm font-semibold">Annuler</button>
                <button type="submit" disabled={regLoading} className="px-4 py-2 rounded-xl bg-light-primary text-light-on-primary text-sm font-semibold">{regLoading ? '...' : "S'inscrire"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Left Column: Brand, Slogan, Map Illustration, Highlights */}
      <section
        aria-label="Présentation EcoSousse IoT"
        className="bg-navy-sidebar text-on-navy-sidebar p-6 lg:p-8 flex flex-col justify-between gap-6"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-eco-green flex items-center justify-center text-on-eco-green shrink-0">
              <Recycle className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <p className="font-headline text-xl font-semibold text-on-navy-sidebar tracking-tight">
                EcoSousse IoT
              </p>
              <p className="text-xs font-medium text-dark-on-surface-variant">
                SmartWaste IoT Suite • Sousse
              </p>
            </div>
          </div>
          <span className="hidden sm:inline-flex items-center gap-2 px-3 py-1 rounded-full bg-dark-surface-container border border-dark-outline text-xs font-semibold text-dark-on-surface tabular-nums whitespace-nowrap shrink-0">
            <span className="w-2 h-2 rounded-full bg-eco-green" aria-hidden="true" />
            {activeBinsCount} capteurs actifs
          </span>
        </div>

        <div className="flex flex-col gap-6 my-auto py-4">
          <div className="flex flex-col gap-3 max-w-lg">
            <h1 className="font-display text-3xl lg:text-[36px] font-bold text-on-navy-sidebar leading-tight tracking-tight [text-wrap:balance]">
              Des conteneurs connectés pour une ville plus propre
            </h1>
            <p className="text-base text-dark-on-surface-variant leading-relaxed">
              Supervisez le remplissage en temps réel, prévenez les départs
              d’incendie et optimisez chaque tournée de collecte à Sousse.
            </p>
          </div>

          {/* Stylized Map Illustration */}
          <div className="hidden sm:block rounded-xl bg-dark-surface-container border border-dark-outline p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="text-xs font-semibold text-dark-on-surface-variant">
                Réseau Sousse • Aperçu temps réel
              </span>
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-dark-on-surface-variant">
                  <CheckCircle2 className="w-3.5 h-3.5 text-eco-green" aria-hidden="true" />
                  Normal
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-dark-on-surface-variant">
                  <AlertTriangle className="w-3.5 h-3.5 text-warning-yellow" aria-hidden="true" />
                  50–79 %
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-dark-on-surface-variant">
                  <Flame className="w-3.5 h-3.5 text-critical-red" aria-hidden="true" />
                  Critique
                </span>
              </div>
            </div>
            <svg
              viewBox="0 0 520 180"
              className="w-full h-40 rounded-lg bg-navy-sidebar"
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
            <li className="p-3 rounded-xl bg-dark-surface-container border border-dark-outline flex flex-col gap-2">
              <div className="w-9 h-9 rounded-lg bg-smart-accent-container text-on-smart-accent-container flex items-center justify-center">
                <Activity className="w-5 h-5" aria-hidden="true" />
              </div>
              <p className="text-sm font-semibold text-on-navy-sidebar">Suivi en temps réel</p>
              <p className="text-xs text-dark-on-surface-variant leading-relaxed">
                Taux de remplissage et batterie ESP32 en direct.
              </p>
            </li>
            <li className="p-3 rounded-xl bg-dark-surface-container border border-dark-outline flex flex-col gap-2">
              <div className="w-9 h-9 rounded-lg bg-critical-container text-on-critical-container flex items-center justify-center">
                <Flame className="w-5 h-5" aria-hidden="true" />
              </div>
              <p className="text-sm font-semibold text-on-navy-sidebar">Alertes incendie</p>
              <p className="text-xs text-dark-on-surface-variant leading-relaxed">
                Détection thermique immédiate et intervention prioritaire.
              </p>
            </li>
            <li className="p-3 rounded-xl bg-dark-surface-container border border-dark-outline flex flex-col gap-2">
              <div className="w-9 h-9 rounded-lg bg-eco-green-container text-on-eco-green-container flex items-center justify-center">
                <Route className="w-5 h-5" aria-hidden="true" />
              </div>
              <p className="text-sm font-semibold text-on-navy-sidebar">Tournées optimisées</p>
              <p className="text-xs text-dark-on-surface-variant leading-relaxed">
                Moins de kilomètres parcourus et aucun bac vide collecté.
              </p>
            </li>
          </ul>
        </div>

        <p className="hidden lg:block text-xs font-medium text-dark-on-surface-variant">
          © 2026 Municipalité de Sousse — Plateforme SmartWaste IoT
        </p>
      </section>

      {/* Right Column: Centered Login Card */}
      <main className="flex items-center justify-center p-6 bg-light-surface dark:bg-dark-surface">
        <div className="w-full max-w-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline dark:border-dark-outline rounded-xl p-6 shadow-sm flex flex-col gap-5">
          <header className="flex flex-col gap-1">
            <h2 className="font-headline text-2xl font-bold text-light-on-surface dark:text-dark-on-surface tracking-tight">
              Connexion
            </h2>
            <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Accédez à votre espace de gestion ou de collecte.
            </p>
          </header>

          {/* Segmented Role Selector */}
          <div
            role="radiogroup"
            aria-label="Choix du rôle"
            className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
          >
            <button
              type="button"
              role="radio"
              aria-checked={role === 'admin'}
              onClick={() => handleSelectRole('admin')}
              className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-3 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-smart-accent ${
                role === 'admin'
                  ? 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface shadow-sm'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              <Building2
                className={`w-4 h-4 ${
                  role === 'admin' ? 'text-light-primary dark:text-dark-primary' : ''
                }`}
                aria-hidden="true"
              />
              <span>Municipalité</span>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={role === 'driver'}
              onClick={() => handleSelectRole('driver')}
              className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-3 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-smart-accent ${
                role === 'driver'
                  ? 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface shadow-sm'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              <Truck
                className={`w-4 h-4 ${
                  role === 'driver' ? 'text-light-primary dark:text-dark-primary' : ''
                }`}
                aria-hidden="true"
              />
              <span>Chauffeur</span>
            </button>
          </div>

          {/* Visible Error Alert when invalid */}
          {errorMessage && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-critical-container border border-critical-red text-on-critical-container flex items-start gap-2.5"
            >
              <AlertCircle
                className="w-5 h-5 text-critical-red shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <p className="text-xs font-semibold">Identifiants incorrects</p>
                <p className="text-xs mt-0.5">{errorMessage}</p>
              </div>
            </div>
          )}

          {forgotSent && (
            <div
              role="status"
              className="p-3 rounded-xl bg-eco-green-container border border-eco-green text-on-eco-green-container flex items-start gap-2.5"
            >
              <CheckCircle2 className="w-5 h-5 text-eco-green shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-xs font-medium">
                Un lien de réinitialisation simulé a été envoyé à {email}.
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="login-email"
                className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface"
              >
                Adresse e-mail
              </label>
              <div className="relative">
                <Mail
                  className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  required
                  className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline dark:border-dark-outline text-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-smart-accent"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="login-password"
                className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface"
              >
                Mot de passe
              </label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  required
                  className="w-full pl-10 pr-12 py-2.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline dark:border-dark-outline text-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-smart-accent"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'
                  }
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-smart-accent"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-light-outline text-light-primary focus:ring-smart-accent"
                />
                <span className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Se souvenir de moi
                </span>
              </label>
              <button
                type="button"
                onClick={() => setForgotSent(true)}
                className="text-xs font-semibold text-light-secondary dark:text-dark-secondary hover:underline whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-smart-accent rounded"
              >
                Mot de passe oublié ?
              </button>
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-2.5 rounded-xl bg-light-primary text-light-on-primary text-sm font-semibold hover:opacity-95 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-smart-accent mt-1"
            >
              <LogIn className="w-5 h-5" aria-hidden="true" />
              <span>Se connecter</span>
            </button>
          </form>

          <footer className="pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-2 text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium">
              <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
              Démo : choisissez un rôle pour continuer
            </span>
                        <button
                type="button"
                onClick={() => setShowRegister(true)}
                className="text-xs font-semibold text-light-secondary hover:underline whitespace-nowrap shrink-0"
              >
                Créer un compte
              </button>
          </footer>
        </div>
      </main>
    </div>
  );
};
