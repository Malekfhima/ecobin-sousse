# API et messages

Documentation interactive : <http://localhost:4000/docs>. Le serveur utilise le port 4000 par défaut.

## REST (préfixe `/api/v1`)

```text
Auth :
  POST   /auth/login
  POST   /auth/register
  POST   /auth/forgot-password       envoie un code par e-mail (admin, habitant)
  POST   /auth/reset-password        { email, code, new_password }
  GET    /auth/me                    (auth)
  POST   /auth/change-password       (auth)
  PUT    /auth/users/:id/password    (admin)

Bins :
  GET    /bins                       (optionnel auth, filtres query)
  GET    /bins/nearest?lat=&lng=&limit=
  GET    /bins/:id
  GET    /bins/:id/history
  POST   /bins                       (admin)
  PUT    /bins/:id                   (admin)
  DELETE /bins/:id                   (admin)

Alerts :
  GET    /alerts                     (admin, chauffeur)
  PATCH  /alerts/:id                 (admin)
  POST   /alerts/:id/assign          (admin)
  POST   /alerts/:id/acknowledge     (chauffeur)

Routes :
  POST   /routes/optimize            (admin ; preview: true = calcul sans envoi)
  GET    /routes/today               (chauffeur)
  GET    /routes                     (admin, chauffeur)
  GET    /routes/:id                 (admin, chauffeur)
  PATCH  /routes/:id/start           (admin ou chauffeur de la tournee)
  PATCH  /routes/:id/finish          (admin ou chauffeur de la tournee)
  PATCH  /routes/:id/stops/:binId/collect (admin ou chauffeur de la tournee)

Drivers :
  GET/POST/PUT/DELETE /drivers       (admin)
  POST   /drivers/me/truck-issues    (chauffeur)

Trucks :
  GET/POST/PUT/DELETE /trucks        (admin)

Reports :
  POST   /reports                    (auth, multipart photo)
  GET    /reports/mine               (auth)
  GET    /reports                    (admin)
  PATCH  /reports/:id                (admin)

Schedule :
  GET    /schedule?district=         (optionnel auth)

Notifications :
  GET    /notifications              (auth)
  PATCH  /notifications/:id/read     (auth)

KPIs :
  GET    /kpis/summary?days=30       (admin)

Predictions et anomalies (admin) :
  GET    /predictions                (derniere prediction de chaque bac)
  GET    /predictions/summary
  GET    /predictions/model          (modele en service et ses scores)
  GET    /predictions/bins/:id
  POST   /predictions/fill           (relance l'analyse)
  POST   /predictions/train          {source: measurements | synthetic}
  GET    /anomalies?status=&bin_id=
  GET    /anomalies/:id
  PATCH  /anomalies/:id              {status: RESOLVED | DISMISSED}

Autres :
  GET    /health
  GET    /docs                       (Swagger UI)
  GET    /uploads/<file>             (fichiers uploades)
```

## Temps réel (Socket.IO)

Événements : `bin:update`, `alert:new`, `alert:update`, `route:update`, `report:new`, `notification:new`,
`bin:prediction`, `bin:anomaly`.

Salons : `admin`, `driver:<id>`, `citizen`. Authentification par `handshake.auth.token`.

## MQTT (QoS 1)

| Topic | Contenu |
|---|---|
| `waste/bins/<id>/telemetry` | `bin_id`, `fill_pct`, `status`, `temp_c`, `temp_delta_per_min`, `battery_v`, `distance_cm`, `gps: {lat, lng}`, `timestamp` (ISO) |
| `waste/bins/<id>/alert/fire` | `bin_id`, `timestamp` (ISO) |

`simulated: true` (facultatif) marque une mesure de simulateur. Elle est enregistrée dans `meta.simulated`.
