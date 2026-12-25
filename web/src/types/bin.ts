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
