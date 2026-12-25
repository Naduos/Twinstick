// Malt Feuer an allem, was brennt, Raureif an allem, was friert, Kettenblitze und Schilde um alles, was einen hat.
import { system } from './systeme.js';
import { PIXEL, figurAus, maleFigur, maleSchein } from './pixel/bilder.js';
import { maleFeuer } from './pixel/feuer.js';
import { maleRaureif } from './pixel/raureif.js';
import { kreisumriss, umrissVon } from './pixel/umriss.js';
import { artVon } from './gegner/arten.js';
import { REIHEN, raster, streu } from './pixel/farben.js';
import { SICHT_B, SICHT_H } from './werte.js';
import { BLITZDAUER } from './wirkungen.js';

const BLITZ = 6;                      // Schritte, die ein Treffer am Schild aufleuchtet
const ENDE = 60;                      // so lange vorher blinkt ein Schild, der abläuft

const VIEL = 5;                       // mit so vielen Stapeln mehr als einem ist das Feuer am größten
const WACHSEN = 28;                   // Schritte, in denen das Eis wächst und am Ende wieder schmilzt

// Wie groß das Feuer ist, von 0 bis 1. Kleine Stapel, zum Beispiel von weiteren Treffern eines Fächers, zählen nur zum Teil.
export function feuerstaerke({ stapel }) {
  const meiste = Math.max(...stapel.map((s) => s.schaden)), summe = stapel.reduce((n, s) => n + s.schaden, 0);
  return meiste > 0 ? Math.min(1, 0.15 + (0.85 * (summe / meiste - 1)) / VIEL) : 0.15;
}

// Wie viel Eis zu sehen ist, von 0 bis 1
export const eismenge = (z, { eisAb, eisBis }) => Math.max(0, Math.min(1, (z.schritt - eisAb + 1) / WACHSEN, (eisBis - z.schritt) / WACHSEN));

// Hier malt gegner den Lebensbalken, sobald jemand getroffen ist. Dort bleibt er frei von Flammen.
const balken = (g, { x, y }) => ({ x: x - g.radius - PIXEL, y: y - g.radius - 20 - PIXEL, b: 2 * g.radius + 2 * PIXEL, h: 4 * PIXEL });

// Den Umriss auszurechnen kostet Zeit, deshalb gilt er 2 Schritte lang und wird für Feuer und Eis gemeinsam benutzt.
const umrisse = new WeakMap();
function umriss(z, g, { x, y }) {
  if (g.team !== 'gegner' || !artVon(g)) return kreisumriss(g.radius);
  const alt = umrisse.get(g), alter = alt ? z.schritt - alt.ab : -1;
  if (alter >= 0 && alter < 2) return alt.umriss;
  const neu = umrissVon((ctx) => artVon(g).malePixel(ctx, z, g, x, y), x, y, g.radius);
  umrisse.set(g, { ab: z.schritt, umriss: neu });
  return neu;
}


// Ein Umriss kostet viel, darum nur für die, von denen man Feuer oder Eis auch sieht
const UM = 200;
const zuSehen = ({ x, y }, { links, oben }) => x > links - UM && x < links + SICHT_B + UM && y > oben - UM && y < oben + SICHT_H + UM;

function maleBrennende(ctx, z, bild) {
  const stellen = [];
  for (const o of alle(z)) {
    if (!o.brennt) continue;
    const ort = bild.pos(o);
    if (!zuSehen(ort, bild)) continue;
    const rand = umriss(z, o, ort)?.rand;
    if (rand) stellen.push({ ...ort, radius: o.radius, staerke: feuerstaerke(o.brennt), umriss: rand, nr: o.id, frei: o.leben < o.maxLeben && artVon(o) ? balken(o, ort) : null });
  }
  maleFeuer(ctx, z, bild, 'brennen', stellen);
}

function maleVereiste(ctx, z, bild) {
  const stellen = [];
  for (const g of z.gegner) {
    if (g.tot || !g.frost) continue;
    const ort = bild.pos(g);
    if (!zuSehen(ort, bild)) continue;
    const voll = eismenge(z, g.frost), maske = voll > 0 ? umriss(z, g, ort) : null;
    if (maske) stellen.push({ ...ort, radius: g.radius, voll, maske, nr: g.id, weg: Math.hypot(g.x - g.altX, g.y - g.altY) });
  }
  maleRaureif(ctx, z, bild, 'frost', stellen);
}

