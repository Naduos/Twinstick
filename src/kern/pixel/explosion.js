// Explosion als Pixelbild. Gedacht für alles, was explodiert.
import { REIHEN, raster, streu } from './farben.js';
import { EXPLOSIONSDAUER, SICHT_B, SICHT_H } from '../werte.js';
import { PIXEL, figurAus, leinwand, maleFigur, maleSchein, scheinbild } from './bilder.js';

const BILDER = 12;
const VIEL = 0.075;               // bis zu diesem Anteil vom Bildschirm bleiben alle ganz deckend, eine Rakete bedeckt knapp 0.04
const MINDESTENS = 0.5;           // durchsichtiger werden sie nie, erreicht beim Doppelten von VIEL
const FELD = 40;                  // so grob wird die bedeckte Fläche gemessen, in Weltmaßen
export { EXPLOSIONSDAUER };

// r = Radius in Bildpunkten, t = Fortschritt von 0 bis 1
export function explosionsbild(r, t) {
  const g = 2 * Math.ceil(r * 1.15), farben = new Array(g * g).fill(null);
  const ballen = Array.from({ length: 14 }, (_, i) => {
    const w = (i / 14) * 2 * Math.PI + streu(i, 1), weg = r * (0.25 + 0.55 * streu(i, 2)) * Math.min(1, 0.35 + t * 1.6);
    return { x: Math.cos(w) * weg, y: Math.sin(w) * weg, r: r * (0.28 + 0.2 * streu(i, 3)) * Math.min(1, 0.5 + t * 3) * (1 - 0.45 * t), spaet: streu(i, 4) * 0.25 };
  });
  ballen.push({ x: 0, y: 0, r: r * 0.55 * Math.min(1, 0.5 + t * 3) * (1 - 0.3 * t), spaet: 0.1 });
  for (let n = 0; n < g * g; n++) {
    const px = n % g, py = Math.floor(n / g), x = px + 0.5 - g / 2, y = py + 0.5 - g / 2, zitter = raster(px, py);
    let heiss = -1;
    for (const b of ballen) {
      const u = x - b.x, v = y - b.y, q = u * u + v * v;
      if (q >= b.r * b.r) continue;
      const d = 1 - Math.sqrt(q) / b.r;
      if (d > 0) heiss = Math.max(heiss, d ** 0.6 * 1.25 + 0.55 - (t + b.spaet) * 1.55);
    }
    if (heiss > -1) {
      if (t > 0.6 && zitter < (t - 0.6) * 2.4) continue;           // Rauch löst sich auf
      const ton = heiss * 5 + zitter;
      farben[n] = ton >= 1.4 ? REIHEN.feuer[Math.min(5, Math.floor(ton))] : REIHEN.rauch[Math.max(1, Math.min(4, Math.floor(ton + 3)))];
    } else {
      const d = Math.hypot(x, y) / r, welle = 0.45 + t * 1.3;      // Druckwelle
      if (t < 0.45 && Math.abs(d - welle) < 0.05 && d < 1.1) farben[n] = REIHEN.feuer[4];
    }
  }
  return { b: g, h: g, farben };
}

const laufende = (z) => [...z.knalle, ...(z.explosionen ?? []).filter((e) => e.knall)];

// Mit Rand, denn der Lichtschein reicht weiter als die Explosion.
const imBild = ({ x, y, radius }, { links, oben }) => {
  const r = radius * 1.7;
  return x > links - r && x < links + SICHT_B + r && y > oben - r && y < oben + SICHT_H + r;
};

// Anteil vom Bildschirm, den Explosionen bedecken, 0 bis 1. Liegen mehrere übereinander, zählt die Fläche nur einmal.
// Ab der Hälfte ihrer Dauer zählt eine Explosion immer weniger. So springt das Bild nicht, wenn sie verlischt.
export function bedeckt(z, { links, oben }) {
  const spalten = SICHT_B / FELD, zeilen = SICHT_H / FELD, felder = new Float64Array(spalten * zeilen);
  for (const { x, y, radius, ab } of laufende(z)) {
    const zaehlt = Math.min(1, 2 - (2 * (z.schritt - ab)) / EXPLOSIONSDAUER), mx = (x - links) / FELD - 0.5, my = (y - oben) / FELD - 0.5, r = radius / FELD;
    if (zaehlt <= 0) continue;
    for (let j = Math.max(0, Math.ceil(my - r)); j <= Math.min(zeilen - 1, my + r); j++) {
      for (let i = Math.max(0, Math.ceil(mx - r)); i <= Math.min(spalten - 1, mx + r); i++) {
        const n = j * spalten + i;
        if ((i - mx) ** 2 + (j - my) ** 2 <= r * r && felder[n] < zaehlt) felder[n] = zaehlt;
      }
    }
  }
  return felder.reduce((a, b) => a + b, 0) / felder.length;
}

