import { Loader2, Recycle } from 'lucide-react';
import { AdminApp } from './components/admin/AdminApp';
import { DriverApp } from './components/driver/DriverApp';
import { LoginView } from './components/LoginView';
import { Button, ToastProvider } from './components/ui';
import { useSession } from './hooks/useSession';
import { useTheme } from './hooks/useTheme';

export default function App() {
  const { user, restoring, login, logout } = useSession();
  const theme = useTheme();

  if (restoring) {
    return (
      <div role="status" aria-label="Chargement" className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" aria-hidden />
      </div>
    );
  }
  if (!user) return <LoginView onLogin={login} />;

  // `key` : un changement d'utilisateur repart d'un etat vierge.
  return (
    <ToastProvider key={user.id}>
      {user.role === 'admin' && <AdminApp user={user} theme={theme} onLogout={logout} />}
      {user.role === 'driver' && <DriverApp user={user} theme={theme} onLogout={logout} />}
      {user.role === 'citizen' && (
        <main className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center">
          <Recycle className="w-10 h-10 text-primary" aria-hidden />
          <h1 className="font-headline text-xl font-bold">Bonjour {user.name}</h1>
          <p className="text-sm text-on-surface-variant max-w-sm">
            Les comptes habitants s’utilisent dans l’application mobile EcoSousse. Cet espace est réservé à la
            municipalité et aux chauffeurs.
          </p>
          <Button variant="secondary" onClick={logout}>Se déconnecter</Button>
        </main>
      )}
    </ToastProvider>
  );
}
