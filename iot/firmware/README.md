# Firmware du bac (ESP32)

| Fichier | Rôle |
|---|---|
| `sketch/sketch.ino` | Programme : mesure, écran, LED, buzzer, envoi MQTT |
| `sketch/diagram.json` | Câblage simulé dans Wokwi |
| `sketch/libraries.txt` | Bibliothèques à installer |

Projet en ligne : <https://wokwi.com/projects/484377341349858305>. Après une modification dans Wokwi, recopiez les fichiers ici.

## Simulation

1. Lancez le backend, puis le relais : `npm run wokwi` (dans `backend/`).
2. Vérifiez que le bac `BIN-001` existe dans l'application, avec la même hauteur que `HAUTEUR`.
3. Démarrez la simulation dans Wokwi.

## Vrai matériel

Boîtier, câblage et différences avec la simulation : [hardware/README.md](../hardware/README.md).
Il faut aussi changer dans `sketch.ino` :

- le Wi-Fi (sans jamais commiter votre mot de passe) ;
- `BROKER` : le broker du projet, car le broker public est ouvert à tous ;
- `PREFIXE` et la ligne `simulated` : à retirer (le topic devient `waste/bins/<id>/telemetry`) ;
- la lecture de la batterie.
