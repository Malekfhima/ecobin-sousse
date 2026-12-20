import { useCallback, useEffect, useState } from 'react';
import { computeBinStatus, INITIAL_STATE } from '../data/seedData';
import { apiUrl, getToken, api } from '../lib/api';
import { getSocket, reconnectSocket } from '../lib/socket';
import {
  AlertItem,
  Bin,
  CitizenReport,
  CollectionRoute,
  Driver,
  EcoSousseState,
  ReportState,
} from '../types';

const STORAGE_KEY = 'ecosousse_iot_state_v1';

// ---- Backend <-> web mappers ----
function mapBin(b: any): Bin {
  const lat = Number(b.lat);
  const lng = Number(b.lng);
  const x = Math.round(((lng - 10.59) / (10.65 - 10.59)) * 100);
  const y = Math.round(((35.85 - lat) / (35.85 - 35.82)) * 100);
  const temp = Number(b.temp_c ?? 25);
  const delta = b.temp_delta_per_min;
  const tempDelta =
    delta == null
      ? '0,0 °C / min'
      : `${Number(delta) >= 0 ? '+' : ''}${Number(delta).toFixed(1).replace('.', ',')} °C / min`;
  return {
    id: b.id,
    district: b.district as any,
    address: b.address,
    wasteType: (b.waste_type ?? 'Ordures ménagères') as any,
    capacityL: b.capacity_l as any,
    fill: Number(b.fill_pct ?? 0),
    temp,
    tempDelta,
    battery: Number(b.battery_v ?? 4),
    lastSeen: b.last_seen
      ? new Date(b.last_seen).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
      : '',
    lat,
    lng,
    x: Math.max(0, Math.min(100, x)),
    y: Math.max(0, Math.min(100, y)),
    status: b.status as any,
    history24h: [],
  };
}

function mapAlert(a: any): AlertItem {
  const type = a.type === 'FULL' ? 'CRITICAL_FILL' : a.type;
  const state =
    a.status === 'NEW' ? 'NEW' : a.status === 'IN_PROGRESS' ? 'IN_PROGRESS' : 'RESOLVED';
  return {
    id: String(a.id),
    binId: a.bin_id,
    type: type as any,
    title: `${a.address ?? a.bin_id} — ${a.type}`,
    detail: a.type,
    timestamp: a.created_at ? new Date(a.created_at).toLocaleString('fr-FR') : '',
    reactionTime: '',
    state: state as any,
  };
}

function mapReport(r: any): CitizenReport {
  const statusMap: Record<string, ReportState> = {
    RECEIVED: 'Reçu',
    IN_PROGRESS: 'En traitement',
    RESOLVED: 'Résolu',
  };
  return {
    id: r.tracking_number ?? String(r.id),
    binId: r.bin_id ?? '',
    title: r.type ?? 'Signalement',
    message: r.description ?? '',
    gps: r.gps_lat ? `${r.gps_lat}, ${r.gps_lng}` : '',
    author: '',
    time: r.created_at
      ? new Date(r.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
      : '',
    state: statusMap[r.status] ?? 'Reçu',
    imageUrl: r.photo_url ?? undefined,
    imageAlt: '',
    district: 'Centre',
  };
}
const THEME_KEY = 'ecosousse_theme_v1';

function loadInitialState(): EcoSousseState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as EcoSousseState;
    if (!parsed || !Array.isArray(parsed.bins) || parsed.bins.length === 0) {
      return INITIAL_STATE;
    }
    return parsed;
  } catch {
    return INITIAL_STATE;
  }
}

