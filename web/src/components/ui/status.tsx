/** Badges metier : un seul endroit pour les libelles et couleurs d'etat. */
import {
  AlertOctagon, AlertTriangle, BatteryWarning, CheckCircle2, Clock, Flame, Navigation, PauseCircle, Wrench, XCircle,
  type LucideIcon,
} from 'lucide-react';
import type { AnomalySeverity, Prediction, Recommendation } from '@/types';
import type { AlertState, AlertType, BinStatus, DriverStatus, ReportState, RouteStatus, TruckStatus } from '@/types';
import { Badge, type Tone } from '@/components/ui';

type Meta = { label: string; tone: Tone; icon: LucideIcon };

export const BIN_STATUS: Record<BinStatus, Meta> = {
  OK: { label: 'Disponible', tone: 'success', icon: CheckCircle2 },
  WARNING: { label: 'À surveiller', tone: 'warning', icon: AlertTriangle },
  CRITICAL: { label: 'Plein', tone: 'critical', icon: AlertOctagon },
  FIRE: { label: 'Incendie', tone: 'fire', icon: Flame },
};

export const ALERT_TYPE: Record<AlertType, Meta> = {
  FIRE: { label: 'Incendie', tone: 'fire', icon: Flame },
  FULL: { label: 'Bac plein', tone: 'critical', icon: AlertOctagon },
  LOW_BATTERY: { label: 'Batterie faible', tone: 'warning', icon: BatteryWarning },
};

export const ALERT_STATE: Record<AlertState, Meta> = {
  NEW: { label: 'Nouvelle', tone: 'critical', icon: Clock },
  IN_PROGRESS: { label: 'En cours', tone: 'warning', icon: Navigation },
  RESOLVED: { label: 'Résolue', tone: 'success', icon: CheckCircle2 },
};

export const REPORT_STATE: Record<ReportState, Meta> = {
  RECEIVED: { label: 'Reçu', tone: 'critical', icon: Clock },
  IN_PROGRESS: { label: 'En traitement', tone: 'warning', icon: Wrench },
  RESOLVED: { label: 'Résolu', tone: 'success', icon: CheckCircle2 },
};

export const ROUTE_STATUS: Record<RouteStatus, Meta> = {
  PLANNED: { label: 'Planifiée', tone: 'info', icon: Clock },
  IN_PROGRESS: { label: 'En cours', tone: 'warning', icon: Navigation },
  FINISHED: { label: 'Terminée', tone: 'success', icon: CheckCircle2 },
  CANCELLED: { label: 'Remplacée', tone: 'neutral', icon: XCircle },
};

export const CREW_STATUS: Record<DriverStatus | TruckStatus, Meta> = {
  'En tournée': { label: 'En tournée', tone: 'info', icon: Navigation },
  Disponible: { label: 'Disponible', tone: 'success', icon: CheckCircle2 },
  'Hors service': { label: 'Hors service', tone: 'critical', icon: PauseCircle },
  Révision: { label: 'Révision', tone: 'warning', icon: Wrench },
};

export const RECOMMENDATION: Record<Recommendation, Meta> = {
  NOW: { label: 'À collecter maintenant', tone: 'critical', icon: AlertOctagon },
  TODAY: { label: 'Sous 12 h', tone: 'warning', icon: Clock },
  TOMORROW: { label: 'Sous 24 h', tone: 'info', icon: Clock },
  NONE: { label: 'Pas urgent', tone: 'neutral', icon: CheckCircle2 },
};

export const SEVERITY: Record<AnomalySeverity, Meta> = {
  HIGH: { label: 'Élevée', tone: 'critical', icon: AlertOctagon },
  MEDIUM: { label: 'Moyenne', tone: 'warning', icon: AlertTriangle },
  LOW: { label: 'Faible', tone: 'neutral', icon: AlertTriangle },
};

export const NO_PREDICTION: Record<NonNullable<Prediction['reason']>, string> = {
  NO_DATA: 'Aucune mesure reçue',
  SENSOR_OFFLINE: 'Capteur silencieux',
  TOO_SHORT: 'Moins de 3 h de mesures',
};

export function StatusBadge({ meta }: { meta: Meta }) {
  return <Badge tone={meta.tone} icon={meta.icon}>{meta.label}</Badge>;
}
