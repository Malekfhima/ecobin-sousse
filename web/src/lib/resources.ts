import { api } from './api';
import { toAlert, toBin, toDriver, toReport, toRoute, toAnomaly, toPrediction, toTruck, toTruckIssue } from './mappers';
import type { AlertItem, Anomaly, Bin, CitizenReport, CollectionRoute, Driver, Prediction, Truck, TruckIssue } from '@/types';

export interface AppData {
  bins: Bin[];
  alerts: AlertItem[];
  drivers: Driver[];
  trucks: Truck[];
  reports: CitizenReport[];
  /** Toutes les tournees (admin) ou celles du chauffeur connecte. */
  routes: CollectionRoute[];
  /** Tournee du chauffeur connecte. */
  myRoute: CollectionRoute | null;
  truckIssues: TruckIssue[];
  predictions: Prediction[];
  /** Anomalies ouvertes. */
  anomalies: Anomaly[];
}

export const EMPTY: AppData = {
  bins: [], alerts: [], drivers: [], trucks: [], reports: [], routes: [], myRoute: null, truckIssues: [],
  predictions: [], anomalies: [],
};

const list = async <T>(path: string, map: (x: any) => T): Promise<T[]> => ((await api.get(path)).data as any[]).map(map);

export const FETCHERS: { [K in keyof AppData]: () => Promise<AppData[K]> } = {
  bins: () => list('/bins?limit=1000', toBin),
  alerts: () => list('/alerts', toAlert),
  drivers: () => list('/drivers', toDriver),
  trucks: () => list('/trucks', toTruck),
  reports: () => list('/reports', toReport),
  routes: () => list('/routes', toRoute),
  myRoute: async () => {
    const { data } = await api.get('/routes/today');
    return data && toRoute(data);
  },
  predictions: () => list('/predictions', toPrediction),
  anomalies: () => list('/anomalies?status=OPEN', toAnomaly),
  truckIssues: async () =>
    ((await api.get('/notifications')).data as any[]).filter((n) => n.type === 'TRUCK_ISSUE').map(toTruckIssue),
};

export type Resource = keyof AppData;

/** Un chauffeur n'a pas acces aux ressources d'administration. */
export const RESOURCES: Record<'admin' | 'driver', Resource[]> = {
  admin: ['bins', 'alerts', 'drivers', 'trucks', 'reports', 'routes', 'truckIssues', 'predictions', 'anomalies'],
  driver: ['bins', 'alerts', 'myRoute', 'routes'],
};

/** Ressources a recharger quand le serveur emet l'evenement. */
export const EVENTS: Record<string, Resource[]> = {
  'alert:new': ['alerts'],
  'alert:update': ['alerts'],
  'route:update': ['routes', 'myRoute', 'drivers', 'trucks'],
  'report:new': ['reports'],
  'notification:new': ['truckIssues'],
  'bin:prediction': ['predictions', 'anomalies'],
  'bin:anomaly': ['anomalies'],
};
