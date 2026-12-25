import type { LatLng } from './geo';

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
