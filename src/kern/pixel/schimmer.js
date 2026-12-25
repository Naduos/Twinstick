// Einzigartige Gegenstände: Das ganze Bild ist türkis getönt, und ein weißer Streifen läuft schräg darüber.
// Er liegt genau auf den Bildpunkten, seine Ränder sind gerastert.
import { leinwand } from './bilder.js';
import { REIHEN, UMRISS, raster } from './farben.js';

const RUNDE = 84, TEMPO = 0.036;       // alle 84 Bildpunkte ein Streifen, so viele Bildpunkte läuft er pro Millisekunde
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const T = REIHEN.tuerkis.map(rgb), DUNKEL = rgb(UMRISS);
const fertig = new Map();

// Mischt mit dem Türkis, das genauso hell ist
const toene = (f) => { const t = T[Math.min(5, Math.floor((f[0] * 0.3 + f[1] * 0.59 + f[2] * 0.11) / 49 + 0.9))]; return f.map((v, i) => v * 0.38 + t[i] * 0.62); };

function rechne(f, lauf, getoent) {
  const bild = leinwand(f.b, f.h), x = bild.getContext('2d'), daten = f.bild.getContext('2d').getImageData(0, 0, f.b, f.h), d = daten.data;
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3] || (d[i] === DUNKEL[0] && d[i + 1] === DUNKEL[1] && d[i + 2] === DUNKEL[2])) continue;       // der Umriss bleibt
    const px = (i / 4) % f.b, py = Math.floor(i / 4 / f.b), ab = Math.abs(px + py - lauf);
    if (ab <= 1 || (ab <= 3 && raster(px, py) < 0.8 - ab * 0.2)) d.set([255, 255, 255], i);
    else if (getoent) d.set(toene([d[i], d[i + 1], d[i + 2]]), i);
  }
  x.putImageData(daten, 0, 0);
  return { ...f, bild };
}

// f: fertiges Bild aus bilder.js, name: gleich für gleiche Bilder, getoent: false, wenn es schon türkis ist.
// Der Streifen läuft nach der Uhr, damit er auch in Menüs weiterläuft. Für die Spielregeln ist er egal.
export function schimmer(f, name, getoent = true) {
  const stelle = (Math.floor(performance.now() * TEMPO) % RUNDE) - 4, lauf = stelle > f.b + f.h + 4 ? -9 : stelle, k = `${name}/${lauf}`;
  if (!fertig.has(k)) fertig.set(k, rechne(f, lauf, getoent));
  return fertig.get(k);
}
