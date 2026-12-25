// Treibsand zieht Roboter langsam zur Mitte. Wer dort länger als 2 Sekunden steckt, verliert 10 % seiner Leben pro Sekunde.
import { bewegeKreis } from '../../kern/kollision.js';
import { figurAus, PIXEL, maleFigur } from '../../kern/pixel/bilder.js';
import { stufe } from '../../kern/pixel/farben.js';
import { TAKT } from '../../kern/werte.js';
import { REIHE } from '../farben.js';
import { rauschen } from '../rauschen.js';
import { imBild } from '../zustand.js';
import { zittern } from '../boden/stueck.js';
import { zehre } from './schaden.js';

export const ZUG = { rand: 70, mitte: 170 };         // Pixel pro Sekunde, ein Roboter schafft 380
export const MITTE = 0.4;                            // so viel vom Radius zählt als Mitte
export const GEDULD = 120;                           // Schritte, bis es wehtut
const TAKT_SCHADEN = 30, ANTEIL = 0.05;              // alle halbe Sekunde 5 % der vollen Leben

export function rechneTreibsand(z) {
  for (const s of z.spieler) {
    const g = s.tot ? null : (z.welt.treibsand ?? []).find((t) => (t.x - s.x) ** 2 + (t.y - s.y) ** 2 < t.radius ** 2);
    if (!g) { z.biom1.imSand[s.platz] = 0; continue; }
    const dx = g.x - s.x, dy = g.y - s.y, weit = Math.sqrt(dx * dx + dy * dy), teil = weit / g.radius;
    const zug = Math.min(weit, (ZUG.mitte + (ZUG.rand - ZUG.mitte) * teil) * TAKT);
    if (weit > 1) bewegeKreis(z, s, (dx / weit) * zug, (dy / weit) * zug);
    if (teil > MITTE) { z.biom1.imSand[s.platz] = 0; continue; }
    const drin = ++z.biom1.imSand[s.platz];
    if (drin >= GEDULD && (drin - GEDULD) % TAKT_SCHADEN === 0) zehre(z, s, s.maxLeben * ANTEIL);
  }
}

// Der Strudel dreht sich langsam, so sieht man die Gefahr von weitem.
const BILDER = 12, DAUER = 7;
function strudel(r, phase) {
  const g = 2 * r + 6, farben = [];
  for (let n = 0; n < g * g; n++) {
    const px = n % g, py = Math.floor(n / g), x = px + 0.5 - g / 2, y = py + 0.5 - g / 2, d = Math.sqrt(x * x + y * y) + (rauschen(px / 9, py / 9, 91) - 0.5) * 4;
    if (d >= r) { farben.push(null); continue; }
    const hell = x + y > 0 ? 0.45 : -0.45, spirale = Math.sin(Math.atan2(y, x) * 2 + d * 0.52 + phase);
    let t = 1.2 + (d / r) * 1.7 + spirale * 0.75 + hell;
    if (d < 6) t = 0;
    if (d > r - 2) t = x + y > 0 ? 4.6 : 1.2;
    farben.push(REIHE.sand[stufe(t + zittern(px, py) * 0.8)]);
  }
  return { b: g, h: g, farben };
}
export function maleTreibsand(ctx, z, bild) {
  const n = Math.floor(z.schritt / DAUER) % BILDER;
  for (const t of z.welt.treibsand ?? []) {
    if (!imBild(bild, t, t.radius)) continue;
    const r = Math.round(t.radius / PIXEL / 4) * 4;
    maleFigur(ctx, figurAus(`biom1/strudel/${r}/${n}`, () => strudel(r, (n / BILDER) * 2 * Math.PI)), t.x, t.y);
  }
}
