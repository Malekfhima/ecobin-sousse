export type Role = 'admin' | 'driver' | 'citizen';

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
}

export type AdminRoute = 'map' | 'alerts' | 'routes' | 'bins' | 'fleet' | 'reports' | 'kpis' | 'ai' | 'twin';
export type DriverScreen = 'home' | 'list' | 'navigation' | 'alerts' | 'fire-alert' | 'history' | 'summary';

/** [latitude, longitude] */
export type LatLng = [number, number];

export type BinStatus = 'OK' | 'WARNING' | 'CRITICAL' | 'FIRE';

export interface Bin {
  id: string;
  district: string;
  address: string;
  wasteType: string;
  capacityL: number;
  heightCm: number;
  deadZoneCm: number;
  fill: number;
  /** null : aucune mesure recue pour l'instant. */
  temp: number | null;
  tempDelta: number | null;
  battery: number | null;
  lastSeen: string | null;
  lat: number;
  lng: number;
  status: BinStatus;
}

export type BinInput = Pick<
  Bin,
  'id' | 'district' | 'address' | 'wasteType' | 'capacityL' | 'heightCm' | 'deadZoneCm' | 'lat' | 'lng'
>;

export type AlertType = 'FIRE' | 'FULL' | 'LOW_BATTERY';
export type AlertState = 'NEW' | 'IN_PROGRESS' | 'RESOLVED';

export interface AlertItem {
  id: string;
  binId: string;
  type: AlertType;
  state: AlertState;
  address: string | null;
  createdAt: string;
  acknowledgedAt: string | null;
  resolvedAt: string | null;
  driverName: string | null;
}

export type DriverStatus = 'En tournée' | 'Disponible' | 'Hors service';

export interface Driver {
  id: string;
  userId: string | null;
  name: string;
  license: string | null;
  phone: string | null;
  email: string | null;
  truckCode: string | null;
  status: DriverStatus;
}

export interface DriverInput {
  name: string;
  phone: string;
  email: string;
  license: string;
  truckCode: string;
  status: DriverStatus;
  /** Uniquement a la creation. */
  password?: string;
}

export type TruckStatus = 'En tournée' | 'Disponible' | 'Révision';

export interface Truck {
  id: string;
  code: string;
  plate: string;
  capacityM3: number;
  fuelPct: number;
  status: TruckStatus;
  driverName: string | null;
}

export type TruckInput = Pick<Truck, 'code' | 'plate' | 'capacityM3' | 'fuelPct' | 'status'>;

export type ReportState = 'RECEIVED' | 'IN_PROGRESS' | 'RESOLVED';

export interface CitizenReport {
  id: string;
  trackingNumber: string;
  binId: string | null;
  type: string;
  message: string | null;
  position: LatLng | null;
  author: string | null;
  createdAt: string;
  state: ReportState;
  imageUrl: string | null;
}

export interface RouteStop {
  binId: string;
  priority: 'P1' | 'P2';
  collected: boolean;
  collectedAt: string | null;
}

export interface RoutePlan {
  distanceKm: number;
  durationMin: number;
  fuelSavedL: number;
  binsAvoided: number;
  path: LatLng[];
  stops: RouteStop[];
}

export type RouteStatus = 'PLANNED' | 'IN_PROGRESS' | 'FINISHED' | 'CANCELLED';

export interface CollectionRoute extends RoutePlan {
  id: string;
  driverName: string;
  truckCode: string;
  date: string;
  status: RouteStatus;
}

export type Recommendation = 'NOW' | 'TODAY' | 'TOMORROW' | 'NONE';

export interface Prediction {
  binId: string;
  /** null : pas de prediction possible, voir `reason`. */
  method: 'model' | 'trend' | null;
  reason: 'NO_DATA' | 'SENSOR_OFFLINE' | 'TOO_SHORT' | null;
  fill6h: number | null;
  fill12h: number | null;
  fill24h: number | null;
  hoursToFull: number | null;
  recommendation: Recommendation;
  synthetic: boolean;
  generatedAt: string;
}

export type AnomalySeverity = 'LOW' | 'MEDIUM' | 'HIGH';

export interface Anomaly {
  id: string;
  binId: string;
  type: string;
  severity: AnomalySeverity;
  message: string;
  method: 'rule' | 'isolation_forest';
  detectedAt: string;
}

export interface ModelScore {
  mae: number;
  rmse: number;
  r2: number;
}

export interface AiModel {
  version: string;
  trainedAt: string;
  synthetic: boolean;
  bins: number;
  days: number;
  forecast: Array<{ horizon: string; selected: string; models: Record<string, ModelScore> }>;
  anomaly: { precision: number; recall: number } | null;
}

export interface AiStatus {
  model: AiModel | null;
  syntheticAllowed: boolean;
}

export interface TruckIssue {
  id: string;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
}

export interface Kpis {
  routesFinished: number;
  binsAvoided: number;
  kmSaved: number;
  fuelSavedL: number;
  fireReactionSeconds: number | null;
  fillHistory7d: Array<{ day: string; avgFill: number }>;
}
