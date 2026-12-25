# Backend (`backend/`)

Node 22 ou plus, TypeScript strict, Express, MongoDB, MQTT, Socket.IO, Zod, JWT et bcrypt.

## Organisation

- `src/app.ts` : application Express ; `src/server.ts` : serveur HTTP et Socket.IO.
- `src/modules/<domaine>/` : `router` (URL et droits), `controller` (requête et réponse), `service` (règles métier),
  `repository` (MongoDB), `schemas` (validation Zod).
- `src/modules/routes/algorithms/` : distance Haversine, ordre de passage, OSRM.
- `src/middlewares/` : authentification, rôles, validation, envoi de fichiers, erreurs.
- `src/mqtt/` : réception des mesures et des alertes ; `src/realtime/` : Socket.IO, avec un salon par rôle.
- `src/config/env.ts` : variables d'environnement validées par Zod.

## Calculs

- Remplissage : `(hauteur - distance_cm) / (hauteur - zone morte) * 100`, entre 0 et 100. Les dimensions sont propres
  à chaque bac, avec des valeurs par défaut dans `.env`.
- Statut : `FIRE` si `temp_c >= 60` et hausse d'au moins 3 °C/min ; sinon `CRITICAL` à partir de 80 % ; `WARNING` à
  partir de 50 % ; sinon `OK`. Un bac reste `FIRE` tant que son alerte incendie n'est pas résolue.
- Tournée : plus proche voisin puis 2-opt, avec les bacs en feu en tête. Distances à vol d'oiseau, ou par la route si
  `OSRM_URL` est défini. Dépôt : `DEPOT_LAT`, `DEPOT_LNG`. Sortie : `route_id`, arrêts ordonnés, `distance_km`,
  `duration_min`, `fuel_l`, `bins_avoided`, `km_saved`, `polyline`.

## Base de données (MongoDB 7, replica set `rs0`)

Collections : `users`, `bins`, `measurements` (série temporelle), `trucks`, `drivers`, `alerts`, `routes` (arrêts
inclus), `reports`, `collection_schedule`, `notifications`, `predictions`, `anomalies`, `model_versions`.

`bins.position` est un point GeoJSON avec un index `2dsphere`. `npm run db:init` crée les collections et les index, sans
donnée de démonstration.

## Comptes

L'administrateur se crée une seule fois depuis le web (« Première installation »), puis crée les comptes des chauffeurs.
Les habitants s'inscrivent dans l'application mobile.

### Mot de passe oublié

| Acteur | Fonctionnement |
|---|---|
| Administrateur (web), habitant (mobile) | Code à 6 chiffres reçu par e-mail : 15 minutes, 5 essais, usage unique |
| Chauffeur | Aucun e-mail : l'administrateur choisit un nouveau mot de passe dans « Chauffeurs & camions » |

La réponse de l'API est la même que le compte existe ou non. Un seul code par minute et cinq par heure et par compte.
Une réinitialisation déconnecte les appareils déjà connectés.

Envoi : remplir `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` et `MAIL_FROM` (facultatif). Avec Gmail :
`smtp.gmail.com`, port 587, et un mot de passe d'application, pas celui du compte. Sans `SMTP_HOST`, le code s'affiche
dans le terminal en développement ; en production, la demande est refusée.

## Configuration (`backend/.env`, modèle dans `.env.example`)

`MONGODB_URI`, `MONGODB_DB`, `MQTT_URL`, `MQTT_USERNAME`, `MQTT_PASSWORD`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGINS`,
`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`,
`OSRM_URL` (facultatif), `DEPOT_LAT`, `DEPOT_LNG`, `FULL_THRESHOLD`, `FIRE_TEMP_THRESHOLD`, `FIRE_DELTA_THRESHOLD`,
`LOW_BATTERY_THRESHOLD`, `TOTAL_HEIGHT_CM`, `DEAD_ZONE_CM`, `AVG_SPEED_KMH`, `FUEL_CONSUMPTION_L_PER_100KM`,
`CREATE_UNKNOWN_BINS`, `UPLOAD_DIR`, `MAX_UPLOAD_MB`, `AI_SERVICE_URL`, `AI_REFRESH_MINUTES`.

## Tests et scripts

`npm test` (Vitest, Supertest) lance tout ; `npm run test:unit` et `npm run test:integration` n'en lancent qu'une partie.
Les tests démarrent leur propre MongoDB temporaire : `mongod` doit être installé. Typage : `npm run lint`.

Autres scripts : [backend/README.md](../backend/README.md).
