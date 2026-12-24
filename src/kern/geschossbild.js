import { system } from './systeme.js';
import { FARBEN } from './werte.js';
import { gedreht, maleFigur, maleSchein } from './pixel/bilder.js';
import { SPIELERREIHE } from './pixel/farben.js';

// Schüsse der Spieler haben ihre Farbe, alle anderen sind rot.
const reiheVon = (g) => SPIELERREIHE[FARBEN.indexOf(g.farbe)] ?? 'rot';

system({
  name: 'geschossbild',
  zeichnen: [{
    ebene: 50,
    male(ctx, z, bild) {
      for (const g of z.geschosse) {
        const { x, y } = bild.pos(g), farbe = reiheVon(g), r = Math.max(1.4, g.radius / 3);
        maleSchein(ctx, x, y, 9, farbe, 0.5);
        maleFigur(ctx, gedreht(`geschoss/${farbe}/${r}`, 22, g.richtung, () => [
          { form: 'linie', x: -8, y: 0, x2: 0, y2: 0, dick: r * 1.1, farbe, ton: 3, flach: true },
          { form: 'linie', x: -4, y: 0, x2: 1, y2: 0, dick: r * 2, farbe, ton: 4, flach: true },
          { form: 'linie', x: -2, y: 0, x2: 1, y2: 0, dick: r * 1.1, farbe, ton: 5, flach: true },
        ], false), x, y);
      }
    },
  }],
});
