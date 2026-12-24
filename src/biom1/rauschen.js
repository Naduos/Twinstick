// Weiche, immer gleiche Flecken von 0 bis 1. Nur mit Grundrechenarten, damit Karten online auf jedem Rechner gleich sind.
import { streu } from '../kern/pixel/farben.js';

export function rauschen(x, y, s) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
  const a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (streu(i, j, s) * (1 - a) + streu(i + 1, j, s) * a) * (1 - b) + (streu(i, j + 1, s) * (1 - a) + streu(i + 1, j + 1, s) * a) * b;
}
