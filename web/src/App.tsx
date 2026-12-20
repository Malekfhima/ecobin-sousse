import { useState } from 'react';
import { AdminAlertsCenter } from './components/admin/AdminAlertsCenter';
import { AdminBinsManager } from './components/admin/AdminBinsManager';
import { AdminCitizenReports } from './components/admin/AdminCitizenReports';
import { AdminFleetManager } from './components/admin/AdminFleetManager';
import { AdminKpisView } from './components/admin/AdminKpisView';
import { AdminMapDashboard } from './components/admin/AdminMapDashboard';
import { AdminRouteOptimizer } from './components/admin/AdminRouteOptimizer';
import { AdminShell } from './components/admin/AdminShell';
import { DriverApp } from './components/driver/DriverApp';
import { LoginView } from './components/LoginView';
import { useEcoSousseStore } from './hooks/useEcoSousseStore';
import { AdminRoute, Role } from './types';

type AppMode = 'login' | 'admin' | 'driver';

export default function App() {
  const {
    state,
    darkMode,
    activeAlertsCount,
    toggleDarkMode,
    addOrUpdateBin,
    deleteBin,
    assignAlert,
    resolveAlert,
    addOrUpdateDriver,
    deleteDriver,
    updateReportState,
    addBinToRoute,
    saveOptimizedRoute,
    startDriverRoute,
    markStopCollected,
    acknowledgeFire,
    reportTruckIssue,
  } = useEcoSousseStore();

  const [mode, setMode] = useState<AppMode>('login');
  const [adminRoute, setAdminRoute] = useState<AdminRoute>('map');
  const [searchQuery, setSearchQuery] = useState('');

  const handleLogin = (role: Role) => {
    setMode(role);
    setSearchQuery('');
  };

  const handleAdminNavigate = (nextRoute: AdminRoute) => {
    setAdminRoute(nextRoute);
    setSearchQuery('');
  };

  if (mode === 'login') {
    return (
      <LoginView activeBinsCount={state.bins.length} onLogin={handleLogin} />
    );
  }

  if (mode === 'driver') {
    return (
      <DriverApp
        bins={state.bins}
        route={state.activeRoute}
        fireAcknowledged={state.fireAcknowledgedByDriver}
        onStartRoute={startDriverRoute}
        onMarkCollected={markStopCollected}
        onAcknowledgeFire={acknowledgeFire}
        onReportIssue={reportTruckIssue}
        onSwitchToAdmin={() => setMode('admin')}
        onLogout={() => setMode('login')}
      />
    );
  }

  return (
    <AdminShell
      activeRoute={adminRoute}
      onNavigate={handleAdminNavigate}
      activeAlertsCount={activeAlertsCount}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      darkMode={darkMode}
      onToggleDarkMode={toggleDarkMode}
      onSwitchToDriver={() => setMode('driver')}
      onLogout={() => setMode('login')}
    >
      {adminRoute === 'map' && (
        <AdminMapDashboard
          bins={state.bins}
          searchQuery={searchQuery}
          activeRouteId={state.activeRoute.id}
          activeRouteBinIds={state.activeRoute.stops.map((s) => s.binId)}
          onAddBinToRoute={addBinToRoute}
          onGoToAlerts={() => handleAdminNavigate('alerts')}
        />
      )}

      {adminRoute === 'alerts' && (
        <AdminAlertsCenter
          alerts={state.alerts}
          drivers={state.drivers}
          resolvedTodayCount={state.resolvedTodayCount}
          searchQuery={searchQuery}
          onAssignAlert={assignAlert}
          onResolveAlert={resolveAlert}
        />
      )}

      {adminRoute === 'routes' && (
        <AdminRouteOptimizer
          bins={state.bins}
          drivers={state.drivers}
          trucks={state.trucks}
          activeRoute={state.activeRoute}
          searchQuery={searchQuery}
          onSaveRoute={saveOptimizedRoute}
          onOpenDriverView={() => setMode('driver')}
        />
      )}

      {adminRoute === 'bins' && (
        <AdminBinsManager
          bins={state.bins}
          searchQuery={searchQuery}
          onSaveBin={addOrUpdateBin}
          onDeleteBin={deleteBin}
        />
      )}

      {adminRoute === 'fleet' && (
        <AdminFleetManager
          drivers={state.drivers}
          trucks={state.trucks}
          searchQuery={searchQuery}
          onSaveDriver={addOrUpdateDriver}
          onDeleteDriver={deleteDriver}
        />
      )}

      {adminRoute === 'reports' && (
        <AdminCitizenReports
          reports={state.reports}
          truckIssueReports={state.truckIssueReports}
          searchQuery={searchQuery}
          onUpdateState={updateReportState}
        />
      )}

      {adminRoute === 'kpis' && <AdminKpisView bins={state.bins} />}
    </AdminShell>
  );
}
