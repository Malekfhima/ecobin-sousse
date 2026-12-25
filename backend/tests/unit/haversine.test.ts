import { describe, it, expect } from 'vitest';
import { haversineKm } from '../../src/modules/routes/algorithms/haversine.js';

describe('haversineKm', () => {
  it('distance between same point is 0', () => {
    expect(haversineKm(35.8, 10.6, 35.8, 10.6)).toBe(0);
  });
  it('approx distance Sousse-Tunis ~140km', () => {
    const d = haversineKm(35.8256, 10.6369, 36.8065, 10.1815);
    expect(d).toBeGreaterThan(100);
    expect(d).toBeLessThan(180);
  });
});