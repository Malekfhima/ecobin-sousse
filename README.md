# EcoSousse / EcoBin

Gestion intelligente des déchets à Sousse : suivi des bacs connectés en temps réel, alertes incendie,
tournées de collecte optimisées et signalements des habitants.

| Dossier | Contenu |
|---|---|
| `backend/` | API REST, MQTT et Socket.IO (Node, Express, MongoDB) |
| `web/` | Espace municipalité et espace chauffeur (React, Vite) |
| `mobile/` | Application des habitants (Expo) |
| `ai-service/` | Prévision du remplissage et anomalies des capteurs (Python, FastAPI) |
| `iot/` | [Bac connecté](iot/README.md) : programme ESP32, câblage Wokwi, boîtier 3D |
| `mosquitto/` | Configuration du broker MQTT pour Docker |
| `docs/` | [Documentation](docs/README.md), dont l'[architecture](docs/architecture.md) |

Les dossiers `web/design/` et `mobile/design/` contiennent les maquettes d'origine : ne pas les modifier.

## Démarrer en développement

Prérequis : Node.js 22 ou plus, MongoDB 7 ou plus et un broker MQTT sur le port 1883 (installés, ou via Docker).

```bash
# 1. API : http://localhost:4000 (documentation sur /docs)
cd backend
npm install
cp .env.example .env      # à la première installation, puis changer JWT_SECRET
npm run dev

# 2. Web : http://localhost:3000
cd web
npm install
cp .env.example .env
npm run dev

# 3. Analyse IA : port 8100, Python 3.13 ou plus
# Démarrée automatiquement par « npm run dev » du backend (journal : ai-service/ai.log).
# À la main, depuis la racine : ./ai-service/dev.sh

# 4. Mobile
cd mobile
npm install
cp .env.example .env
npx expo start            # ou « npm run web » pour le navigateur
```

Base de données, au choix dans `backend/.env` :

- **Docker** (valeur de `.env.example`) : lancez d'abord `docker compose up -d mongo mosquitto` à la racine ;
- **MongoDB installé sur la machine** : `MONGODB_URI=mongodb://127.0.0.1:27018/smartwaste?replicaSet=rs0&directConnection=true`,
  et `npm run dev` démarre la base tout seul.

Pour lancer aussi l'API dans Docker : `docker compose up -d --build`.

## Première utilisation

Aucune donnée de démonstration n'est fournie.

1. Sur le web, cliquez sur « Première installation » pour créer l'administrateur (possible une seule fois).
2. Ajoutez les bacs, les camions et les chauffeurs. Chaque chauffeur reçoit un compte.
3. Les habitants créent leur compte depuis l'application mobile.
4. Sans capteurs réels, simulez des mesures : `cd backend && npm run simulate`
   (`npm run simulate -- --fire BIN-001` déclenche un incendie).

## Analyse IA et jumeau 3D

- **Analyse IA** : remplissage prévu à 6, 12 et 24 h, délai avant qu'un bac soit plein, anomalies des capteurs.
  Sans modèle entraîné, la prévision prolonge le rythme récent du bac. L'entraînement demande 14 jours de mesures.
- **Jumeau 3D** : ville en 3D avec bacs, tournées, zones et camions. Elle demande `VITE_MAPBOX_TOKEN` dans `web/.env` ;
  sans jeton, la carte 2D et le bac en 3D restent disponibles.

Pour essayer l'IA sans attendre 14 jours : `cd backend && npm run demo:history` ajoute 30 jours de mesures simulées
aux bacs existants (`npm run demo:history -- --clear` les retire). Un modèle entraîné dessus est signalé
« Mode démonstration » : ses scores ne disent rien de sa précision réelle.

## Vérifier

Depuis la racine :

```bash
npm run lint     # types de backend, web et mobile
npm test         # tests du backend, puis de l'IA
npm run build    # backend et web
```

Les autres commandes communes (`npm run setup`, `dev:backend`, `dev:web`, `dev:mobile`, `dev:ai`) sont dans `package.json`.
