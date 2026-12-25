// Kleine Zeichen auf der großen Karte, im selben Pixelraster wie der Rest. Jede Ziffer ist eine Farbstufe der Reihe.
import { PIXEL, leinwand } from '../kern/pixel/bilder.js';
import { REIHEN, UMRISS } from '../kern/pixel/farben.js';

const FORM = {
  erweiterung: ['...5...', '..554..', '.55443.', '5544332', '.44332.', '..332..', '...2...'],
  tool: ['...5...', '..543..', '..543..', '.54432.', '.54432.', '5444332', '3322221'],
  reparatur: ['....55.', '...55..', '...54.5', '...4554', '..5443.', '.543...', '543....'],
  spieler: ['55554', '54443', '54443', '54443', '43332'],
  gegner: ['554', '543', '432'],
};

const fertig = new Map();              // nur Zwischenspeicher

function bildVon(art, reihe) {
  const name = `${art}/${reihe}`;
  if (fertig.has(name)) return fertig.get(name);
  const form = FORM[art], b = form.length + 2, bild = leinwand(b, b), ctx = bild.getContext('2d');
  const punkte = form.flatMap((zeile, j) => [...zeile].flatMap((stufe, i) => (stufe === '.' ? [] : [{ x: i + 1, y: j + 1, stufe }])));
  ctx.fillStyle = UMRISS;
  for (const { x, y } of punkte) { ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); }
  for (const { x, y, stufe } of punkte) { ctx.fillStyle = REIHEN[reihe][stufe]; ctx.fillRect(x, y, 1, 1); }
  fertig.set(name, bild);
  return bild;
}

// Mitte bei (x, y) auf dem Bildschirm, in ganzen Bildpunkten
export function maleZeichen(ctx, art, reihe, x, y) {
  const bild = bildVon(art, reihe), halb = (bild.width - 1) / 2;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(bild, (Math.round(x / PIXEL) - halb) * PIXEL, (Math.round(y / PIXEL) - halb) * PIXEL, bild.width * PIXEL, bild.height * PIXEL);
}
