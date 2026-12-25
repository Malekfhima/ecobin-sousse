import type { LatLng } from './geo';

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
