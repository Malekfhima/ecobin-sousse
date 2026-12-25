import type { NavigatorScreenParams } from '@react-navigation/native';

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'driver' | 'citizen';
}

export type BinStatus = 'OK' | 'WARNING' | 'CRITICAL' | 'FIRE';

export interface Bin {
  id: string;
  address: string;
  district: string;
  waste_type: string;
  fill_pct: number;
  status: BinStatus;
  lat: number;
  lng: number;
  /** Present seulement dans la reponse de /bins/nearest. */
  distance_m?: number;
}

export type ReportType = 'OVERFLOW' | 'DAMAGED' | 'SMELL' | 'OTHER';
export type ReportStatus = 'RECEIVED' | 'IN_PROGRESS' | 'RESOLVED';

export interface Report {
  id: string;
  tracking_number: string;
  type: ReportType;
  bin_id: string | null;
  description: string | null;
  photo_url: string | null;
  status: ReportStatus;
  created_at: string;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string | null;
  read: boolean;
  created_at: string;
}

export interface CollectionSlot {
  id: string;
  district: string;
  day_of_week: string | number;
  time_of_day: string;
}

export type TabParams = {
  Accueil: undefined;
  Bacs: undefined;
  Signaler: { binId?: string } | undefined;
  Suivi: undefined;
  Profil: undefined;
};

export type StackParams = {
  Onboarding: undefined;
  Login: undefined;
  MotDePasseOublie: { email: string } | undefined;
  Main: NavigatorScreenParams<TabParams> | undefined;
  Notifications: undefined;
  Jours: undefined;
};

declare global {
  namespace ReactNavigation {
    interface RootParamList extends StackParams {}
  }
}
