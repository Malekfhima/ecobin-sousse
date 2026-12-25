import { useEffect, useState } from 'react';

/** L'ecran courant est dans l'URL (#/alerts) : rechargement et bouton « retour » fonctionnent. */
export function useHashRoute<R extends string>(routes: readonly R[], fallback: R): [R, (route: R) => void] {
  const read = () => routes.find((r) => `#/${r}` === window.location.hash) ?? fallback;
  const [route, setRoute] = useState<R>(read);
  useEffect(() => {
    const onChange = () => setRoute(read());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return [route, (next) => { window.location.hash = `/${next}`; }];
}