// Gezackte Linie, die ihre Form alle paar Schritte ändert
function maleBlitz(ctx, z, b) {
  const alter = z.schritt - b.ab, dx = b.x2 - b.x, dy = b.y2 - b.y, l = Math.hypot(dx, dy) || 1;
  const stuecke = Math.max(2, Math.round(l / 26)), form = Math.floor(alter / 3), hell = alter < BLITZDAUER / 2, punkte = [];
  for (let i = 0; i <= stuecke; i++) {
    const quer = i === 0 || i === stuecke ? 0 : (streu(i, b.id, form) * 2 - 1) * 16;
    punkte.push([b.x + (dx * i) / stuecke - (dy / l) * quer, b.y + (dy * i) / stuecke + (dx / l) * quer]);
  }
  const strich = (dick, farbe) => {
    ctx.fillStyle = farbe;
    for (let i = 0; i < stuecke; i++) {
      const [ax, ay] = punkte[i], [bx, by] = punkte[i + 1], n = Math.max(1, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay)) / PIXEL));
      for (let k = 0; k < n; k++) {
        const px = Math.round((ax + ((bx - ax) * k) / n) / PIXEL) * PIXEL, py = Math.round((ay + ((by - ay) * k) / n) / PIXEL) * PIXEL;
        ctx.fillRect(px - ((dick - 1) / 2) * PIXEL, py - ((dick - 1) / 2) * PIXEL, dick * PIXEL, dick * PIXEL);
      }
    }
  };
  maleSchein(ctx, b.x2, b.y2, 14, 'violett', hell ? 0.7 : 0.35);
  if (hell) strich(3, REIHEN.violett[3]);
  strich(1, REIHEN.violett[hell ? 5 : 4]);
}

// Kuppel aus gerasterten Punkten mit hellem Rand. voll: 0 bis 3, wie viel vom Schild noch da ist
function schildbild(r, voll, blitz) {
  const g = 2 * r + 2, farben = [];
  for (let n = 0; n < g * g; n++) {
    const px = n % g, py = Math.floor(n / g), u = px + 0.5 - g / 2, v = py + 0.5 - g / 2, d = Math.hypot(u, v) / r;
    if (d > 1) farben.push(null);
    else if (d > 1 - 1.4 / r) farben.push(raster(px, py) < 0.4 + voll * 0.2 ? REIHEN.mint[blitz ? 5 : 4] : null);
    else farben.push(raster(px, py) < (blitz ? 0.35 : 0.1) * d + (u + v < -r * 0.8 ? 0.12 : 0) ? REIHEN.mint[blitz ? 4 : 3] : null);
  }
  return { b: g, h: g, farben };
}

function maleSchild(ctx, z, o, { x, y }) {
  const { rest, voll, bis, getroffenAm } = o.schild, ende = bis - z.schritt;
  if (ende < ENDE && ende % 12 < 5) return;
  const r = Math.round((o.radius + 16) / PIXEL), stufe = Math.min(3, Math.floor((rest / voll) * 4));
  const blitz = getroffenAm !== null && z.schritt - getroffenAm < BLITZ;
  maleSchein(ctx, x, y, r + 5, 'mint', blitz ? 0.5 : 0.2);
  maleFigur(ctx, figurAus(`schild/${r}/${stufe}/${blitz}`, () => schildbild(r, stufe, blitz)), x, y);
}

const alle = (z) => [...z.gegner, ...z.spieler].filter((o) => !o.tot);

system({
  name: 'wirkungsbild',
  zeichnen: [
    { ebene: 43, male: maleVereiste },
    { ebene: 44, male: maleBrennende },
    { ebene: 46, imZeitstopp: true, male(ctx, z, bild) { for (const o of alle(z)) if (o.schild) maleSchild(ctx, z, o, bild.pos(o)); } },
    { ebene: 51, male(ctx, z) { for (const b of z.blitze) maleBlitz(ctx, z, b); } },
  ],
});
