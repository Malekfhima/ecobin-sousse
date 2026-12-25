type Access = 'public' | 'auth' | 'admin' | 'driver' | 'staff';

const ACCESS_LABEL: Record<Access, string> = {
  public: 'Public',
  auth: 'Utilisateur connecté',
  admin: 'Administrateur',
  driver: 'Chauffeur',
  staff: 'Administrateur ou chauffeur',
};

/** [methode, chemin, acces, resume, exemple de corps] */
const ENDPOINTS: Array<[string, string, Access, string, object?]> = [
  ['post', '/auth/login', 'public', 'Connexion', { email: 'admin@sousse.tn', password: 'secret123' }],
  ['post', '/auth/register', 'public', 'Inscription (citoyen, ou premier administrateur)', { email: 'a@b.tn', password: 'secret123', name: 'Nom', role: 'citizen' }],
  ['post', '/auth/forgot-password', 'public', 'Recevoir un code par e-mail (administrateur ou habitant)', { email: 'a@b.tn' }],
  ['post', '/auth/reset-password', 'public', 'Choisir un nouveau mot de passe avec le code', { email: 'a@b.tn', code: '123456', new_password: 'nouveau' }],
  ['get', '/auth/me', 'auth', 'Utilisateur courant'],
  ['post', '/auth/change-password', 'auth', 'Changer son mot de passe', { current_password: 'ancien', new_password: 'nouveau' }],
  ['get', '/auth/users', 'admin', 'Liste des comptes'],
  ['post', '/auth/users', 'admin', 'Créer un compte', { email: 'a@b.tn', password: 'secret123', name: 'Nom', role: 'admin' }],
  ['put', '/auth/users/{id}/password', 'admin', 'Réinitialiser un mot de passe', { password: 'nouveau' }],
  ['get', '/bins', 'public', 'Liste des bacs (status, district, low_battery, page, limit)'],
  ['get', '/bins/nearest', 'public', 'Bacs disponibles les plus proches (lat, lng, limit)'],
  ['get', '/bins/{id}', 'public', 'Détail d’un bac'],
  ['get', '/bins/{id}/history', 'public', 'Mesures d’un bac (hours)'],
  ['post', '/bins', 'admin', 'Ajouter un bac', { id: 'BIN-001', address: 'Av. Habib Bourguiba', district: 'Centre', capacity_l: 1100, waste_type: 'Ordures ménagères', height_cm: 100, dead_zone_cm: 5, lat: 35.8256, lng: 10.6369 }],
  ['put', '/bins/{id}', 'admin', 'Modifier un bac', { address: 'Nouvelle adresse' }],
  ['delete', '/bins/{id}', 'admin', 'Supprimer un bac et ses alertes'],
  ['get', '/alerts', 'staff', 'Liste des alertes (status, bin_id)'],
  ['patch', '/alerts/{id}', 'admin', 'Changer l’état d’une alerte', { status: 'RESOLVED' }],
  ['post', '/alerts/{id}/assign', 'admin', 'Assigner à un chauffeur', { driver_id: '…' }],
  ['post', '/alerts/{id}/acknowledge', 'driver', 'Prendre l’alerte en charge'],
  ['post', '/routes/optimize', 'admin', 'Calculer une tournée (preview) ou l’envoyer', { driver_id: '…', truck_id: 'BEN-01', bin_ids: ['BIN-001'], preview: false }],
  ['get', '/routes', 'staff', 'Tournées (celles du chauffeur connecté, ou toutes)'],
  ['get', '/routes/today', 'driver', 'Tournée active, ou dernière terminée du jour'],
  ['get', '/routes/{id}', 'staff', 'Détail d’une tournée'],
  ['patch', '/routes/{id}/start', 'staff', 'Démarrer'],
  ['patch', '/routes/{id}/finish', 'staff', 'Clôturer'],
  ['patch', '/routes/{id}/stops/{binId}/collect', 'staff', 'Marquer un bac collecté'],
  ['get', '/drivers', 'admin', 'Liste des chauffeurs'],
  ['get', '/drivers/{id}', 'admin', 'Détail d’un chauffeur'],
  ['post', '/drivers', 'admin', 'Créer un chauffeur et son compte', { name: 'Nom', email: 'a@b.tn', password: 'secret123', phone: '+216 …', license: 'Permis C', truck_id: 'BEN-01' }],
  ['put', '/drivers/{id}', 'admin', 'Modifier un chauffeur', { status: 'Disponible' }],
  ['delete', '/drivers/{id}', 'admin', 'Supprimer un chauffeur et son compte'],
  ['post', '/drivers/me/truck-issues', 'driver', 'Signaler un problème de camion', { message: 'Voyant hydraulique allumé' }],
  ['get', '/trucks', 'admin', 'Liste des camions'],
  ['get', '/trucks/{id}', 'admin', 'Détail d’un camion'],
  ['post', '/trucks', 'admin', 'Ajouter un camion', { code: 'BEN-01', plate: '123 TU 4567', capacity_m3: 16 }],
  ['put', '/trucks/{id}', 'admin', 'Modifier un camion', { status: 'Révision' }],
  ['delete', '/trucks/{id}', 'admin', 'Supprimer un camion'],
  ['post', '/reports', 'auth', 'Envoyer un signalement (JSON, ou multipart avec le champ « photo »)', { type: 'OVERFLOW', description: '…', bin_id: 'BIN-001', lat: 35.82, lng: 10.63 }],
  ['get', '/reports/mine', 'auth', 'Mes signalements'],
  ['get', '/reports', 'admin', 'Tous les signalements'],
  ['patch', '/reports/{id}', 'admin', 'Changer l’état d’un signalement', { status: 'IN_PROGRESS' }],
  ['get', '/schedule', 'public', 'Jours de collecte (district)'],
  ['get', '/notifications', 'auth', 'Mes notifications'],
  ['patch', '/notifications/{id}/read', 'auth', 'Marquer comme lue'],
  ['get', '/kpis/summary', 'admin', 'Indicateurs (days)'],
  ['get', '/predictions', 'admin', 'Dernière prédiction de chaque bac (6, 12 et 24 h)'],
  ['get', '/predictions/summary', 'admin', 'Nombre de bacs à collecter maintenant, aujourd’hui, demain'],
  ['get', '/predictions/bins/{id}', 'admin', 'Prédiction d’un bac'],
  ['get', '/predictions/model', 'admin', 'Modèle utilisé et ses mesures de qualité'],
  ['post', '/predictions/fill', 'admin', 'Relancer l’analyse'],
  ['post', '/predictions/train', 'admin', 'Entraîner les modèles', { source: 'measurements' }],
  ['get', '/anomalies', 'admin', 'Anomalies des capteurs (status, bin_id)'],
  ['get', '/anomalies/{id}', 'admin', 'Détail d’une anomalie'],
  ['patch', '/anomalies/{id}', 'admin', 'Résoudre ou ignorer une anomalie', { status: 'RESOLVED' }],
];

const paths: Record<string, Record<string, object>> = {};
for (const [method, path, access, summary, example] of ENDPOINTS) {
  (paths[path] ??= {})[method] = {
    tags: [path.split('/')[1]],
    summary,
    description: `Accès : ${ACCESS_LABEL[access]}`,
    ...(access !== 'public' && { security: [{ bearer: [] }] }),
    parameters: [...path.matchAll(/\{(\w+)\}/g)].map(([, name]) => ({
      name, in: 'path', required: true, schema: { type: 'string' },
    })),
    ...(example && { requestBody: { content: { 'application/json': { example } } } }),
    responses: { default: { description: 'Succès : { data } ; erreur : { error: { code, message } }' } },
  };
}

export const swaggerDocument = {
  openapi: '3.0.0',
  info: { title: 'EcoSousse IoT API', version: '1.0.0' },
  servers: [{ url: '/api/v1' }],
  components: { securitySchemes: { bearer: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } } },
  paths,
};
