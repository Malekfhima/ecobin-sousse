import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Navigation,
  PauseCircle,
  Key,
  Pencil,
  Search,
  Trash2,
  Truck as TruckIcon,
  UserCheck,
  UserPlus,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { Driver, DriverStatus, Truck } from '../../types';
import { api } from '../../lib/api';

interface AdminFleetManagerProps {
  drivers: Driver[];
  trucks: Truck[];
  searchQuery: string;
  onSaveDriver: (driver: Driver) => void;
  onDeleteDriver: (driverId: string) => void;
}

export const AdminFleetManager: React.FC<AdminFleetManagerProps> = ({
  drivers,
  trucks,
  searchQuery,
  onSaveDriver,
  onDeleteDriver,
}) => {
  const [activeTab, setActiveTab] = useState<'drivers' | 'trucks'>('drivers');
  const [tableState, setTableState] = useState<'data' | 'empty' | 'skeleton'>('data');
  const [localSearch, setLocalSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | DriverStatus>('all');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingDriver, setEditingDriver] = useState<Driver | null>(null);
  const [resetDriver, setResetDriver] = useState<Driver | null>(null);
  const [resetPwd, setResetPwd] = useState('');
  const [resetMsg, setResetMsg] = useState<string | null>(null);

  const [fName, setFName] = useState('');
  const [fPhone, setFPhone] = useState('');
  const [fEmail, setFEmail] = useState('');
  const [fLicense, setFLicense] = useState('Permis C');
  const [fTruck, setFTruck] = useState('BEN-01');
  const [fStatus, setFStatus] = useState<DriverStatus>('Disponible');
  const [fPassword, setFPassword] = useState('');

  const combinedQuery = (localSearch || searchQuery).trim().toLowerCase();

  const filteredDrivers = useMemo(() => {
    return drivers.filter((d) => {
      const matchesStatus = statusFilter === 'all' || d.status === statusFilter;
      const matchesText =
        !combinedQuery ||
        d.name.toLowerCase().includes(combinedQuery) ||
        d.phone.toLowerCase().includes(combinedQuery) ||
        d.truckId.toLowerCase().includes(combinedQuery);
      return matchesStatus && matchesText;
    });
  }, [drivers, statusFilter, combinedQuery]);

  const counts = useMemo(() => {
    return {
      total: drivers.length,
      onRoute: drivers.filter((d) => d.status === 'En tournée').length,
      available: drivers.filter((d) => d.status === 'Disponible').length,
    };
  }, [drivers]);

  const openAddDrawer = () => {
    setEditingDriver(null);
    setFName('');
    setFPhone('');
    setFEmail('');
    setFLicense('Permis C');
    setFTruck('BEN-02');
    setFStatus('Disponible');
    setFPassword('');
    setDrawerOpen(true);
  };

  const openEditDrawer = (driver: Driver) => {
    setEditingDriver(driver);
    setFName(driver.name);
    setFPhone(driver.phone);
    setFEmail(driver.email);
    setFLicense(driver.license);
    setFTruck(driver.truckId === 'Non assigné' ? 'BEN-02' : driver.truckId);
    setFStatus(driver.status);
    setDrawerOpen(true);
  };

  const handleResetPassword = (driver: Driver) => {
    setResetDriver(driver);
    setResetPwd('');
    setResetMsg(null);
  };

  const submitResetPassword = async () => {
    if (!resetDriver) return;
    if (!resetPwd || resetPwd.length < 6) { setResetMsg('Mot de passe trop court (6 min).'); return; }
    try {
      const users: any = await api.get('/api/v1/auth/users');
      const u = (users?.data || []).find((x: any) => x.email === resetDriver.email);
      if (!u) { setResetMsg('Utilisateur introuvable.'); return; }
      await api.put(`/api/v1/auth/users/${u.id}/password`, { password: resetPwd });
      setResetMsg('Mot de passe réinitialisé.');
      setTimeout(() => { setResetDriver(null); setResetPwd(''); setResetMsg(null); }, 800);
    } catch (e) {
      setResetMsg('Échec de la réinitialisation.');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fName.trim() || !fPhone.trim() || !fEmail.trim()) return;
    const parts = fName.trim().split(/\s+/);
    const initials =
      parts.length >= 2
        ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
        : fName.trim().slice(0, 2).toUpperCase();
    let userId: string | null = editingDriver ? null : null;
    if (!editingDriver && fPassword.trim().length >= 6) {
      try {
        const res: any = await api.post('/api/v1/auth/users', { email: fEmail.trim(), password: fPassword.trim(), name: fName.trim(), role: 'driver' });
        userId = res?.data?.id ?? null;
      } catch (e) {
        alert('Création du compte chauffeur échouée.');
        return;
      }
    }

    const driver: Driver = editingDriver
      ? {
          ...editingDriver,
          name: fName.trim(),
          initials,
          phone: fPhone.trim(),
          email: fEmail.trim(),
          license: fLicense,
          truckId: fStatus === 'Hors service' ? 'Non assigné' : fTruck,
          status: fStatus,
          lastActivity: 'À l’instant',
        }
      : {
          id: `DR-${Date.now().toString().slice(-3)}`,
          initials,
          name: fName.trim(),
          license: fLicense,
          code: `#CH-${Math.floor(125 + Math.random() * 80)}`,
          phone: fPhone.trim(),
          email: fEmail.trim(),
          truckId: fStatus === 'Hors service' ? 'Non assigné' : fTruck,
          status: fStatus,
          todayRoute: fStatus === 'En tournée' ? '#T-205 (3 bacs)' : 'En attente',
          lastActivity: 'À l’instant',
        };
    onSaveDriver(driver);
    setDrawerOpen(false);
  };

  return (
    <main className="flex-1 p-4 lg:p-6 flex flex-col gap-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl font-bold text-light-on-surface dark:text-dark-on-surface tracking-tight">
            Chauffeurs et camions
          </h1>
          <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
            Suivi des équipes de collecte et disponibilité de la flotte BEN-01 à BEN-05.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddDrawer}
          className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-light-primary text-light-on-primary text-sm font-semibold hover:opacity-95 whitespace-nowrap"
        >
          <UserPlus className="w-4 h-4" aria-hidden="true" />
          <span>Ajouter un chauffeur</span>
        </button>
      </div>

      {/* 3 Summary Cards */}
      <section aria-label="Résumé des chauffeurs" className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Chauffeurs total
            </p>
            <p className="font-headline text-2xl font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums mt-0.5">
              {counts.total}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-smart-accent-container text-on-smart-accent-container flex items-center justify-center">
            <Users className="w-5 h-5" aria-hidden="true" />
          </div>
        </div>

        <div className="bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              En tournée
            </p>
            <p className="font-headline text-2xl font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums mt-0.5">
              {counts.onRoute}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-eco-green-container text-on-eco-green-container flex items-center justify-center">
            <TruckIcon className="w-5 h-5" aria-hidden="true" />
          </div>
        </div>

        <div className="bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Disponibles
            </p>
            <p className="font-headline text-2xl font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums mt-0.5">
              {counts.available}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-warning-container text-on-warning-container flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
          </div>
        </div>
      </section>

      {/* Tabs + View State Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-light-outline-variant dark:border-dark-outline-variant pb-3">
        <div role="tablist" aria-label="Gestion flotte" className="flex items-center gap-2">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'drivers'}
            onClick={() => setActiveTab('drivers')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap ${
              activeTab === 'drivers'
                ? 'bg-navy-sidebar text-on-navy-sidebar'
                : 'bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
          >
            <UserCheck className="w-4 h-4" aria-hidden="true" />
            <span>Chauffeurs</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'trucks'}
            onClick={() => setActiveTab('trucks')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap ${
              activeTab === 'trucks'
                ? 'bg-navy-sidebar text-on-navy-sidebar'
                : 'bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
          >
            <TruckIcon className="w-4 h-4" aria-hidden="true" />
            <span>Camions</span>
          </button>
        </div>

        {activeTab === 'drivers' && (
          <div className="flex items-center gap-1" aria-label="Aperçu des états">
            {(
              [
                { id: 'data', label: 'Liste' },
                { id: 'empty', label: 'État vide' },
                { id: 'skeleton', label: 'Chargement' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTableState(opt.id)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap ${
                  tableState === opt.id
                    ? 'bg-light-surface-container dark:bg-dark-surface-container border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface'
                    : 'bg-light-surface-container-low dark:bg-dark-surface-container-low border-transparent text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* TAB 1: CHAUFFEURS */}
      {activeTab === 'drivers' && (
        <section aria-label="Liste des chauffeurs" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search
                className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Filtrer par nom, téléphone ou camion..."
                className="w-full pl-10 pr-3 py-2 rounded-xl bg-light-surface-container dark:bg-dark-surface-container border border-light-outline dark:border-dark-outline text-sm"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Statut :
              </span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | DriverStatus)}
                aria-label="Filtrer par statut chauffeur"
                className="rounded-xl bg-light-surface-container dark:bg-dark-surface-container border border-light-outline dark:border-dark-outline px-3 py-2 text-sm"
              >
                <option value="all">Tous les statuts</option>
                <option value="En tournée">En tournée</option>
                <option value="Disponible">Disponible</option>
                <option value="Hors service">Hors service</option>
              </select>
            </div>
          </div>

          {tableState === 'skeleton' ? (
            <div className="bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-4 flex flex-col gap-3 animate-pulse">
              <div className="h-10 rounded-lg bg-light-surface-container-high dark:bg-dark-surface-container-high" />
              <div className="h-12 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low" />
              <div className="h-12 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low" />
              <div className="h-12 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low" />
            </div>
          ) : tableState === 'empty' || filteredDrivers.length === 0 ? (
            <div className="bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-10 flex flex-col items-center justify-center text-center gap-3">
              <div className="w-12 h-12 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface-variant flex items-center justify-center">
                <Users className="w-6 h-6" aria-hidden="true" />
              </div>
              <div>
                <p className="font-headline text-base font-semibold">
                  Aucun chauffeur trouvé
                </p>
                <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                  Modifiez vos filtres ou ajoutez un nouveau chauffeur à l’équipe.
                </p>
              </div>
              <button
                type="button"
                onClick={openAddDrawer}
                className="px-4 py-2 rounded-xl bg-light-primary text-light-on-primary text-xs font-semibold"
              >
                Ajouter un chauffeur
              </button>
            </div>
          ) : (
            <div className="bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-light-surface-container-low dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant">
                    <tr>
                      <th className="px-4 py-3 text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Chauffeur
                      </th>
                      <th className="px-4 py-3 text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Téléphone
                      </th>
                      <th className="px-4 py-3 text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Camion
                      </th>
                      <th className="px-4 py-3 text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Statut
                      </th>
                      <th className="px-4 py-3 text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Tournée du jour
                      </th>
                      <th className="px-4 py-3 text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Dernière activité
                      </th>
                      <th className="px-4 py-3 text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                    {filteredDrivers.map((driver) => (
                      <tr key={driver.id}>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-3">
                            <span
                              className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 ${
                                driver.status === 'En tournée'
                                  ? 'bg-light-primary text-light-on-primary'
                                  : driver.status === 'Disponible'
                                  ? 'bg-eco-green-container text-on-eco-green-container'
                                  : 'bg-critical-container text-on-critical-container'
                              }`}
                            >
                              {driver.initials}
                            </span>
                            <div>
                              <p className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                                {driver.name}
                              </p>
                              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                                {driver.license} • {driver.code}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs tabular-nums whitespace-nowrap">
                          {driver.phone}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs whitespace-nowrap">
                          {driver.truckId}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          {driver.status === 'En tournée' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-smart-accent-container text-on-smart-accent-container text-xs font-semibold">
                              <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                              En tournée
                            </span>
                          )}
                          {driver.status === 'Disponible' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-eco-green-container text-on-eco-green-container text-xs font-semibold">
                              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                              Disponible
                            </span>
                          )}
                          {driver.status === 'Hors service' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-critical-container text-on-critical-container text-xs font-semibold">
                              <PauseCircle className="w-3.5 h-3.5" aria-hidden="true" />
                              Hors service
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs tabular-nums whitespace-nowrap">
                          {driver.todayRoute}
                        </td>
                        <td className="px-4 py-3 text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums whitespace-nowrap">
                          {driver.lastActivity}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditDrawer(driver)}
                              aria-label={`Modifier ${driver.name}`}
                              className="p-2 rounded-lg border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low"
                            >
                              <Pencil className="w-4 h-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleResetPassword(driver)}
                              aria-label={`Réinitialiser le mot de passe de ${driver.name}`}
                              className="p-2 rounded-lg border border-light-outline dark:border-dark-outline text-light-secondary hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low"
                            >
                              <Key className="w-4 h-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteDriver(driver.id)}
                              aria-label={`Supprimer ${driver.name}`}
                              className="p-2 rounded-lg border border-light-outline dark:border-dark-outline text-critical-red hover:bg-critical-container"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="px-4 py-3 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between">
                <p className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  Affichage de 1 à {filteredDrivers.length} sur {drivers.length} chauffeurs
                </p>
                <span className="px-2.5 py-1 rounded-lg bg-light-primary text-light-on-primary text-xs font-semibold tabular-nums">
                  1
                </span>
              </div>
            </div>
          )}
        </section>
      )}

      {/* TAB 2: CAMIONS */}
      {activeTab === 'trucks' && (
        <section
          aria-label="Liste des camions"
          className="bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl overflow-hidden shadow-sm"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-container-low dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant">
                <tr>
                  <th className="px-4 py-3 text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Camion
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Immatriculation
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                    Capacité
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                    Carburant
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Statut
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Chauffeur assigné
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                {trucks.map((truck) => (
                  <tr key={truck.id}>
                    <td className="px-4 py-3 font-mono text-xs font-semibold whitespace-nowrap">
                      {truck.id}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums whitespace-nowrap">
                      {truck.plate}
                    </td>
                    <td className="px-4 py-3 text-sm tabular-nums text-right whitespace-nowrap">
                      {truck.capacityM3} m³
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <span className="text-xs font-semibold tabular-nums">
                        {truck.fuelPct} %
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {truck.status === 'En tournée' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-smart-accent-container text-on-smart-accent-container text-xs font-semibold">
                          <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                          En tournée
                        </span>
                      )}
                      {truck.status === 'Disponible' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-eco-green-container text-on-eco-green-container text-xs font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          Disponible
                        </span>
                      )}
                      {truck.status === 'Révision' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-warning-container text-on-warning-container text-xs font-semibold">
                          <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
                          Révision
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm whitespace-nowrap">
                      {truck.driverName}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Side Drawer: Add/Edit Driver */}
      {drawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="driver-drawer-title"
          className="fixed inset-0 z-50 flex justify-end bg-navy-sidebar/60 backdrop-blur-xs"
        >
          <div className="w-full max-w-md bg-light-surface-container dark:bg-dark-surface-container h-full p-6 shadow-xl flex flex-col justify-between overflow-y-auto">
            <div className="flex flex-col gap-5">
              <div className="flex items-center justify-between border-b border-light-outline-variant dark:border-dark-outline-variant pb-4">
                <h2
                  id="driver-drawer-title"
                  className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface"
                >
                  {editingDriver
                    ? `Modifier ${editingDriver.name}`
                    : 'Ajouter un chauffeur'}
                </h2>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Fermer le panneau"
                  className="p-2 rounded-lg text-light-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              <form id="driver-form" onSubmit={handleSave} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                  <label htmlFor="f-name" className="text-xs font-semibold">
                    Nom complet
                  </label>
                  <input
                    id="f-name"
                    type="text"
                    required
                    value={fName}
                    onChange={(e) => setFName(e.target.value)}
                    placeholder="Ex : Anis Hammami"
                    className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline dark:border-dark-outline px-3 py-2 text-sm"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="f-phone" className="text-xs font-semibold">
                    Téléphone
                  </label>
                  <input
                    id="f-phone"
                    type="tel"
                    required
                    value={fPhone}
                    onChange={(e) => setFPhone(e.target.value)}
                    placeholder="+216 98 000 000"
                    className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline dark:border-dark-outline px-3 py-2 text-sm"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="f-email" className="text-xs font-semibold">
                    Adresse e-mail
                  </label>
                  <input
                    id="f-email"
                    type="email"
                    required
                    value={fEmail}
                    onChange={(e) => setFEmail(e.target.value)}
                    placeholder="chauffeur@sousse.tn"
                    className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline dark:border-dark-outline px-3 py-2 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label htmlFor="f-license" className="text-xs font-semibold">
                      Permis
                    </label>
                    <select
                      id="f-license"
                      value={fLicense}
                      onChange={(e) => setFLicense(e.target.value)}
                      className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline dark:border-dark-outline px-3 py-2 text-sm"
                    >
                      <option value="Permis C">Permis C</option>
                      <option value="Permis EC">Permis EC</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="f-truck" className="text-xs font-semibold">
                      Camion assigné
                    </label>
                    <select
                      id="f-truck"
                      value={fTruck}
                      onChange={(e) => setFTruck(e.target.value)}
                      className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline dark:border-dark-outline px-3 py-2 text-sm"
                    >
                      {trucks.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.id}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                {!editingDriver && (
                  <div className="flex flex-col gap-1">
                    <label htmlFor="f-password" className="text-xs font-semibold">
                      Mot de passe (compte chauffeur)
                    </label>
                    <input
                      id="f-password"
                      type="password"
                      value={fPassword}
                      onChange={(e) => setFPassword(e.target.value)}
                      placeholder="6 caractères min"
                      className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline dark:border-dark-outline px-3 py-2 text-sm"
                    />
                  </div>
                )}
                <div className="flex flex-col gap-1">
                  <label htmlFor="f-status" className="text-xs font-semibold">
                    Statut
                  </label>
                  <select
                    id="f-status"
                    value={fStatus}
                    onChange={(e) => setFStatus(e.target.value as DriverStatus)}
                    className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline dark:border-dark-outline px-3 py-2 text-sm"
                  >
                    <option value="Disponible">Disponible</option>
                    <option value="En tournée">En tournée</option>
                    <option value="Hors service">Hors service</option>
                  </select>
                </div>
              </form>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant">
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="px-4 py-2 rounded-xl border border-light-outline dark:border-dark-outline text-sm font-semibold"
              >
                Annuler
              </button>
              <button
                type="submit"
                form="driver-form"
                className="px-5 py-2 rounded-xl bg-light-primary text-light-on-primary text-sm font-semibold"
              >
                Enregistrer
              </button>
            </div>
          </div>
        </div>
      )}
      {resetDriver && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md bg-light-surface-container dark:bg-dark-surface-container rounded-xl p-6 shadow-xl">
            <h3 className="font-headline text-xl font-bold mb-4">Réinitialiser le mot de passe</h3>
            <p className="text-sm mb-3">Chauffeur : {resetDriver.name}</p>
            <input className="w-full rounded-xl border px-3 py-2 text-sm mb-2" type="password" placeholder="Nouveau mot de passe" value={resetPwd} onChange={(e) => setResetPwd(e.target.value)} />
            {resetMsg && <p className="text-xs mb-2">{resetMsg}</p>}
            <div className="flex justify-end gap-2 mt-2">
              <button type="button" onClick={() => setResetDriver(null)} className="px-4 py-2 rounded-xl border text-sm font-semibold">Annuler</button>
              <button type="button" onClick={submitResetPassword} className="px-4 py-2 rounded-xl bg-light-primary text-light-on-primary text-sm font-semibold">Valider</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
