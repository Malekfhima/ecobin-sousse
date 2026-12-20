export interface TelemetryInput {
  fill_pct: number;
  temp_c: number;
  temp_delta_per_min: number;
  battery_v: number;
}

export interface AlertThresholds {
  full: number;
  fireTemp: number;
  fireDelta: number;
  lowBattery: number;
}

export function evaluateAlerts(t: TelemetryInput, th: AlertThresholds): string[] {
  const types: string[] = [];
  if (t.temp_c >= th.fireTemp && t.temp_delta_per_min >= th.fireDelta) types.push('FIRE');
  if (t.fill_pct >= th.full) types.push('FULL');
  if (t.battery_v < th.lowBattery) types.push('LOW_BATTERY');
  return types;
}