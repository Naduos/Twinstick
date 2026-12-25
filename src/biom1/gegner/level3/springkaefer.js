// Springkäfer: klein, schnell, duckt sich kurz und springt die Spieler an.
import { kreiseTreffen } from '../../../kern/kollision.js';
import { aufBildschirm, fahre, jage, wechsle } from '../../../kern/gegner/verhalten.js';
import { linieFrei, richtung } from '../../../kern/gegner/wegsuche.js';
import { verletze } from '../../../kern/schaden.js';
import { melde } from '../../../kern/systeme.js';
import { FLACH, kreis, linie, vieleck } from '../../bilder/teile.js';
import { maleGegner } from '../bild.js';
import { beide } from '../rasse.js';
import { eigenerGegner } from '../werte.js';

const SPRINGT_AB = 290, DUCKEN = 18, SPRUNG = 24, WEIT = 330, HOCH = 55, PAUSE = 30;

const teile = (auf) => [
  ...beide((s) => (auf ? [linie(-3, s * 3, -12, s * 6, 2.4, 'orange', 3), linie(-12, s * 6, -19, s * 4, 1.6, 'orange', 4), linie(3, s * 3, 10, s * 6, 1.4, 'chitin', 5)]
    : [linie(-3, s * 3, -9, s * 9, 2.4, 'orange', 3), linie(-9, s * 9, -3, s * 12, 1.6, 'orange', 4), linie(3, s * 3, 6, s * 8, 1.4, 'chitin', 5)])),
  vieleck([[-9, 0], [-5, -4.6], [3, -4], [6, 0], [3, 4], [-5, 4.6]], 'orange', 2), linie(-8, 0, 4, 0, 1, 'orange', 0, FLACH), kreis(6, 0, 2.8, 'chitin', 5), ...beide((s) => [kreis(7.2, s * 1.6, 0.9, 'pink', 5, FLACH), linie(8, s, 12, s * 2.4, 1.2, 'knochen', 5)]),
];

eigenerGegner({
  name: 'biom1-springkaefer', level: 3, leben: 65, schaden: 12, tempo: 245, radius: 17, zaehlt: 'schwach',
  neu(z, g) { g.springtAb = z.schritt + (g.id % 6) * 10; wechsle(z, g, 'jagen'); },
  handle(z, g, lage) {
    if (g.zustand === 'jagen') {
      if (lage.weit < SPRINGT_AB && z.schritt >= g.springtAb && aufBildschirm(z, g) && linieFrei(z, g, lage.ziel, 10)) wechsle(z, g, 'duckt', DUCKEN); else jage(z, g, lage);
    } else if (g.zustand === 'springt') {
      const wand = fahre(z, g, g.blick, (WEIT * 60) / SPRUNG), opfer = lage.spieler.find((s) => kreiseTreffen(g, s));
      if (opfer) verletze(z, opfer, g.schaden, g.id);
      if (!opfer && !wand && z.schritt < g.bis) return;
      g.springtAb = z.schritt + PAUSE + 25;
      wechsle(z, g, 'ruht', PAUSE);
    } else {
      if (g.zustand === 'duckt' && z.schritt < g.bis - 5) g.blick = richtung(g, lage.ziel);
      if (z.schritt < g.bis) return;
      if (g.zustand === 'duckt') { melde(z, 'geraeusch', { name: 'biom1-huepf', x: g.x, y: g.y }); wechsle(z, g, 'springt', SPRUNG); } else wechsle(z, g, 'jagen');
    }
  },
  malePixel(ctx, z, g, x, y) {
    const springt = g.zustand === 'springt', t = springt ? 1 - (g.bis - z.schritt) / SPRUNG : 0, h = 4 * t * (1 - t) * HOCH, auf = springt || (g.zustand === 'jagen' && z.schritt % 14 < 5) ? 1 : 0;
    maleGegner(ctx, g, x, y - h, auf, 44, () => teile(auf), { hoehe: springt ? 7 : 2, schein: g.wach ? 'violett' : null });
  },
});
