// Malhilfe für die Anzeige: Gemalt wird auf eine kleine Fläche in Bildpunkten, die dann scharf vergrößert auf den
// Bildschirm kommt. So liegt alles genau im Pixelraster.
import { PIXEL, leinwand, maleFigur } from '../kern/pixel/bilder.js';
import { UMRISS } from '../kern/pixel/farben.js';
import { maleText, textbreite } from '../kern/pixel/schrift.js';

const flaechen = new Map();            // nur Zwischenspeicher, gehört nicht zum Spielstand

// Malt mit male(stift) auf eine Fläche von b x h Bildpunkten und setzt sie mit der Ecke links oben bei (x, y) ins Bild.
export function maleFlaeche(ctx, name, x, y, b, h, male) {
  let f = flaechen.get(name);
  if (!f) flaechen.set(name, (f = leinwand(b, h)));
  const c = f.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, b, h);
  male(stift(c));
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(f, x * PIXEL, y * PIXEL, b * PIXEL, h * PIXEL);
}

// Ein Stift rechnet in Bildpunkten. Was aus dem Kern kommt, rechnet in Bildschirmpunkten: dafür ist kern(fn) da.
function stift(c) {
  const kern = (fn) => {
    c.save();
    c.setTransform(1 / PIXEL, 0, 0, 1 / PIXEL, 0.01, 0.01);      // ein Hauch dazu, sonst rundet es mal auf und mal ab
    fn(c, PIXEL);
    c.restore();
  };
  const kasten = (x, y, b, h, farbe, deckt = 1) => {
    c.globalAlpha = deckt;
    c.fillStyle = farbe;
    c.fillRect(x, y, b, h);
    c.globalAlpha = 1;
  };
  const text = (t, x, y, reihe = 'metall', gross = 1) => kern((k) => maleText(k, t, x * PIXEL, y * PIXEL, reihe, gross));
  return {
    kern,
    direkt: (fn) => fn(c),                                             // malt selbst auf die kleine Fläche
    kasten,
    text,                                                              // Mitte bei x
    textAb: (t, x, y, reihe, gross = 1) => text(t, x + textbreite(t, gross) / 2, y, reihe, gross),      // beginnt bei x
    textBis: (t, x, y, reihe) => text(t, x - textbreite(t) / 2, y, reihe),     // endet bei x
    bild: (f, x, y, gross = 1) => {
      if (gross === 1) kern((k) => maleFigur(k, f, x * PIXEL, y * PIXEL));
      else { c.imageSmoothingEnabled = false; c.drawImage(f.bild, Math.round(x - (f.b * gross) / 2), Math.round(y - (f.h * gross) / 2), f.b * gross, f.h * gross); }
    },
    rand(x, y, b, h, farbe, dick = 1) {                                // nur die Linie, innen bei (x, y, b, h)
      kasten(x, y, b, dick, farbe); kasten(x, y + h - dick, b, dick, farbe);
      kasten(x, y, dick, h, farbe); kasten(x + b - dick, y, dick, h, farbe);
    },
    rahmen(x, y, b, h, farbe, innen) {
      kasten(x - 1, y - 1, b + 2, h + 2, UMRISS);
      kasten(x, y, b, h, farbe);
      kasten(x + 1, y + 1, b - 2, h - 2, innen);
    },
    nurIn(x, y, b, h, male) {
      c.save();
      c.beginPath(); c.rect(x, y, b, h); c.clip();
      male();
      c.restore();
    },
  };
}