export function useEcoSousseStore() {
  const [token, setTokenState] = useState<string | null>(() => getToken());
  const [state, setState] = useState<EcoSousseState>(loadInitialState);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  // Listen for login/logout to refresh token
  useEffect(() => {
    const handler = () => {
      setTokenState(getToken());
      reconnectSocket();
    };
    window.addEventListener('ecosousse:auth', handler);
    return () => window.removeEventListener('ecosousse:auth', handler);
  }, []);

  // Sync with backend (same DB for web + mobile) when VITE_API_URL + token present
  useEffect(() => {
    if (!apiUrl) return;
    if (!token) return;
    let cancelled = false;
    async function load() {
      try {
        const [binsRes, alertsRes, reportsRes] = await Promise.all([
          api.get('/api/v1/bins'),
          api.get('/api/v1/alerts'),
          api.get('/api/v1/reports'),
        ]);
        if (cancelled) return;
        setState((prev) => ({
          ...prev,
          bins: (binsRes?.data || []).map(mapBin),
          alerts: (alertsRes?.data || []).map(mapAlert),
          reports: (reportsRes?.data || []).map(mapReport),
        }));
      } catch (e) {
        // eslint-disable-next-line no-console
        console.warn('backend sync failed', e);
      }
    }
    load();
    const s = getSocket();
    if (s) {
      const handler = () => load();
      s.on('bin:update', handler);
      s.on('alert:new', handler);
      s.on('alert:update', handler);
      s.on('report:new', handler);
      return () => {
        cancelled = true;
        s.off('bin:update', handler);
        s.off('alert:new', handler);
        s.off('alert:update', handler);
        s.off('report:new', handler);
      };
    }
    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  const toggleDarkMode = useCallback(() => {
    setDarkMode((prev) => !prev);
  }, []);

  const resetDemoData = useCallback(() => {
    setState(INITIAL_STATE);
  }, []);

  const addOrUpdateBin = useCallback((binData: Omit<Bin, 'status' | 'history24h'> & { history24h?: number[] }) => {
    const exists = state.bins.some((b) => b.id === binData.id);
    if (apiUrl && getToken()) {
      const payload = {
        id: binData.id,
        address: binData.address,
        district: binData.district,
        capacity_l: binData.capacityL,
        waste_type: binData.wasteType,
        height_cm: 100,
        dead_zone_cm: 5,
        lat: binData.lat,
        lng: binData.lng,
      };
      const req = exists
        ? api.put(`/api/v1/bins/${binData.id}`, payload)
        : api.post('/api/v1/bins', payload);
      req.catch(() => {});
    }
    setState((prev) => {
      const status = computeBinStatus(binData.fill, binData.temp);
      const exists = prev.bins.some((b) => b.id === binData.id);
      const newBin: Bin = {
        ...binData,
        status,
        history24h:
          binData.history24h ??
          [
            Math.max(5, binData.fill - 42),
            Math.max(8, binData.fill - 35),
            Math.max(10, binData.fill - 28),
            Math.max(12, binData.fill - 21),
            Math.max(15, binData.fill - 15),
            Math.max(18, binData.fill - 9),
            Math.max(20, binData.fill - 4),
            binData.fill,
          ],
      };
      const bins = exists
        ? prev.bins.map((b) => (b.id === binData.id ? newBin : b))
        : [newBin, ...prev.bins];
      return { ...prev, bins };
    });
  }, [state.bins]);

  const deleteBin = useCallback((binId: string) => {
    if (apiUrl && getToken()) api.del(`/api/v1/bins/${binId}`).catch(() => {});
    setState((prev) => ({
      ...prev,
      bins: prev.bins.filter((b) => b.id !== binId),
      alerts: prev.alerts.filter((a) => a.binId !== binId),
    }));
  }, []);

  const assignAlert = useCallback((alertId: string, driverName: string) => {
    setState((prev) => ({
      ...prev,
      alerts: prev.alerts.map((a) =>
        a.id === alertId
          ? { ...a, state: 'IN_PROGRESS', assignedDriverName: driverName }
          : a
      ),
    }));
  }, []);

  const resolveAlert = useCallback((alertId: string) => {
    if (apiUrl && getToken()) api.patch(`/api/v1/alerts/${alertId}`, { status: 'RESOLVED' }).catch(() => {});
    setState((prev) => {
      const target = prev.alerts.find((a) => a.id === alertId);
      if (!target || target.state === 'RESOLVED') return prev;
      const updatedBins =
        target.type === 'FIRE'
          ? prev.bins.map((b) =>
              b.id === target.binId
                ? {
                    ...b,
                    temp: 25.0,
                    tempDelta: '0,0 °C / min',
                    status: computeBinStatus(b.fill, 25.0),
                  }
                : b
            )
          : prev.bins;
      return {
        ...prev,
        bins: updatedBins,
        alerts: prev.alerts.map((a) =>
          a.id === alertId ? { ...a, state: 'RESOLVED' } : a
        ),
        resolvedTodayCount: prev.resolvedTodayCount + 1,
      };
    });
  }, []);

  const addAlert = useCallback((alert: AlertItem) => {
    setState((prev) => ({
      ...prev,
      alerts: [alert, ...prev.alerts],
    }));
  }, []);

  const addOrUpdateDriver = useCallback((driver: Driver) => {
    setState((prev) => {
      const exists = prev.drivers.some((d) => d.id === driver.id);
      const drivers = exists
        ? prev.drivers.map((d) => (d.id === driver.id ? driver : d))
        : [driver, ...prev.drivers];
      return { ...prev, drivers };
    });
  }, []);

  const deleteDriver = useCallback((driverId: string) => {
    setState((prev) => ({
      ...prev,
      drivers: prev.drivers.filter((d) => d.id !== driverId),
    }));
  }, []);

  const updateReportState = useCallback((reportId: string, nextState: ReportState) => {
    setState((prev) => ({
      ...prev,
      reports: prev.reports.map((r) =>
        r.id === reportId ? { ...r, state: nextState } : r
      ),
    }));
  }, []);

  const addBinToRoute = useCallback((binId: string) => {
    setState((prev) => {
      if (prev.activeRoute.stops.some((s) => s.binId === binId)) return prev;
      const bin = prev.bins.find((b) => b.id === binId);
      if (!bin) return prev;
      const priority: 'P1' | 'P2' = bin.status === 'FIRE' ? 'P1' : 'P2';
      const nextStops =
        priority === 'P1'
          ? [{ binId, priority, collected: false }, ...prev.activeRoute.stops]
          : [...prev.activeRoute.stops, { binId, priority, collected: false }];
      return {
        ...prev,
        activeRoute: {
          ...prev.activeRoute,
          stops: nextStops,
          distanceKm: Number((prev.activeRoute.distanceKm + 1.8).toFixed(1)),
          durationMin: prev.activeRoute.durationMin + 9,
        },
      };
    });
  }, []);

  const saveOptimizedRoute = useCallback((route: CollectionRoute) => {
    setState((prev) => ({
      ...prev,
      activeRoute: route,
      drivers: prev.drivers.map((d) =>
        d.id === route.driverId
          ? {
              ...d,
              status: 'En tournée',
              todayRoute: `${route.id} (${route.stops.length} bacs)`,
              lastActivity: 'À l’instant',
            }
          : d
      ),
    }));
  }, []);

  const startDriverRoute = useCallback(() => {
    setState((prev) => ({
      ...prev,
      activeRoute: {
        ...prev.activeRoute,
        status: 'EN_COURS',
      },
    }));
  }, []);

  const markStopCollected = useCallback((binId: string) => {
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;
    setState((prev) => {
      const updatedStops = prev.activeRoute.stops.map((s) =>
        s.binId === binId ? { ...s, collected: true, collectedAt: hhmm } : s
      );
      const allDone = updatedStops.every((s) => s.collected);
      const updatedBins = prev.bins.map((b) =>
        b.id === binId
          ? {
              ...b,
              fill: 8,
              temp: 24.0,
              tempDelta: '0,0 °C / min',
              status: 'OK' as const,
              lastSeen: hhmm,
              history24h: [...b.history24h.slice(1), 8],
            }
          : b
      );
      const hadActiveAlert = prev.alerts.some(
        (a) => a.binId === binId && a.state !== 'RESOLVED' && a.type !== 'LOW_BATTERY'
      );
      const updatedAlerts = prev.alerts.map((a) =>
        a.binId === binId && a.state !== 'RESOLVED' && a.type !== 'LOW_BATTERY'
          ? { ...a, state: 'RESOLVED' as const }
          : a
      );
      return {
        ...prev,
        bins: updatedBins,
        alerts: updatedAlerts,
        resolvedTodayCount: prev.resolvedTodayCount + (hadActiveAlert ? 1 : 0),
        activeRoute: {
          ...prev.activeRoute,
          stops: updatedStops,
          status: allDone ? 'TERMINÉE' : 'EN_COURS',
        },
      };
    });
  }, []);

  const acknowledgeFire = useCallback(() => {
    setState((prev) => ({
      ...prev,
      fireAcknowledgedByDriver: true,
      alerts: prev.alerts.map((a) =>
        a.type === 'FIRE' && a.state === 'NEW'
          ? {
              ...a,
              state: 'IN_PROGRESS',
              assignedDriverName: prev.activeRoute.driverName,
            }
          : a
      ),
    }));
  }, []);

  const reportTruckIssue = useCallback((message: string) => {
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;
    setState((prev) => ({
      ...prev,
      truckIssueReports: [
        {
          id: `INC-${Date.now().toString().slice(-4)}`,
          truckId: prev.activeRoute.truckId,
          driverName: prev.activeRoute.driverName,
          message,
          createdAt: hhmm,
        },
        ...prev.truckIssueReports,
      ],
    }));
  }, []);

  const activeAlertsCount = state.alerts.filter((a) => a.state !== 'RESOLVED').length;

  return {
    state,
    darkMode,
    activeAlertsCount,
    toggleDarkMode,
    resetDemoData,
    addOrUpdateBin,
    deleteBin,
    assignAlert,
    resolveAlert,
    addAlert,
    addOrUpdateDriver,
    deleteDriver,
    updateReportState,
    addBinToRoute,
    saveOptimizedRoute,
    startDriverRoute,
    markStopCollected,
    acknowledgeFire,
    reportTruckIssue,
  };
}
