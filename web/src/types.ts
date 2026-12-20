export type Role = 'admin' | 'driver';

export type AdminRoute =
  | 'map'
  | 'alerts'
  | 'routes'
  | 'bins'
  | 'fleet'
  | 'reports'
  | 'kpis';

export type DriverRoute =
  | 'home'
  | 'list'
  | 'navigation'
  | 'fire-alert'
  | 'summary';

export type BinStatus = 'OK' | 'WARNING' | 'CRITICAL' | 'FIRE';

export type District = 'Centre' | 'Medina' | 'Boujaafar' | 'Khezama' | 'Sahloul';

export type WasteType = 'Ordures ménagères' | 'Recyclable / Plastique' | 'Verre';

export interface Bin {
  id: string;
  district: District;
  address: string;
  wasteType: WasteType;
  capacityL: 360 | 660 | 1100;
  fill: number;
  temp: number;
  tempDelta: string;
  battery: number;
  lastSeen: string;
  lat: number;
  lng: number;
  /** Map percentage coordinates (0-100) for the Sousse vector map */
  x: number;
  y: number;
  status: BinStatus;
  history24h: number[];
}

export type AlertType = 'FIRE' | 'CRITICAL_FILL' | 'LOW_BATTERY';
export type AlertState = 'NEW' | 'IN_PROGRESS' | 'RESOLVED';

export interface AlertItem {
  id: string;
  binId: string;
  type: AlertType;
  title: string;
  detail: string;
  timestamp: string;
  reactionTime: string;
  state: AlertState;
  assignedDriverName?: string;
}

export type DriverStatus = 'En tournée' | 'Disponible' | 'Hors service';

export interface Driver {
  id: string;
  initials: string;
  name: string;
  license: string;
  code: string;
  phone: string;
  email: string;
  truckId: string;
  status: DriverStatus;
  todayRoute: string;
  lastActivity: string;
}

export type TruckStatus = 'En tournée' | 'Disponible' | 'Révision';

export interface Truck {
  id: string;
  plate: string;
  capacityM3: number;
  tonnage: number;
  fuelPct: number;
  status: TruckStatus;
  driverName: string;
}

export type ReportState = 'Reçu' | 'En traitement' | 'Résolu';

export interface CitizenReport {
  id: string;
  binId: string;
  title: string;
  message: string;
  gps: string;
  author: string;
  time: string;
  state: ReportState;
  imageUrl?: string;
  imageAlt: string;
  district: District;
}

export interface RouteStop {
  binId: string;
  priority: 'P1' | 'P2';
  collected: boolean;
  collectedAt?: string;
}

export interface CollectionRoute {
  id: string;
  driverId: string;
  driverName: string;
  truckId: string;
  departureTime: string;
  distanceKm: number;
  durationMin: number;
  fuelSavedL: number;
  status: 'PLANIFIÉE' | 'EN_COURS' | 'TERMINÉE';
  stops: RouteStop[];
}

export interface EcoSousseState {
  bins: Bin[];
  alerts: AlertItem[];
  drivers: Driver[];
  trucks: Truck[];
  reports: CitizenReport[];
  activeRoute: CollectionRoute;
  resolvedTodayCount: number;
  fireAcknowledgedByDriver: boolean;
  truckIssueReports: Array<{
    id: string;
    truckId: string;
    driverName: string;
    message: string;
    createdAt: string;
  }>;
}
