// Eine Schicht für Effekte aus einzelnen Bildpunkten, zum Beispiel Feuer. Sie ist etwas größer als der Bildschirm, wandert
// mit der Kamera mit und merkt sich, was darin fliegt. Alles hier ist nur fürs Bild und gehört nicht zu z.
import { PIXEL, leinwand } from './bilder.js';
import { REIHEN } from './farben.js';

export const RAND = 40;                              // so weit reicht sie über den Bildschirm hinaus, in Bildpunkten
export const BREIT = 482 + 2 * RAND, HOCH = 272 + 2 * RAND;
const HOECHSTENS = 6;                                // so viele Schritte werden nach einem Ruckler nachgeholt

export const alsZahl = (f) => { const w = parseInt(f.slice(1), 16); return (0xff000000 | ((w & 255) << 16) | (w & 0xff00) | (w >> 16)) >>> 0; };
export const zahlen = (reihe) => REIHEN[reihe].map(alsZahl);

// Zufall nur fürs Bild. Der von z darf hier nie benutzt werden, sonst laufen Online-Spiele auseinander.
let saat = 12345;
export const zz = () => ((saat = (Math.imul(saat, 1664525) + 1013904223) >>> 0) / 4294967296);
export const zwischen = (a, b) => a + (b - a) * zz();

const leer = () => ({ x0: BREIT, y0: HOCH, x1: -1, y1: -1 });
export const dehne = (k, x, y) => {
  if (x < k.x0) k.x0 = x;
  if (x > k.x1) k.x1 = x;
  if (y < k.y0) k.y0 = y;
  if (y > k.y1) k.y1 = y;
};

// ox, oy: Bildpunkt der Welt oben links. feld: ein Wert pro Bildpunkt, warm: das Rechteck, in dem etwas davon über 0 ist.
export const neueSchicht = () => ({
  ox: 0, oy: 0, welt: null, schritt: null, feld: new Float32Array(BREIT * HOCH), warm: leer(), teile: [], gemalt: leer(), malt: null,
});

export function leere(s) {
  s.feld.fill(0); s.warm = leer(); s.teile = [];
}

// Schiebt die Schicht so, dass der Bildschirm wieder in der Mitte liegt. Was dabei hinausfällt, ist weg.
export function richteAus(s, links, oben) {
  const x = Math.floor(links / PIXEL) - s.ox, y = Math.floor(oben / PIXEL) - s.oy;
  if (x >= 0 && y >= 0 && x <= 2 * RAND && y <= 2 * RAND) return false;
  const dx = x - RAND, dy = y - RAND, { feld, warm } = s;
  s.ox += dx; s.oy += dy;
  s.feld = new Float32Array(BREIT * HOCH); s.warm = leer();
  for (let b = Math.max(warm.y0, dy, 0); b <= Math.min(warm.y1, HOCH - 1 + dy); b++) {
    for (let a = Math.max(warm.x0, dx, 0); a <= Math.min(warm.x1, BREIT - 1 + dx); a++) {
      const w = feld[b * BREIT + a];
      if (w > 0) { s.feld[(b - dy) * BREIT + a - dx] = w; dehne(s.warm, a - dx, b - dy); }
    }
  }
  return true;
}

// Bringt die Schicht auf den Stand von z und malt sie.
//   rechne(s, schritt)   ein Schritt weiter. Läuft nur, wenn auch das Spiel läuft, in Menüs steht alles still.
//                        Gibt false zurück, wenn sich am Bild nichts ändert
//   punkte(s, setze)     setze(x, y, farbe) in Bildpunkten der Welt, farbe aus alsZahl(...)
export function maleSchicht(ctx, z, bild, s, rechne, punkte) {
  if (s.welt !== z.welt) { leere(s); s.welt = z.welt; s.schritt = null; }
  let neu = richteAus(s, bild.links, bild.oben) || s.schritt === null;
  const ab = Math.max(z.schritt - HOECHSTENS, Math.min(s.schritt ?? z.schritt - 1, z.schritt));
  for (let n = ab + 1; n <= z.schritt; n++) if (rechne(s, n) !== false) neu = true;
  s.schritt = z.schritt;
  s.malt ??= (() => {
    const c = leinwand(BREIT, HOCH), x = c.getContext('2d'), daten = x.createImageData(BREIT, HOCH);
    return { c, x, daten, farben: new Uint32Array(daten.data.buffer) };
  })();
  if (neu) {
    const { x, daten, farben } = s.malt, alt = s.gemalt, k = leer();
    for (let b = alt.y0; b <= alt.y1; b++) farben.fill(0, b * BREIT + alt.x0, b * BREIT + alt.x1 + 1);
    punkte(s, (wx, wy, f) => {
      const a = Math.round(wx) - s.ox, b = Math.round(wy) - s.oy;
      if (a < 0 || b < 0 || a >= BREIT || b >= HOCH) return;
      farben[b * BREIT + a] = f;
      dehne(k, a, b);
    });
    const x0 = Math.min(alt.x0, k.x0), y0 = Math.min(alt.y0, k.y0), x1 = Math.max(alt.x1, k.x1), y1 = Math.max(alt.y1, k.y1);
    if (x1 >= x0) x.putImageData(daten, 0, 0, x0, y0, x1 - x0 + 1, y1 - y0 + 1);
    s.gemalt = k;
  }
  if (s.gemalt.x1 < 0) return;
  const m = ctx.getTransform(), g = PIXEL * m.a;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  const { x0, y0, x1, y1 } = s.gemalt, b = x1 - x0 + 1, h = y1 - y0 + 1;      // nur das Stück, in dem etwas ist
  ctx.drawImage(s.malt.c, x0, y0, b, h, Math.round((s.ox + x0) * g + m.e), Math.round((s.oy + y0) * g + m.f), Math.round(b * g), Math.round(h * g));
  ctx.setTransform(m);
}

// Kleine Teile, die herumfliegen: { x, y, vx, vy, dauer, fall }, x und y in Bildpunkten der Welt
export function bewegeTeile(s) {
  for (const p of s.teile) { p.alter++; p.x += p.vx; p.y += p.vy; p.vy += p.fall ?? 0; }
  s.teile = s.teile.filter((p) => p.alter < p.dauer);
}
export const neuesTeil = (s, p) => s.teile.push({ alter: 0, ...p });
