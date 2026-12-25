# Application mobile (`mobile/`)

Expo SDK 58, React Native 0.88, React Navigation.

Point d'entrée : `index.ts`, `App.tsx`, puis `src/navigation/AppNavigator.tsx`.
Hors connexion : Onboarding puis Login. Connecté : onglets Accueil, Bacs, Signaler, Suivi et Profil, plus les écrans
Notifications et Jours de passage.

| Emplacement | Rôle |
|---|---|
| `screens/` | Un fichier par écran |
| `components/ui/`, `theme.ts` | Composants partagés ; couleurs |
| `components/BinsMap` | Carte (WebView sur téléphone, iframe sur le web) : Mapbox avec un jeton, sinon OpenStreetMap |
| `lib/session.tsx` | Session, gardée dans le stockage sécurisé du téléphone |
| `lib/api.ts` | Client HTTP et choix de l'adresse du serveur |
| `hooks/` | `useList` (listes de l'API), `usePosition` (GPS) |
| `lib/location.ts`, `lib/labels.ts` | Permission et position ; libellés et couleurs des statuts |

Comme sur le web, `@/` désigne `src/` dans les imports.

## Autorisations

| Autorisation | Usage | Demandée |
|---|---|---|
| Position (pendant l'utilisation) | Bacs proches, position d'un signalement | À l'ouverture de la carte ou à l'étape 3 |
| Appareil photo | Photo d'un signalement | Au premier « Prendre une photo » |
| Photos | Image choisie dans la galerie | Jamais sur les versions récentes : le téléphone ne partage que l'image choisie |
| Réseau local (iPhone) | Serveur sur le même Wi-Fi | À la première connexion, si le serveur n'est pas en https |

Les textes sont dans `app.json`. Sur Android, `app.config.js` autorise les adresses `http://` seulement si `EXPO_PUBLIC_API_URL`
n'est pas en `https://`. Micro, Face ID, mouvement et position en arrière-plan sont désactivés, car inutilisés.
Après un changement, il faut recompiler l'application : Expo Go utilise ses propres autorisations.

Commandes : `npx expo start`, `npm run android`, `npm run ios`, `npm run web`, `npm run lint`.
Configuration : `mobile/.env` (`EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_MAPBOX_TOKEN`).
