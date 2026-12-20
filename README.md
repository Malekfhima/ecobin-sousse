# SmartWaste IoT Sousse / EcoBin

Plateforme municipale de gestion intelligente des déchets à Sousse : supervision de 25 bacs IoT, alertes incendie, optimisation de tournées et interface chauffeur mobile.

## Arborescence

```
ecobin-sousse/
├── web/        # App web Vite + React (Admin + Chauffeur)
│   ├── design/ # Écrans Stitch (Admin + Chauffeur)
│   ├── src/
│   ├── index.html
│   ├── package.json
│   └── ...
├── mobile/     # App mobile des habitants (Expo, à venir)
│   └── design/ # Écrans Stitch Habitants
├── backend/    # (vide pour l'instant)
├── firmware/   # (vide pour l'instant)
├── docs/       # (vide pour l'instant)
├── .gitignore
└── README.md
```

## Commandes

```bash
cd web && npm install && npm run dev
cd mobile && npx expo start
cd backend && npm install && npm run migrate && npm run seed && npm run dev
```