import { useCallback, useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import { api, API_URL, errorMessage, getToken } from '../lib/api';
import {
  fromBin, fromDriver, fromTruck, toAlert, toBin, toDriver, toPlan, toReport, toRoute, toAnomaly, toPrediction, toTruck, toTruckIssue,
} from '../lib/mappers';
import type {
  AlertItem, Anomaly, Bin, BinInput, CitizenReport, CollectionRoute, Driver, DriverInput, Prediction, ReportState, RoutePlan, Truck,
  TruckInput, TruckIssue, User,
} from '../types';

interface AppData {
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

const EMPTY: AppData = {
  bins: [], alerts: [], drivers: [], trucks: [], reports: [], routes: [], myRoute: null, truckIssues: [],
  predictions: [], anomalies: [],
};

const list = async <T>(path: string, map: (x: any) => T): Promise<T[]> => ((await api.get(path)).data as any[]).map(map);

const FETCHERS: { [K in keyof AppData]: () => Promise<AppData[K]> } = {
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

type Resource = keyof AppData;

/** Un chauffeur n'a pas acces aux ressources d'administration. */
const RESOURCES: Record<'admin' | 'driver', Resource[]> = {
  admin: ['bins', 'alerts', 'drivers', 'trucks', 'reports', 'routes', 'truckIssues', 'predictions', 'anomalies'],
  driver: ['bins', 'alerts', 'myRoute', 'routes'],
};

/** Ressources a recharger quand le serveur emet l'evenement. */
const EVENTS: Record<string, Resource[]> = {
  'alert:new': ['alerts'],
  'alert:update': ['alerts'],
  'route:update': ['routes', 'myRoute', 'drivers', 'trucks'],
  'report:new': ['reports'],
  'notification:new': ['truckIssues'],
  'bin:prediction': ['predictions', 'anomalies'],
  'bin:anomaly': ['anomalies'],
};

const DEBOUNCE_MS = 300;

/**
 * Donnees partagees de l'application. L'API est la seule source de verite : chaque
 * action appelle le serveur puis recharge ce qui a change, et rejette en cas d'echec.
 */
export function useAppData(user: User) {
  const [data, setData] = useState<AppData>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [online, setOnline] = useState(false);
  const role = user.role === 'admin' ? 'admin' : 'driver';

  const refresh = useCallback(
    async (...wanted: Resource[]) => {
      const keys = wanted.filter((k) => RESOURCES[role].includes(k));
      // allSettled : une ressource en erreur ne doit pas vider toutes les autres.
      const results = await Promise.allSettled(keys.map((k) => FETCHERS[k]()));
      const patch: Partial<AppData> = {};
      let failure: unknown = null;
      results.forEach((r, i) => {
        if (r.status === 'fulfilled') Object.assign(patch, { [keys[i]]: r.value });
        else failure = r.reason;
      });
      setData((prev) => ({ ...prev, ...patch }));
      setError(failure ? errorMessage(failure) : null);
    },
    [role]
  );

  useEffect(() => {
    const refreshAll = () => refresh(...RESOURCES[role]).finally(() => setLoading(false));
    refreshAll();

    const socket = io(API_URL, { auth: { token: getToken() } });
    let connectedBefore = false;
    socket.on('connect', () => {
      setOnline(true);
      if (connectedBefore) refreshAll(); // rattrape ce qui a change pendant la coupure
      connectedBefore = true;
    });
    socket.on('disconnect', () => setOnline(false));

    // Une mesure ne concerne qu'un bac : on le met a jour sans tout recharger.
    socket.on('bin:update', (raw) => {
      const bin = toBin(raw);
      setData((prev) => ({ ...prev, bins: prev.bins.map((b) => (b.id === bin.id ? bin : b)) }));
    });

    // Les autres evenements arrivent parfois en rafale : on les regroupe.
    const pending = new Set<Resource>();
    let timer: number | undefined;
    for (const [event, resources] of Object.entries(EVENTS)) {
      socket.on(event, () => {
        resources.forEach((r) => pending.add(r));
        window.clearTimeout(timer);
        timer = window.setTimeout(() => {
          refresh(...pending);
          pending.clear();
        }, DEBOUNCE_MS);
      });
    }
    return () => {
      window.clearTimeout(timer);
      socket.disconnect();
    };
  }, [role, refresh]);

  const actions = useMemo(() => {
    /** Execute l'appel puis recharge les ressources touchees. */
    const mutate = async (call: Promise<unknown>, ...resources: Resource[]) => {
      await call;
      await refresh(...resources);
    };
    return {
      reload: () => refresh(...RESOURCES[role]),
      createBin: (bin: BinInput) => mutate(api.post('/bins', fromBin(bin)), 'bins'),
      updateBin: ({ id, ...bin }: BinInput) => {
        const { id: _id, ...body } = fromBin({ id, ...bin });
        return mutate(api.put(`/bins/${id}`, body), 'bins');
      },
      deleteBin: (id: string) => mutate(api.del(`/bins/${id}`), 'bins', 'alerts', 'predictions', 'anomalies'),
      assignAlert: (id: string, driverId: string) =>
        mutate(api.post(`/alerts/${id}/assign`, { driver_id: driverId }), 'alerts'),
      acknowledgeAlert: (id: string) => mutate(api.post(`/alerts/${id}/acknowledge`), 'alerts'),
      resolveAlert: (id: string) => mutate(api.patch(`/alerts/${id}`, { status: 'RESOLVED' }), 'alerts', 'bins'),
      createDriver: (d: DriverInput) => mutate(api.post('/drivers', fromDriver(d)), 'drivers', 'trucks'),
      updateDriver: (id: string, d: DriverInput) => mutate(api.put(`/drivers/${id}`, fromDriver(d)), 'drivers', 'trucks'),
      deleteDriver: (id: string) => mutate(api.del(`/drivers/${id}`), 'drivers', 'trucks'),
      resetPassword: (userId: string, password: string) => mutate(api.put(`/auth/users/${userId}/password`, { password })),
      createTruck: (t: TruckInput) => mutate(api.post('/trucks', fromTruck(t)), 'trucks'),
      updateTruck: (id: string, t: TruckInput) => mutate(api.put(`/trucks/${id}`, fromTruck(t)), 'trucks'),
      deleteTruck: (id: string) => mutate(api.del(`/trucks/${id}`), 'trucks', 'drivers'),
      setReportState: (id: string, status: ReportState) => mutate(api.patch(`/reports/${id}`, { status }), 'reports'),
      dismissTruckIssue: (id: string) => mutate(api.patch(`/notifications/${id}/read`), 'truckIssues'),
      refreshPredictions: () => mutate(api.post('/predictions/fill'), 'predictions', 'anomalies'),
      trainModel: (source: 'measurements' | 'synthetic') =>
        mutate(api.post('/predictions/train', { source }), 'predictions', 'anomalies'),
      closeAnomaly: (id: string, status: 'RESOLVED' | 'DISMISSED') =>
        mutate(api.patch(`/anomalies/${id}`, { status }), 'anomalies'),
      previewRoute: async (binIds: string[]): Promise<RoutePlan> =>
        toPlan((await api.post('/routes/optimize', { bin_ids: binIds, preview: true })).data),
      sendRoute: (binIds: string[], driverId: string, truckCode: string) =>
        mutate(api.post('/routes/optimize', { bin_ids: binIds, driver_id: driverId, truck_id: truckCode }), 'routes'),
      startRoute: (id: string) => mutate(api.patch(`/routes/${id}/start`), 'routes', 'myRoute'),
      finishRoute: (id: string) => mutate(api.patch(`/routes/${id}/finish`), 'routes', 'myRoute', 'drivers', 'trucks'),
      collectStop: (routeId: string, binId: string) =>
        mutate(api.patch(`/routes/${routeId}/stops/${binId}/collect`), 'myRoute', 'routes', 'bins', 'alerts'),
      reportTruckIssue: (message: string) => mutate(api.post('/drivers/me/truck-issues', { message })),
    };
  }, [refresh, role]);

  return { ...data, loading, error, online, actions };
}

export type Actions = ReturnType<typeof useAppData>['actions'];
