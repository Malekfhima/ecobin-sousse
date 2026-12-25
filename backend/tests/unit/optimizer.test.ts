import { describe, expect, it } from 'vitest';
import { fillFromDistance } from '../../src/modules/bins/status.js';
import { optimizeOrder } from '../../src/modules/routes/algorithms/optimizer.js';
import { decodePolyline } from '../../src/modules/routes/algorithms/osrm.js';

/** Matrice de couts pour des points sur une droite : depot, arrets..., depot. */
const line = (...xs: number[]) => {
  const nodes = [0, ...xs, 0];
  return nodes.map((a) => nodes.map((b) => Math.abs(a - b)));
};

describe('optimizeOrder', () => {
  it('visite chaque arret une seule fois, par le chemin le plus court', () => {
    const order = optimizeOrder(line(30, 10, 20), 3);
    expect([...order].sort()).toEqual([0, 1, 2]);
    expect(order).toEqual([1, 2, 0]);
  });
  it('garde les arrets prioritaires en tete', () => {
    expect(optimizeOrder(line(50, 10, 20), 3, 1)[0]).toBe(0);
  });
  it('gere zero et un arret', () => {
    expect(optimizeOrder(line(), 0)).toEqual([]);
    expect(optimizeOrder(line(5), 1)).toEqual([0]);
  });
});

it('decodePolyline (exemple de la documentation Google)', () => {
  expect(decodePolyline('_p~iF~ps|U_ulLnnqC_mqNvxq`@')).toEqual([[38.5, -120.2], [40.7, -120.95], [43.252, -126.453]]);
});

it('fillFromDistance borne le resultat entre 0 et 100', () => {
  expect(fillFromDistance(100, 100, 5)).toBe(0);
  expect(fillFromDistance(5, 100, 5)).toBe(100);
  expect(fillFromDistance(300, 100, 5)).toBe(0);
  expect(fillFromDistance(2, 100, 5)).toBe(100);
});
