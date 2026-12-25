# SmartWaste IoT Sousse — Backend

Node.js + TypeScript + Express + MongoDB (replica set) + MQTT + Socket.IO.

## Prerequis
- Node.js 22+
- MongoDB 7 (replica set rs0) via Docker ou local
- Mosquitto (MQTT) sur le port 1883

## Installation
```bash
cd backend
npm install
cp .env.example .env
# demarrer la base (depuis la racine du projet)
docker compose up -d mongo mosquitto
npm run dev
```

## Scripts
- `npm run dev` : serveur en watch (demarre un MongoDB local si MONGODB_URI vise le port 27018)
- `npm run build && npm start` : production
- `npm run db:init` : creation des collections et index
- `npm run migrate` : alias de db:init
- `npm run simulate` : simule les capteurs des bacs enregistres (`-- --fire BIN-001` : incendie)
- `npm run wokwi` : relaie une carte simulee dans Wokwi vers le broker local (broker public, essais seulement)
- `npm run demo:history` : 30 jours de mesures simulees pour essayer l'IA (`-- --days N`, `-- --clear` pour les retirer)
- `npm run test:unit`, `npm run test:integration` : une partie des tests
- `npm test` : tous les tests Vitest + Supertest (exige `mongod` ; base temporaire separee)
- `npm run lint` : tsc --noEmit

## Variables d'environnement
Voir `.env.example`. Points cles : MONGODB_URI, MONGODB_DB, MQTT_URL, JWT_SECRET, CORS_ORIGINS,
AI_SERVICE_URL (vide = IA desactivee), AI_REFRESH_MINUTES (0 = pas d'analyse automatique).

## Comptes
Aucune donnee de demo. L'administrateur se cree une seule fois (web : « Premiere installation »,
ou `POST /api/v1/auth/register` avec `"role": "admin"`). Il cree ensuite les chauffeurs.
Toute autre inscription donne un compte habitant.

## Collections MongoDB
users, bins, measurements (time series), alerts, trucks, drivers, routes (stops embarques), reports, collection_schedule, notifications,
predictions, anomalies, model_versions.

## Endpoints (prefixe /api/v1)
Documentation interactive : http://localhost:4000/docs. Liste : [docs/api.md](../docs/api.md).

## Temps reel (Socket.IO)
Evenements : bin:update, alert:new, alert:update, route:update, report:new, notification:new, bin:prediction, bin:anomaly.

## Securite
MongoDB avec authentification (MONGO_INITDB_ROOT_USERNAME/PASSWORD), non expose publiquement en production. Validation Zod + garde anti-injection NoSQL.
