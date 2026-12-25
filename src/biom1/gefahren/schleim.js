// Schleimlachen am Boden bremsen alle: Spieler und Gegner.
import { friereEin } from '../../kern/wirkungen.js';
import { lebende } from '../../kern/schaden.js';
import { LANGSAMER } from '../zustand.js';

export const imSchleim = (z, o) => (z.welt.schleim ?? []).some((l) => ((o.x - l.x) / l.rx) ** 2 + ((o.y - l.y) / l.ry) ** 2 < 1);

// Gegner bremst der Kern wie bei Frost. Jeden Schritt neu, damit es gleich aufhört, wenn sie draußen sind.
export function bremseGegner(z) {
  if (!z.welt.schleim?.length) return;
  for (const g of lebende(z.gegner)) if (imSchleim(z, g)) friereEin(z, g, { anteil: LANGSAMER, dauer: 2, eis: false });
}
