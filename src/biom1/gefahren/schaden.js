// Schaden der Umgebung, der über die Zeit wirkt. Anders als ein Treffer schützt er danach nicht vor weiteren Treffern,
// sonst wäre man im Schleim vor Gegnern sicher. Gibt false zurück, wenn das Ziel gerade geschützt ist.
import { verletze } from '../../kern/schaden.js';

export function zehre(z, ziel, menge) {
  const vorher = ziel.schonBis, zaehlt = verletze(z, ziel, menge);
  if (zaehlt && vorher !== undefined) ziel.schonBis = vorher;
  return zaehlt;
}
