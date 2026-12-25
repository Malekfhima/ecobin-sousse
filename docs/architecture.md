# Architecture

## Circulation des données

```text
Bac (ESP32) --MQTT--> Mosquitto --> backend --> MongoDB <--lecture-- ai-service
                                     |  ^                                |
                                     |  +------------- HTTP -------------+
                                     +--REST + Socket.IO--> web (municipalité, chauffeur)
                                     +--REST--------------> mobile (habitants)
```

Seul le backend écrit dans la base. Le service IA la lit et renvoie ses résultats au backend. S'il est arrêté,
le reste de l'application continue.

## Arborescence

```text
ecobin-sousse/
├── backend/            API REST, MQTT, Socket.IO (Node, Express, MongoDB)
│   ├── src/
│   │   ├── modules/    un dossier par domaine : router, controller, service, repository, schemas
│   │   ├── config/  db/  middlewares/  mqtt/  realtime/  types/  utils/
│   │   ├── app.ts      application Express
│   │   └── server.ts   démarrage
│   ├── scripts/        simulateur, relais Wokwi, démarrage de MongoDB et de l'IA
│   └── tests/          unit/, integration/, helpers/
├── web/                municipalité et chauffeur (React, Vite)
│   ├── src/
│   │   ├── features/   auth/, admin/, driver/ : pages/ et components/ de chaque espace
│   │   ├── components/ ui/, layout/, map/ : partagés entre espaces
│   │   ├── hooks/  lib/
│   │   └── types/      un fichier par domaine
│   └── design/         maquettes d'origine, ne pas modifier
├── mobile/             habitants (Expo)
│   ├── src/            screens/, components/, navigation/, hooks/, lib/
│   └── design/         maquettes d'origine, ne pas modifier
├── ai-service/         prévisions et anomalies (Python, FastAPI) : app/, tests/
├── iot/
│   ├── firmware/       programme ESP32 et câblage Wokwi
│   └── hardware/       boîtier 3D et guide de montage
├── mosquitto/          configuration du broker pour Docker
├── docs/
├── docker-compose.yml
└── package.json        commandes communes, sans dépendance
```

## Où ajouter du code

| Besoin | Emplacement |
|---|---|
| Nouvelle ressource de l'API | `backend/src/modules/<domaine>/`, puis son router dans `src/app.ts` |
| Nouvel écran web | `web/src/features/<espace>/pages/`, puis le menu dans `AdminApp.tsx` ou `DriverApp.tsx` |
| Morceau d'un écran (tableau, formulaire) | `web/src/features/<espace>/components/<sujet>/` |
| Nouvelle donnée ou action web | `web/src/lib/resources.ts` (lecture), `web/src/lib/actions.ts` (écriture) |
| Composant utilisé par plusieurs espaces | `web/src/components/` |
| Nouvel écran mobile | `mobile/src/screens/`, puis `navigation/AppNavigator.tsx` |
| Test rapide, sans base | `backend/tests/unit/` |
| Test de l'API avec base temporaire | `backend/tests/integration/` |

Règle à garder côté web : `components/`, `hooks/` et `lib/` n'importent jamais `features/`, et un espace n'importe pas
un autre espace.
