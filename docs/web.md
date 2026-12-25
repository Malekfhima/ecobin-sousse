# Application web (`web/`)

React 19, Vite, TypeScript, Tailwind CSS, Leaflet (carte 2D), Mapbox GL (ville en 3D, facultatif), three.js (bac en 3D).

Point d'entrée : `src/main.tsx`, puis `src/App.tsx`, qui choisit l'espace selon le rôle.

| Emplacement | Rôle |
|---|---|
| `features/auth/` | Connexion, mot de passe oublié et première installation |
| `features/admin/` | `AdminApp` (données et navigation), `pages/`, `components/` (`ai`, `alerts`, `bins`, `fleet`, `twin`) |
| `features/driver/` | `DriverApp`, `pages/`, `components/` |
| `components/layout/` | `AppShell`, cadre commun aux deux espaces : `Sidebar`, `TopBar`, `BottomNav` |
| `components/ui/` | Boutons, cartes, formulaires, fenêtres, notifications, graphiques, statuts |
| `components/map/` | `CityMap` (2D), `Map3D` et `Bin3D` (chargés à la demande) |
| `hooks/useSession.ts` | Jeton, connexion, déconnexion |
| `hooks/useAppData.ts` | État partagé et temps réel |
| `lib/resources.ts`, `lib/actions.ts` | Lectures de l'API, par rôle ; toutes les écritures |
| `hooks/useTheme.ts`, `useHashRoute.ts`, `useGeolocation.ts` | Mode clair ou sombre ; écran dans l'URL ; position GPS |
| `lib/api.ts`, `lib/mappers.ts` | Client HTTP ; conversion du JSON de l'API vers `types/` |
| `lib/format.ts`, `lib/geo.ts` | Dates, distances, recherche ; zones et position des camions |
| `index.css` | Couleurs du thème ; le mode sombre les redéfinit |

- `@/` désigne `src/` dans les imports : `import { Button } from '@/components/ui'`.
- Utilisez les couleurs sémantiques (`bg-surface`, `text-on-surface`...), jamais de variante `dark:`.

Commandes : `npm run dev` (port 3000), `npm run build`, `npm run lint`.
Configuration : `web/.env` (`VITE_API_URL`, `VITE_MAPBOX_TOKEN` facultatif).
