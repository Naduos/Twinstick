// Merkt sich fertige Pixelbilder und malt sie scharf auf den Bildschirm.
import { REIHEN, raster } from './farben.js';
import { baue } from './figur.js';

export const PIXEL = 8 / 3;                          // so groß ist ein Bildpunkt in der Welt: 480 x 270 pro Bildschirm
const RICHTUNGEN = 64;                               // so viele Drehungen gibt es pro Figur

const fertig = new Map();
function merke(name, mache) {
  let b = fertig.get(name);
  if (!b) fertig.set(name, (b = mache()));
  return b;
}

export function leinwand(b, h) {
  const c = document.createElement('canvas');
  c.width = b; c.height = h;
  return c;
}

function alsBild({ b, h, farben }) {
  const c = leinwand(b, h), s = leinwand(b, h), cx = c.getContext('2d'), sx = s.getContext('2d');
  sx.fillStyle = '#000';
  farben.forEach((f, i) => {
    if (!f) return;
    cx.fillStyle = f;
    cx.fillRect(i % b, Math.floor(i / b), 1, 1);
    sx.fillRect(i % b, Math.floor(i / b), 1, 1);
  });
  return { b, h, bild: c, schatten: s };
}

// Festes Bild. teile ist eine Funktion, damit nur gerechnet wird, was man auch sieht.
export const figur = (name, b, h, teile, winkel = 0) => merke(name, () => alsBild(baue(b, h, teile(), winkel)));

// Bild aus fertig gerechneten Farben { b, h, farben }.
export const figurAus = (name, mache) => merke(name, () => alsBild(mache()));

// Bild, das in Richtung v {x, y} zeigt.
export function gedreht(name, groesse, v, teile, umriss = true) {
  const n = ((Math.round((Math.atan2(v.y, v.x) / (2 * Math.PI)) * RICHTUNGEN) % RICHTUNGEN) + RICHTUNGEN) % RICHTUNGEN;
  return merke(`${name}/${n}`, () => alsBild(baue(groesse, groesse, teile(), (n / RICHTUNGEN) * 2 * Math.PI, umriss)));
}

function setze(ctx, was, x, y, b, h) {
  const m = ctx.getTransform(), g = PIXEL * m.a;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(was, Math.round(m.a * x + m.e - (b * g) / 2), Math.round(m.d * y + m.f - (h * g) / 2), Math.round(b * g), Math.round(h * g));
  ctx.setTransform(m);
}

// Malt mit der Mitte bei (x, y). hoehe: so weit fällt der Schatten, in Bildpunkten. 0 = kein Schatten.
export function maleFigur(ctx, f, x, y, hoehe = 0) {
  if (hoehe) {
    const vorher = ctx.globalAlpha;
    ctx.globalAlpha = vorher * 0.45;
    setze(ctx, f.schatten, x + hoehe * PIXEL * 0.75, y + hoehe * PIXEL, f.b, f.h);
    ctx.globalAlpha = vorher;
  }
  setze(ctx, f.bild, x, y, f.b, f.h);
}

// Dasselbe Bild größer, zum Beispiel für Menüs. gross ist eine ganze Zahl.
export const maleGross = (ctx, f, x, y, gross) => setze(ctx, f.bild, x, y, f.b * gross, f.h * gross);

// Lichtschein um Lampen und Schüsse, radius in Bildpunkten.
export function maleSchein(ctx, x, y, radius, farbe, staerke = 0.35) {
  const s = merke(`schein/${radius}/${farbe}`, () => {
    const g = radius * 2, farben = [];
    for (let i = 0; i < g * g; i++) {
      const px = i % g, py = Math.floor(i / g);
      const hell = 1 - Math.hypot(px + 0.5 - radius, py + 0.5 - radius) / radius;
      farben.push(hell * 1.5 > raster(px, py) ? REIHEN[farbe][hell > 0.55 ? 3 : 2] : null);
    }
    return alsBild({ b: g, h: g, farben });
  });
  ctx.save();
  ctx.globalAlpha = staerke;
  ctx.globalCompositeOperation = 'lighter';
  setze(ctx, s.bild, x, y, s.b, s.h);
  ctx.restore();
}
