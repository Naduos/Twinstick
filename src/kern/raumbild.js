// Malt Boden und Wände als Pixelgrafik. Die Map wird in Stücken gerechnet, sobald sie ins Bild kommen.
import { system } from './systeme.js';
import { SICHT_B, SICHT_H } from './werte.js';
import { PIXEL, leinwand } from './pixel/bilder.js';
import { bodenstueck, lampenVon } from './pixel/boden.js';

const STUECK = 96;                                   // Bildpunkte pro Seite
const WEITE = STUECK * PIXEL;
const HOECHSTENS = 160;                              // so viele Stücke bleiben im Speicher

let welt = null, lampen = [];
const stuecke = new Map();

function backe(i, j) {
  const c = leinwand(STUECK, STUECK), ctx = c.getContext('2d');
  const bild = ctx.createImageData(STUECK, STUECK), farben = new Uint32Array(bild.data.buffer);
  bodenstueck(welt, lampen, i * STUECK, j * STUECK, STUECK).forEach((f, n) => {
    const w = parseInt(f.slice(1), 16);
    farben[n] = 0xff000000 | ((w & 255) << 16) | (w & 0xff00) | (w >> 16);
  });
  ctx.putImageData(bild, 0, 0);
  return c;
}

function hole(i, j) {
  const name = `${i}/${j}`;
  let s = stuecke.get(name);
  if (s) stuecke.delete(name); else s = backe(i, j);
  stuecke.set(name, s);                              // zuletzt Benutztes steht hinten
  if (stuecke.size > HOECHSTENS) stuecke.delete(stuecke.keys().next().value);
  return s;
}

function raum(ctx, z, bild) {
  if (welt !== z.welt) { welt = z.welt; lampen = lampenVon(welt); stuecke.clear(); }
  const m = ctx.getTransform();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  const i0 = Math.floor(bild.links / WEITE), i1 = Math.floor((bild.links + SICHT_B) / WEITE);
  const j0 = Math.floor(bild.oben / WEITE), j1 = Math.floor((bild.oben + SICHT_H) / WEITE);
  const px = (i) => Math.round(m.a * i * WEITE + m.e), py = (j) => Math.round(m.d * j * WEITE + m.f);
  let vorrat = null;
  for (let j = j0 - 1; j <= j1 + 1; j++) {
    for (let i = i0 - 1; i <= i1 + 1; i++) {
      if (i < i0 || i > i1 || j < j0 || j > j1) { if (!stuecke.has(`${i}/${j}`)) vorrat ??= [i, j]; continue; }
      ctx.drawImage(hole(i, j), px(i), py(j), px(i + 1) - px(i), py(j + 1) - py(j));
    }
  }
  if (vorrat) hole(...vorrat);                       // pro Bild ein Stück im Voraus, damit nichts ruckelt
}

system({ name: 'raumbild', zeichnen: [{ ebene: 0, male: raum }] });
