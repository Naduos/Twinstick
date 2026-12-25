// Säure fliegt im flachen Bogen. Wer getroffen wird, ist kurz verschleimt und langsamer, schwächer als bei den Eiern.
// Geht sie daneben, bleibt eine kleine Pfütze liegen: Wer darin steht, ist langsam und verliert ein wenig Leben.
// z.biom1.pfuetzen: { x, y, radius, ab }
import { wandDazwischen } from '../../kern/einrichtung.js';
import { figurAus, maleFigur, maleSchein, PIXEL } from '../../kern/pixel/bilder.js';
import { REIHEN, raster } from '../../kern/pixel/farben.js';
import { lebende, verletze } from '../../kern/schaden.js';
import { melde } from '../../kern/systeme.js';
import { FLACH, RUND, kreis } from '../bilder/teile.js';
import { zehre } from '../gefahren/schaden.js';
import { rauschen } from '../rauschen.js';
import { wirf, wurfsorte } from './wuerfe.js';

const KLEBT = 60;                      // so viele Schritte ist man nach einem Treffer langsam
const BLEIBT = 300;                    // so lange liegt eine Pfütze
const TAKT = 30, ZEHRT = 2;            // alle halbe Sekunde so viel Leben

function verschleime(z, s, dauer) {
  if (s.verschleimt && s.verschleimt.bis >= z.schritt + dauer) return;
  s.verschleimt = { schaden: 0, offen: 0, naechster: 0, ...s.verschleimt, bis: z.schritt + dauer };
}

// pfuetze: Radius der Pfütze, 0 = keine
export const spucke = (z, g, ziel, { radius = 46, pfuetze = 46, dauer = 38, ...mehr } = {}) => {
  wirf(z, g, 'saeure', ziel, { dauer, radius, pfuetze, ...mehr });
  melde(z, 'geraeusch', { name: 'biom1-spucken', x: g.x, y: g.y });
};

function gebiet(r) {
  const g = 2 * r + 2, farben = [];
  for (let n = 0; n < g * g; n++) {
    const x = n % g, y = Math.floor(n / g), d = Math.hypot(x + 0.5 - g / 2, y + 0.5 - g / 2);
    farben.push(d > r ? null : d > r - 1.5 ? ((x + y) % 4 < 3 ? REIHEN.gruen[4] : null) : raster(x, y) < 0.2 ? REIHEN.gruen[2] : null);
  }
  return { b: g, h: g, farben };
}

export const maleSaeurekreis = (ctx, x, y, radius) => { const r = Math.round(radius / PIXEL); maleFigur(ctx, figurAus(`biom1/saeurekreis/${r}`, () => gebiet(r)), x, y); };

wurfsorte('saeure', {
  hoch: 60, groesse: 14,
  teile: () => [kreis(0, 0, 3.4, 'gruen', 3, RUND), kreis(-1, -1, 1.2, 'gruen', 5, FLACH), kreis(-4, 1, 1.4, 'gruen', 2, FLACH)],
  warne(ctx, w) { maleSaeurekreis(ctx, w.x, w.y, w.radius); },
  lande(z, w) {
    const opfer = lebende(z.spieler).filter((s) => (s.x - w.x) ** 2 + (s.y - w.y) ** 2 < (w.radius + s.radius * 0.6) ** 2 && !wandDazwischen(z, w, s));
    for (const s of opfer) if (verletze(z, s, w.schaden, w.von)) verschleime(z, s, KLEBT);
    melde(z, 'geraeusch', { name: 'biom1-klatsch', x: w.x, y: w.y });
    if (!opfer.length && w.pfuetze) z.biom1.pfuetzen.push({ x: w.x, y: w.y, radius: w.pfuetze, ab: z.schritt });
  },
});

export function rechnePfuetzen(z) {
  const b = z.biom1;
  if (!b.pfuetzen.length) return;
  b.pfuetzen = b.pfuetzen.filter((p) => z.schritt < p.ab + BLEIBT);
  for (const s of lebende(z.spieler)) {
    if (!b.pfuetzen.some((p) => (p.x - s.x) ** 2 + (p.y - s.y) ** 2 < p.radius ** 2)) continue;
    verschleime(z, s, 3);
    if (z.schritt % TAKT === 0) zehre(z, s, ZEHRT);
  }
}

function lache(r, art, t) {
  const g = 2 * r + 4, farben = [];
  for (let n = 0; n < g * g; n++) {
    const x = n % g, y = Math.floor(n / g), u = x + 0.5 - g / 2, v = y + 0.5 - g / 2, d = Math.hypot(u, v * 1.15) / r + (rauschen(x / 4, y / 4, 330 + art) - 0.5) * 0.6;
    if (d > 0.95 || raster(x, y) < (t - 0.7) * 3.4) { farben.push(null); continue; }
    farben.push(REIHEN.gruen[d > 0.82 ? 1 : (u + 3) ** 2 + (v + 3) ** 2 < 5 ? 5 : raster(x, y) < 0.35 ? 3 : 2]);
  }
  return { b: g, h: g, farben };
}

export function malePfuetzen(ctx, z) {
  for (const p of z.biom1.pfuetzen) {
    const t = Math.floor(((z.schritt - p.ab) / BLEIBT) * 10) / 10, r = Math.round(p.radius / PIXEL), art = Math.abs(Math.round(p.x)) % 3;
    maleSchein(ctx, p.x, p.y, r + 5, 'gruen', 0.25 * (1 - t));
    maleFigur(ctx, figurAus(`biom1/pfuetze/${r}/${art}/${t}`, () => lache(r, art, t)), p.x, p.y);
  }
}
