import { describe, it, expect } from 'vitest';
import { evaluateAlerts } from '../../src/modules/alerts/rules.js';

describe('evaluateAlerts', () => {
  const th = { full: 80, fireTemp: 60, fireDelta: 3, lowBattery: 3.6 };
  it('returns FIRE when temp and delta exceed thresholds', () => {
    const r = evaluateAlerts({ fill_pct: 50, temp_c: 65, temp_delta_per_min: 4, battery_v: 3.9 }, th);
    expect(r).toContain('FIRE');
  });
  it('returns FULL when fill >= 80', () => {
    const r = evaluateAlerts({ fill_pct: 85, temp_c: 30, temp_delta_per_min: 0.5, battery_v: 3.9 }, th);
    expect(r).toContain('FULL');
  });
  it('returns LOW_BATTERY when battery < 3.6', () => {
    const r = evaluateAlerts({ fill_pct: 10, temp_c: 30, temp_delta_per_min: 0.5, battery_v: 3.2 }, th);
    expect(r).toContain('LOW_BATTERY');
  });
  it('returns empty when normal', () => {
    const r = evaluateAlerts({ fill_pct: 30, temp_c: 30, temp_delta_per_min: 0.5, battery_v: 3.9 }, th);
    expect(r).toEqual([]);
  });
});