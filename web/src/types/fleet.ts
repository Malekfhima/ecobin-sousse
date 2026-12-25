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

export interface TruckIssue {
  id: string;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
}
