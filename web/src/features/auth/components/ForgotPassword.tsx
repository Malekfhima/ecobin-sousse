import { useState } from 'react';
import { KeyRound, Mail } from 'lucide-react';
import { api, errorMessage } from '@/lib/api';
import { Button, Field, FormError, Input } from '@/components/ui';

interface ForgotPasswordProps {
  initialEmail: string;
  /** Le mot de passe est change : ouvrir la session. */
  onDone: (email: string, password: string) => Promise<void>;
  onBack: () => void;
}

/** Administrateur : code par e-mail. Chauffeur : l'administrateur lui donne un nouveau mot de passe. */
export function ForgotPassword({ initialEmail, onDone, onBack }: ForgotPasswordProps) {
  const [email, setEmail] = useState(initialEmail);
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (sent) {
        await api.post('/auth/reset-password', { email, code, new_password: password });
        await onDone(email, password);
        return;
      }
      await api.post('/auth/forgot-password', { email });
      setSent(true);
    } catch (err) {
      setError(errorMessage(err));
    }
    setBusy(false);
  };

  return (
    <>
      <header>
        <h2 className="font-headline text-2xl font-bold tracking-tight">Mot de passe oublié</h2>
        <p className="text-sm text-on-surface-variant mt-1">
          {sent
            ? `Si un compte administrateur ou habitant utilise ${email}, un code vient d’y être envoyé. Il est valable 15 minutes.`
            : 'Recevez un code par e-mail pour choisir un nouveau mot de passe.'}
        </p>
      </header>
      <p className="p-3 rounded-xl bg-smart-accent-container text-on-smart-accent-container text-sm">
        Vous êtes chauffeur ? Demandez un nouveau mot de passe à votre administrateur.
      </p>
      <FormError>{error}</FormError>
      <form onSubmit={submit} className="flex flex-col gap-4">
        {sent ? (
          <>
            <Field label="Code reçu par e-mail" hint="Pensez à regarder dans les courriers indésirables.">
              <Input
                key="code" required autoFocus inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} title="6 chiffres"
                value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              />
            </Field>
            <Field label="Nouveau mot de passe" hint="6 caractères minimum.">
              <Input required minLength={6} type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </Field>
          </>
        ) : (
          <Field label="Adresse e-mail">
            <Input key="email" required autoFocus type="email" autoComplete="username" placeholder="nom@sousse.tn" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
        )}
        <Button type="submit" icon={sent ? KeyRound : Mail} loading={busy}>{sent ? 'Changer le mot de passe' : 'Recevoir un code'}</Button>
      </form>
      <div className="pt-4 border-t border-outline-variant flex flex-wrap justify-center gap-2">
        {sent && (
          <Button variant="ghost" size="sm" onClick={() => { setSent(false); setCode(''); setError(null); }}>Demander un autre code</Button>
        )}
        <Button variant="ghost" size="sm" onClick={onBack}>Retour à la connexion</Button>
      </div>
    </>
  );
}
