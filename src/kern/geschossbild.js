// Malt alle Geschosse. Neues Aussehen anmelden: geschossbild('name', { groesse, teile(farbe, radius) }),
// teile wie in pixel/figur.js, nach rechts zeigend, groesse in Bildpunkten.
import { system } from './systeme.js';
import { FARBEN } from './werte.js';
import { PIXEL, gedreht, maleFigur, maleSchein } from './pixel/bilder.js';
import { SPIELERREIHE } from './pixel/farben.js';

const BOGENHOEHE = 70;                // so hoch fliegt ein Geschoss mit bogen in der Mitte, nur fürs Bild
const bilder = new Map();
export const geschossbild = (name, bild) => bilder.set(name, bild);

geschossbild('schuss', {
  groesse: 22, umriss: false,
  teile: (farbe, r) => [
    { form: 'linie', x: -8, y: 0, x2: 0, y2: 0, dick: r * 1.1, farbe, ton: 3, flach: true },
    { form: 'linie', x: -4, y: 0, x2: 1, y2: 0, dick: r * 2, farbe, ton: 4, flach: true },
    { form: 'linie', x: -2, y: 0, x2: 1, y2: 0, dick: r * 1.1, farbe, ton: 5, flach: true },
  ],
});
geschossbild('rakete', {
  groesse: 24,
  teile: (farbe) => [
    { form: 'linie', x: -10, y: 0, x2: -5, y2: 0, dick: 2.6, farbe: 'feuer', ton: 3, flach: true },
    { form: 'linie', x: -8, y: 0, x2: -5, y2: 0, dick: 1.4, farbe: 'feuer', ton: 5, flach: true },
    { form: 'kasten', x: -4, y: 0, b: 3, h: 7, farbe: 'metall', ton: 2 },
    { form: 'kasten', x: 0, y: 0, b: 9, h: 3.6, farbe: 'metall', ton: 4 },
    { form: 'vieleck', punkte: [[4, -2], [8, 0], [4, 2]], farbe, ton: 4, flach: true },
  ],
});
geschossbild('granate', {
  groesse: 14,
  teile: (farbe) => [
    { form: 'kreis', r: 4, farbe: 'oliv', ton: 3, rund: true },
    { form: 'kasten', x: 0, y: 0, b: 1.6, h: 7, farbe, ton: 4, flach: true },
  ],
});

geschossbild('splitter', {
  groesse: 14, umriss: false,
  teile: (farbe) => [
    { form: 'linie', x: -5, y: 0, x2: -1, y2: 0, dick: 1, farbe, ton: 3, flach: true },
    { form: 'vieleck', punkte: [[-2, -1.8], [4, 0], [-1, 1.6]], farbe: 'metall', ton: 5, flach: true },
    { form: 'vieleck', punkte: [[-2, 0], [2, 0], [-1, 1.6]], farbe, ton: 4, flach: true },
  ],
});

geschossbild('bombe', {
  groesse: 12,
  teile: (farbe) => [
    { form: 'kreis', r: 2.8, farbe: 'metall', ton: 2, rund: true },
    { form: 'kreis', r: 1.3, farbe, ton: 5, flach: true },
  ],
});

// Schüsse der Spieler haben ihre Farbe, alle anderen sind rot.
const reiheVon = (g) => SPIELERREIHE[FARBEN.indexOf(g.farbe)] ?? 'rot';

function hoehe(g) {
  if (!g.bogen) return 0;
  const t = Math.min(1, Math.max(0, 1 - g.rest / g.weit));
  return 4 * t * (1 - t) * BOGENHOEHE;
}

const maleGeschosse = (welche) => (ctx, z, bild) => {
  for (const g of z.geschosse) {
    if (!welche(z, g)) continue;
    const { x, y } = bild.pos(g), farbe = reiheVon(g), r = Math.max(1.4, g.radius / 3), h = hoehe(g);
    const { groesse, teile, umriss = true } = bilder.get(g.aussehen) ?? bilder.get('schuss');
    const f = gedreht(`geschoss/${g.aussehen}/${farbe}/${r}`, groesse, g.richtung, () => teile(farbe, r), umriss);
    maleSchein(ctx, x, y - h, 9, g.brennen ? 'feuer' : farbe, 0.5);
    maleFigur(ctx, f, x, y - h, 0);
    if (h > 0) {                  // der Schatten bleibt am Boden
      ctx.globalAlpha = 0.4;
      ctx.fillStyle = '#000';
      ctx.fillRect(x - 2.5 * PIXEL, y - PIXEL, 5 * PIXEL, 2 * PIXEL);
      ctx.globalAlpha = 1;
    }
  }
};

system({
  name: 'geschossbild',
  zeichnen: [
    { ebene: 50, imZeitstopp: true, male: maleGeschosse((z, g) => !z.zeitstopp || g.team === 'spieler') },
    { ebene: 36, male: maleGeschosse((z, g) => !!z.zeitstopp && g.team !== 'spieler') },        // im Zeitstopp gehören sie zur Welt
  ],
});
