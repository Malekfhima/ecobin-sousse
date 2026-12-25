# Analyse IA (`ai-service/`)

Python, FastAPI, port 8100. Le service lit MongoDB sans jamais y écrire. Le backend l'appelle toutes les
`AI_REFRESH_MINUTES`, enregistre les résultats et prévient l'administrateur.

**Prévision.** Tendance récente (référence), régression linéaire, Random Forest et XGBoost sont comparés à 6, 12 et 24 h.
Le meilleur sur la période de validation est gardé ; les scores affichés viennent des jours suivants, jamais vus.
Minimum : 14 jours et 500 mesures horaires. Sinon, la tendance récente est utilisée.

**Anomalies.** Des règles d'abord (capteur muet ou bloqué, valeurs impossibles, remplissage trop rapide), puis Isolation
Forest pour les comportements inhabituels. Ses scores viennent d'anomalies fabriquées.

**Données simulées.** Jamais utilisées pour l'entraînement si `AI_ALLOW_SYNTHETIC=false` (valeur de
`docker-compose.yml`). Sinon, le modèle est marqué `synthetic` et le web affiche « Mode démonstration » : ses scores ne
disent rien de sa précision réelle.

**Développement.** Lancé par `npm run dev` du backend (`backend/scripts/start-ai.sh`, journal dans `ai-service/ai.log`),
ou à la main avec `./ai-service/dev.sh`. Tests : `cd ai-service && .venv/bin/python -m pytest`.
