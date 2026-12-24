// Prüft die fertige Map: Wohin kommt ein Roboter, und wie weit ist es?
import { imWeg } from '../kern/kollision.js';

const SCHRITT = 20;                // Abstand der Messpunkte in Pixeln
const RADIUS = 14;                 // kleiner als ein Roboter, damit die Messpunkte auch in engen Kurven liegen

// Entfernungen vom Start in Schritten. Mit anderen Werten für schritt und radius prüfen die Tests genauer.
export function messeWege(welt, schritt = SCHRITT, radius = RADIUS) {
  const breite = Math.round(welt.breite / schritt) + 1, hoehe = Math.round(welt.hoehe / schritt) + 1;
  const weit = new Int32Array(breite * hoehe).fill(-1), vorher = new Int32Array(breite * hoehe).fill(-1);
  const z = { welt, einrichtung: welt.einrichtung }, frei = (x, y) => !imWeg(z, x, y, radius);
  const n = Math.round(welt.start.y / schritt) * breite + Math.round(welt.start.x / schritt);
  const schlange = [n];
  weit[n] = 0;
  for (let i = 0; i < schlange.length; i++) {
    const m = schlange[i], x = m % breite, y = Math.floor(m / breite);
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const a = x + dx, b = y + dy, k = b * breite + a;
      if (a < 0 || b < 0 || a >= breite || b >= hoehe || weit[k] >= 0) continue;
      if (!frei(a * schritt, b * schritt)) continue;
      weit[k] = weit[m] + 1; vorher[k] = m;
      schlange.push(k);
    }
  }
  const punkt = (k) => ({ x: (k % breite) * schritt, y: Math.floor(k / breite) * schritt });
  // Erreichbarer Punkt, der einer Stelle am nächsten liegt, innerhalb eines Rechtecks
  const naechster = (r, x, y) => {
    let best = -1, d = Infinity;
    for (let j = Math.ceil(r.y / schritt); j * schritt <= r.y + r.h; j++) {
      for (let i = Math.ceil(r.x / schritt); i * schritt <= r.x + r.b; i++) {
        const k = j * breite + i, e = (i * schritt - x) ** 2 + (j * schritt - y) ** 2;
        if (weit[k] >= 0 && e < d) { d = e; best = k; }
      }
    }
    return best;
  };
  const wegZu = (k) => { const w = []; for (; k >= 0; k = vorher[k]) w.push(punkt(k)); return w.reverse(); };
  return { weit, punkt, naechster, wegZu };
}
