# Infrastructure

`docker-compose.yml`, à la racine :

| Service | Rôle |
|---|---|
| `mongo` | MongoDB 7, replica set `rs0`, port 27017 (local seulement). Clé et replica set créés au premier démarrage |
| `mosquitto` | Broker MQTT, ports 1883 (MQTT) et 9001 (WebSocket) |
| `backend` | API, port 4000, attend que MongoDB soit prêt |
| `ai` | Service IA, joignable seulement par le backend |

Mosquitto accepte les connexions anonymes : à protéger avant une mise en production.
Un Mosquitto local peut remplacer le conteneur sur le port 1883.
