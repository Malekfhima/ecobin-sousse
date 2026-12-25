import { useState } from 'react';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import { api, errorMessage } from '@/lib/api';
import type { User } from '@/types';
import { Button, Card, Field, FormError, Input } from '@/components/ui';
import { BrandPanel } from './components/BrandPanel';
import { ForgotPassword } from './components/ForgotPassword';

interface LoginViewProps {
  onLogin: (session: { token: string; user: User }, remember: boolean) => void;
}

export function LoginView({ onLogin }: LoginViewProps) {
  const [mode, setMode] = useState<'login' | 'setup' | 'forgot'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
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
      <BrandPanel />

      {/* Right Column: Login / first admin card */}
      <main className="flex items-center justify-center p-6">
        <Card className="w-full max-w-md p-6 flex flex-col gap-5">
          {mode === 'forgot' ? (
            <ForgotPassword
              initialEmail={email}
              onBack={() => setMode('login')}
              onDone={async (mail, newPassword) => onLogin(await api.post('/auth/login', { email: mail, password: newPassword }), remember)}
            />
          ) : (
            <>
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
                    <button type="button" onClick={() => { setMode('forgot'); setError(null); }} className="text-xs font-semibold text-secondary hover:underline">
                      Mot de passe oublié ?
                    </button>
                  )}
                </div>
                <Button type="submit" icon={LogIn} loading={busy}>{setup ? 'Créer le compte' : 'Se connecter'}</Button>
              </form>
              <p className="pt-4 border-t border-outline-variant text-center">
                <Button variant="ghost" size="sm" onClick={() => { setMode(setup ? 'login' : 'setup'); setError(null); }}>
                  {setup ? 'J’ai déjà un compte' : 'Première installation ? Créer l’administrateur'}
                </Button>
              </p>
            </>
          )}
        </Card>
      </main>
    </div>
  );
}
