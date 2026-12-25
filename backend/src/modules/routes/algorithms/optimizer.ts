/**
 * Ordonne les arrets d'une tournee : plus proche voisin, puis amelioration 2-opt.
 *
 * Indices de `cost` : 0 = depot de depart, 1..n = arrets, n+1 = depot d'arrivee.
 * Les `priorityCount` premiers arrets (incendies) restent en tete, dans leur ordre.
 * Renvoie les indices des arrets (0..n-1) dans l'ordre de visite.
 */
export function optimizeOrder(cost: number[][], stopCount: number, priorityCount = 0): number[] {
  const priority = Array.from({ length: priorityCount }, (_, i) => i);
  const startNode = priorityCount > 0 ? priorityCount : 0;
  const rest = nearestNeighbour(cost, startNode, stopCount, priorityCount);
  return [...priority, ...twoOpt(cost, rest, startNode, stopCount + 1)];
}

function nearestNeighbour(cost: number[][], startNode: number, stopCount: number, from: number): number[] {
  const remaining = new Set(Array.from({ length: stopCount - from }, (_, i) => i + from));
  const order: number[] = [];
  let current = startNode;
  while (remaining.size) {
    let best = -1;
    for (const stop of remaining) {
      if (best === -1 || cost[current][stop + 1] < cost[current][best + 1]) best = stop;
    }
    order.push(best);
    remaining.delete(best);
    current = best + 1;
  }
  return order;
}

function pathCost(cost: number[][], order: number[], startNode: number, endNode: number): number {
  let total = 0;
  let current = startNode;
  for (const stop of order) {
    total += cost[current][stop + 1];
    current = stop + 1;
  }
  return total + cost[current][endNode];
}

/** Compare le cout complet, car la matrice OSRM peut etre asymetrique (sens uniques). */
function twoOpt(cost: number[][], initial: number[], startNode: number, endNode: number): number[] {
  let order = initial;
  let best = pathCost(cost, order, startNode, endNode);
  let improved = true;
  while (improved) {
    improved = false;
    for (let i = 0; i < order.length - 1; i++) {
      for (let j = i + 1; j < order.length; j++) {
        const candidate = [...order.slice(0, i), ...order.slice(i, j + 1).reverse(), ...order.slice(j + 1)];
        const c = pathCost(cost, candidate, startNode, endNode);
        if (c < best - 1e-9) {
          order = candidate;
          best = c;
          improved = true;
        }
      }
    }
  }
  return order;
}
