// Bodenmuster: welche Leuchtplatten gefährlich werden. Ein Muster besteht aus mehreren Wellen hintereinander.
// Jede Welle füllt ihre Platten erst mit Rot (WARNUNG), dann leuchten sie auf und machen Schaden (HEISS).
//   wellen      so viele kommen nacheinander, je eine Zahl für Phase 1 und 2
//   takt        Schritte von einer Welle zur nächsten
//   trifft(i, j, w, nr) => true, wenn die Platte in Welle w dazugehört. nr zählt mit, wie oft Muster kamen
import { MITTE, PLATTE, plattenmitte } from './halle.js';

export const WARNUNG = 90, HEISS = 14, AUSKLANG = 16;        // Schritte, 60 = eine Sekunde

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

export const MUSTER = {
  schachbrett: { wellen: [2, 3], takt: 80, trifft: (i, j, w, nr) => ((i >> 1) + (j >> 1) + w + nr) % 2 === 0 },
  ringe: { wellen: [5, 5], takt: 40, trifft: (i, j, w) => ring(i, j) === w },
  streifen: { wellen: [6, 6], takt: 50, trifft: (i, j, w, nr) => ((nr % 2 ? i : j) >> 1) % 3 === w % 3 },
  tortenstuecke: { wellen: [6, 6], takt: 60, trifft: (i, j, w) => (tortenstueck(i, j) + 8 - (w % 8)) % 4 < 2 },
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
