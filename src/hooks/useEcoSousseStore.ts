import { useCallback, useEffect, useState } from 'react';
import { computeBinStatus, INITIAL_STATE } from '../data/seedData';
import {
  AlertItem,
  Bin,
  CollectionRoute,
  Driver,
  EcoSousseState,
  ReportState,
} from '../types';

const STORAGE_KEY = 'ecosousse_iot_state_v1';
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
  }, []);

  const deleteBin = useCallback((binId: string) => {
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
