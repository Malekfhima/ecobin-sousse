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
