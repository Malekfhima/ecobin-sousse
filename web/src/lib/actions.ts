import { api } from './api';
import { fromBin, fromDriver, fromTruck, toPlan } from './mappers';
import type { BinInput, DriverInput, ReportState, RoutePlan, TruckInput } from '@/types';
import { RESOURCES, type Resource } from './resources';

type Refresh = (...resources: Resource[]) => Promise<void>;

/** Toutes les ecritures : chacune appelle l'API, puis recharge ce qu'elle a change. */
export function createActions(refresh: Refresh, role: keyof typeof RESOURCES) {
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
}

export type Actions = ReturnType<typeof createActions>;
