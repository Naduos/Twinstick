// Bodenmuster: welche Leuchtplatten gefährlich werden. Ein Muster besteht aus mehreren Wellen hintereinander.
// Jede Welle füllt ihre Platten erst mit Rot (WARNUNG), dann leuchten sie auf und machen Schaden (HEISS).
//   wellen      so viele kommen nacheinander, je eine Zahl für Phase 1 und 2
//   trifft(i, j, w, nr) => true, wenn die Platte in Welle w dazugehört. nr zählt mit, wie oft Muster kamen
import { MITTE, PLATTE, plattenmitte } from './halle.js';

export const WARNUNG = 100, HEISS = 14, AUSKLANG = 16;        // Schritte, 60 = eine Sekunde
export const TAKT = WARNUNG + HEISS + AUSKLANG;                    // von einer Welle zur nächsten

const W = Math.SQRT1_2;
const ACHTEL = [[1, 0], [W, W], [0, 1], [-W, W], [-1, 0], [-W, -W], [0, -1], [W, -W]];
const vonMitte = (i, j) => { const m = plattenmitte(i, j); return { x: m.x - MITTE.x, y: m.y - MITTE.y }; };

// In welchem der acht Tortenstücke liegt die Platte?
export function tortenstueck(i, j) {
  const v = vonMitte(i, j);
  let best = 0, weit = -Infinity;
  ACHTEL.forEach(([x, y], n) => { const d = v.x * x + v.y * y; if (d > weit + 1e-6) { weit = d; best = n; } });
  return best;
}

export function ring(i, j) {
  const v = vonMitte(i, j);
  return Math.max(0, Math.floor((Math.sqrt(v.x * v.x + v.y * v.y) - PLATTE) / (2 * PLATTE)));
}

// Jede Welle trifft etwa die Hälfte der Halle, und die nächste beginnt erst, wenn die vorige vorbei ist.
// So sind immer ungefähr gleich viele Platten sicher wie gefährlich, und bis zur nächsten sicheren ist es nie weit.
export const MUSTER = {
  schachbrett: { wellen: [2, 4], trifft: (i, j, w, nr) => ((i >> 1) + (j >> 1) + w + nr) % 2 === 0 },
  ringe: { wellen: [2, 4], trifft: (i, j, w, nr) => (ring(i, j) + w + nr) % 2 === 0 },
  streifen: { wellen: [4, 4], trifft: (i, j, w, nr) => (((nr % 4 < 2 ? i : j) + w) >> 1) % 2 === 0 },          // wandern pro Welle eine Platte weiter
  tortenstuecke: { wellen: [4, 4], trifft: (i, j, w, nr) => (tortenstueck(i, j) + w + nr) % 2 === 0 },
};

export const trifftPlatte = (welle, i, j) => MUSTER[welle.muster].trifft(i, j, welle.w, welle.nr);

// Wie weit eine Welle ist: warten, warnung (mit teil 0 bis 1), heiss, ausklang (mit teil) oder vorbei
export function zustandVon(welle, schritt) {
  const seit = schritt - welle.ab;
  if (seit < 0) return { was: 'warten', teil: 0 };
  if (seit < WARNUNG) return { was: 'warnung', teil: seit / WARNUNG };
  if (seit < WARNUNG + HEISS) return { was: 'heiss', teil: 1 };
  if (seit < WARNUNG + HEISS + AUSKLANG) return { was: 'ausklang', teil: (seit - WARNUNG - HEISS) / AUSKLANG };
  return { was: 'vorbei', teil: 1 };
}