// Wie deckend die Explosionen gemalt werden, 1 = ganz. Je mehr vom Bildschirm sie bedecken, desto durchsichtiger werden alle.
export const deckkraftVon = (z, bild) => Math.max(MINDESTENS, Math.min(1, VIEL / bedeckt(z, bild)));

// Welches Bild gerade dran ist, oder null, wenn die Explosion vorbei ist.
function bildnummer(alter) {
  const n = Math.floor((alter / EXPLOSIONSDAUER) * BILDER);
  return n < 0 || n >= BILDER ? null : n;
}

const ballVon = (radius, n) => {
  const r = Math.round(radius / PIXEL);
  return figurAus(`explosion/${r}/${n}`, () => explosionsbild(r, n / BILDER));
};
const lichtVon = (radius) => scheinbild(Math.round(Math.round(radius / PIXEL) * 1.6), 'feuer');
const lichtstaerke = (n) => 0.55 * (1 - n / BILDER);

// Eine einzelne Explosion. radius in Weltmaßen, alter = Schritte seit dem Knall. Malt nichts mehr, wenn sie vorbei ist.
export function maleExplosion(ctx, x, y, radius, alter) {
  const n = bildnummer(alter);
  if (n === null) return;
  maleSchein(ctx, x, y, Math.round(Math.round(radius / PIXEL) * 1.6), 'feuer', lichtstaerke(n));
  maleFigur(ctx, ballVon(radius, n), x, y);
}

// Malt erst alles deckend auf ein eigenes kleines Blatt und legt das dann einmal durchsichtig über das Bild.
// So deckt ein ganzer Stapel nur so viel wie ein einzelnes Teil davon. Ein Punkt auf dem Blatt ist ein Bildpunkt,
// und das Raster liegt fest in der Welt, damit beim Fahren nichts zittert.
let blatt = null;
function maleGemeinsam(ctx, { links, oben }, deckkraft, mischung, male) {
  const b = SICHT_B / PIXEL + 2, h = SICHT_H / PIXEL + 2, x = Math.floor(links / PIXEL), y = Math.floor(oben / PIXEL);
  blatt ??= leinwand(b, h).getContext('2d');
  blatt.setTransform(1, 0, 0, 1, 0, 0);
  blatt.clearRect(0, 0, b, h);
  blatt.setTransform(1 / PIXEL, 0, 0, 1 / PIXEL, -x, -y);
  male(blatt);
  ctx.save();
  ctx.globalAlpha = deckkraft;
  ctx.globalCompositeOperation = mischung;
  maleFigur(ctx, { bild: blatt.canvas, b, h }, (x + b / 2) * PIXEL, (y + h / 2) * PIXEL);
  ctx.restore();
}

// Alle laufenden Explosionen im Spiel zusammen, auch die der Explodierer.
export function maleExplosionen(ctx, z, bild) {
  const alle = laufende(z).filter((e) => imBild(e, bild) && bildnummer(z.schritt - e.ab) !== null)
    .map(({ x, y, radius, ab }) => ({ x, y, radius, n: bildnummer(z.schritt - ab) }));
  if (!alle.length) return;
  const deckkraft = deckkraftVon(z, bild);
  maleGemeinsam(ctx, bild, deckkraft, 'lighter', (c) => {
    for (const { x, y, radius, n } of alle) { c.globalAlpha = lichtstaerke(n); maleFigur(c, lichtVon(radius), x, y); }
    c.globalAlpha = 1;
  });
  maleGemeinsam(ctx, bild, deckkraft, 'source-over', (c) => { for (const { x, y, radius, n } of alle) maleFigur(c, ballVon(radius, n), x, y); });
}

// Gestrichelter Kreis am Boden mit gerasterter Fläche: So weit reicht die Explosion.
export function maleWarnkreis(ctx, x, y, radius) {
  const r = Math.round(radius / PIXEL), g = 2 * r + 2;
  maleFigur(ctx, figurAus(`warnkreis/${r}`, () => {
    const farben = [];
    for (let n = 0; n < g * g; n++) {
      const px = n % g, py = Math.floor(n / g), u = px + 0.5 - g / 2, v = py + 0.5 - g / 2, d = Math.hypot(u, v);
      const strich = Math.floor(((Math.atan2(v, u) / Math.PI + 1) / 2) * 48) % 3 < 2;
      if (d > r) farben.push(null);
      else if (d > r - 1.5) farben.push(strich ? REIHEN.rot[4] : null);
      else farben.push(raster(px, py) < 0.2 ? REIHEN.rot[2] : null);
    }
    return { b: g, h: g, farben };
  }), x, y);
}
