// Im Koop: der dunkle Umriss außen um den ganzen Roboter in der Farbe seines Spielers. Die Linien innen bleiben dunkel.
import { alsZahl, leinwand, maleFigur } from '../kern/pixel/bilder.js';
import { REIHEN, UMRISS } from '../kern/pixel/farben.js';

const GROESSE = 48, TON = 4;           // auch der Panzer mit 46 Bildpunkten passt hinein und behält rundum Luft
const DUNKEL = alsZahl(UMRISS);

// lagen: Bilder { b, h, punkte } von unten nach oben, alle mit derselben Mitte. punkte: eine Zahl pro Bildpunkt, 0 = leer
// Ergebnis: n x n Zahlen, farbe an jedem dunklen Punkt am äußeren Rand, sonst 0
export function randVon(lagen, farbe, n = GROESSE) {
  const alles = new Uint32Array(n * n), rand = new Uint32Array(n * n);
  for (const { b, h, punkte } of lagen) {
    const links = (n - b) / 2, oben = (n - h) / 2;
    for (let i = 0; i < punkte.length; i++) if (punkte[i]) alles[(Math.floor(i / b) + oben) * n + (i % b) + links] = punkte[i];
  }
  for (let i = n; i < n * n - n; i++) {
    if (alles[i] === DUNKEL && !(alles[i - 1] && alles[i + 1] && alles[i - n] && alles[i + n])) rand[i] = farbe;
  }
  return rand;
}

const gelesen = new WeakMap();         // Figur: ihre Bildpunkte, damit jede nur einmal gelesen wird
function lies(f) {
  let l = gelesen.get(f);
  if (!l) gelesen.set(f, (l = { b: f.b, h: f.h, punkte: new Uint32Array(f.bild.getContext('2d').getImageData(0, 0, f.b, f.h).data.buffer) }));
  return l;
}

// Pro Farbe nur das letzte Bild. Alle Drehungen von Ketten und Oberkörper zusammen wären zu viele zum Merken.
const letztes = new Map();
export function maleSpielerrand(ctx, figuren, x, y, farbe) {
  let r = letztes.get(farbe);
  if (!r) letztes.set(farbe, (r = { b: GROESSE, h: GROESSE, bild: leinwand(GROESSE, GROESSE), figuren: [] }));
  if (figuren.length !== r.figuren.length || figuren.some((f, i) => f !== r.figuren[i])) {
    const stift = r.bild.getContext('2d'), daten = stift.createImageData(GROESSE, GROESSE);
    new Uint32Array(daten.data.buffer).set(randVon(figuren.map(lies), alsZahl(REIHEN[farbe][TON])));
    stift.putImageData(daten, 0, 0);
    r.figuren = figuren;
  }
  maleFigur(ctx, r, x, y);
}
