# SmartWaste IoT Sousse — Backend

Node.js + TypeScript + Express + MongoDB (replica set) + MQTT + Socket.IO.

## Prerequis
- Node.js 20+
- MongoDB 7 (replica set rs0) via Docker ou local
- Mosquitto (MQTT) sur le port 1883

## Installation
```bash
cd backend
npm install
cp .env.example .env
# demarrer la base (depuis la racine du projet)
docker compose up -d mongo mongo-init mosquitto
npm run db:init
npm run seed
npm run dev
```

## Scripts
- `npm run dev` : serveur en watch
- `npm run build && npm start` : production
- `npm run db:init` : creation des collections et index
- `npm run migrate` : alias de db:init
- `npm run seed` : donnees de demo
- `npm run simulate` : simulateur MQTT
- `npm test` : tests Vitest + Supertest
- `npm run lint` : tsc --noEmit

## Variables d'environnement
Voir `.env.example`. Points cles : MONGODB_URI, MONGODB_DB, MQTT_URL, JWT_SECRET, CORS_ORIGINS.

## Comptes de demo
- Admin : admin@sousse.tn / admin123
- Chauffeur : driver1..3@sousse.tn / driver123
- Citoyen : citizen@sousse.tn / citizen123

## Collections MongoDB
users, bins, measurements (time series), alerts, trucks, drivers, routes (stops embarques), reports, collection_schedule, notifications.

## Endpoints (prefixe /api/v1)
Identiques a la version precedente (voir docs/DOCUMENTATION.txt).

## Temps reel (Socket.IO)
Evenements : bin:update, alert:new, alert:update, route:update, report:new, notification:new.

## Securite
MongoDB avec authentification (MONGO_INITDB_ROOT_USERNAME/PASSWORD), non expose publiquement en production. Validation Zod + garde anti-injection NoSQL.