import type { BinStatus, ReportStatus, ReportType } from '../types';
import { colors } from '../theme';

export interface Tone {
  label: string;
  color: string;
  background: string;
}

export const BIN_STATUS: Record<BinStatus, Tone> = {
  OK: { label: 'Disponible', color: colors.primary, background: colors.primarySoft },
  WARNING: { label: 'Bientôt plein', color: colors.warning, background: colors.warningSoft },
  CRITICAL: { label: 'Plein', color: colors.danger, background: colors.dangerSoft },
  FIRE: { label: 'Incendie', color: colors.onColor, background: colors.danger },
};

export const REPORT_STATUS: Record<ReportStatus, Tone> = {
  RECEIVED: { label: 'Reçu', color: colors.accent, background: colors.accentSoft },
  IN_PROGRESS: { label: 'En traitement', color: colors.warning, background: colors.warningSoft },
  RESOLVED: { label: 'Résolu', color: colors.primary, background: colors.primarySoft },
};

export const REPORT_TYPES: Record<ReportType, string> = {
  OVERFLOW: 'Bac débordant',
  DAMAGED: 'Bac endommagé',
  SMELL: 'Odeur persistante',
  OTHER: 'Autre problème',
};

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export const formatDistance = (meters: number) =>
  meters < 1000 ? `${Math.round(meters / 10) * 10} m` : `${(meters / 1000).toFixed(1).replace('.', ',')} km`;
