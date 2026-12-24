// Roller: liegt da wie Schrott, nur sein Auge glimmt. Kommt man nah, rollt er los und wird immer schneller, bis er gegen
// etwas stößt. Der Aufprall verletzt auch ihn selbst, je schneller, desto mehr.
import { maleSchein } from '../../../kern/pixel/bilder.js';
import { bebe } from '../../../kern/kamera.js';
import { kreiseTreffen } from '../../../kern/kollision.js';
import { fahre, jage, wechsle } from '../../../kern/gegner/verhalten.js';
import { richtung, wegFrei } from '../../../kern/gegner/wegsuche.js';
import { verletze } from '../../../kern/schaden.js';
import { melde } from '../../../kern/systeme.js';
import { zufallGanz } from '../../../kern/zufall.js';
import { FLACH, kasten, kreis, linie } from '../../bilder/teile.js';
import { auge, kabel, maleGegner, punkt } from '../bild.js';
import { lenke } from '../hilfen.js';
import { eigenerGegner } from '../werte.js';

const NAH = 290;                       // so nah muss man sein, damit er aufwacht
const RUCKELN = 32, PAUSE = 75;
const ANFANG = 110, SCHNELLER = 8, HOECHSTENS = 660;       // Pixel pro Sekunde, SCHNELLER kommt in jedem Schritt dazu
const LENKEN = 0.022;                  // so schlecht lenkt er
const LANGSAM = 95;                    // so kriecht er, wenn etwas im Weg steht
const SELBST = 0.4;                    // so viel seiner Leben kostet ihn ein Aufprall mit vollem Tempo
const MINDESTENS = 0.35;               // so viel vom Schaden macht er auch ganz langsam
const LIEGT = [[1, 0], [0.8, 0.6], [0, 1], [-0.6, 0.8], [-1, 0], [-0.8, -0.6], [0, -1], [0.6, -0.8]];
const BILDER = 8;

// n = Drehung des Rumpfs von 0 bis 2 Pi
const teile = (n, rollt, glimmt) => {
  const s = rollt ? Math.sin(n) : 1, x = (((n / 6.284) * 14) % 14) - 7;
  return [
    linie(-3, 12, -5, 20, 3.4, 'metall', 2), linie(-5, 20, rollt ? -2 : 0, 23, 3, 'kette', 3), linie(4, 12, 5, 16, 3.2, 'metall', 2), kabel(5, 16, 8, 19), kabel(5, 16, 4, 20, 'gelb'),
    linie(0, -7, 9 * s + 2, -12, 3.2, 'metall', 2), linie(9 * s + 2, -12, 13 * s + 2, -7, 2.8, 'metall', 3), kreis(13 * s + 2, -6, 2.4, 'kette', 3),
    kasten(0, 0, 17, 23, 'gegner', 2, { ecke: 4, rost: 0.7 }), kasten(-4, 0, 2.5, 19, 'gegner', 1), kasten(3, 0, 7, 19, 'gegner', 3, { rost: 0.5 }),
    kasten(0, 10, 15, 3.6, 'metall', 3, { ecke: 1 }), kasten(0, -9, 15, 3.6, 'metall', 3, { ecke: 1 }), kasten(0, -14, 9, 8, 'huelle', 3, { ecke: 2, rost: 0.5 }),
    kasten(x * 0.6 + 1, 2, 6, 7, 'kette', 1, FLACH), kabel(x * 0.6 - 1, 0, x * 0.6 + 3, 4), kabel(x * 0.6 + 3, 1, x * 0.6, 4, 'gelb'),
    ...(glimmt ? [kreis(1, -14.5, 2, 'kette', 0, FLACH), kreis(1, -14.5, 1.1, 'rot', 3, FLACH)] : auge(1.5, -14.5, 1.5)),
  ];
};

function pralle(z, g, opfer) {
  const anteil = Math.min(1, g.fahrt / HOECHSTENS);
  if (opfer) verletze(z, opfer, g.schaden * Math.max(MINDESTENS, anteil), g.id);
  bebe(z, 2 + 5 * anteil, 12);
  melde(z, 'geraeusch', { name: 'biom1-aufprall', x: g.x, y: g.y });
  wechsle(z, g, 'pause', PAUSE);
  verletze(z, g, g.maxLeben * SELBST * anteil, g.id);
}

eigenerGegner({
  name: 'biom1-roller', level: 1, leben: 150, schaden: 35, tempo: LANGSAM, radius: 27, zaehlt: 'zaeh',
  neu(z, g) {
    const [x, y] = LIEGT[zufallGanz(z.zufall, 0, LIEGT.length - 1)];
    g.blick = { x, y }; g.fahrt = 0; g.weg = 0;
    wechsle(z, g, 'liegt');
  },
  handle(z, g, lage) {
    if (g.zustand === 'liegt') {
      if (lage.weit < NAH || g.leben < g.maxLeben) wechsle(z, g, 'kriecht');
      return;
    }
    if (g.zustand === 'kriecht') {
      if (!lage.frei && !wegFrei(z, g, lage.ziel, 10)) { jage(z, g, lage); g.weg += 2; return; }
      g.blick = richtung(g, lage.ziel);
      melde(z, 'geraeusch', { name: 'biom1-rollen', x: g.x, y: g.y });
      wechsle(z, g, 'ruckelt', RUCKELN);
    } else if (g.zustand === 'rollt') {
      g.fahrt = Math.min(HOECHSTENS, g.fahrt + SCHNELLER);
      g.blick = lenke(g.blick, richtung(g, lage.ziel), LENKEN);
      g.weg += g.fahrt / 60;
      const wand = fahre(z, g, g.blick, g.fahrt), opfer = lage.spieler.find((s) => kreiseTreffen(g, s));
      if (opfer || wand) pralle(z, g, opfer);
    } else if (z.schritt >= g.bis) {
      if (g.zustand === 'ruckelt') { g.fahrt = ANFANG; wechsle(z, g, 'rollt'); } else wechsle(z, g, 'kriecht');
    }
  },
  malePixel(ctx, z, g, x, y) {
    const rollt = g.zustand === 'rollt' || g.zustand === 'kriecht', n = rollt ? Math.floor(g.weg / 14) % BILDER : 0, glimmt = g.zustand === 'liegt';
    const wackel = g.zustand === 'ruckelt' ? (z.schritt % 6 < 3 ? 3 : -3) : 0;
    if (g.zustand === 'rollt' && g.fahrt > 200) {                // Staub hinter ihm
      for (let i = 0; i < 9; i++) {
        const d = 26 + ((z.schritt * 3 + i * 17) % 60), q = ((i * 23) % 60) - 30;
        punkt(ctx, x - g.blick.x * d - g.blick.y * q, y - g.blick.y * d + g.blick.x * q, 'biom1-sand', i % 2 ? 5 : 3, 2, 2);
      }
    }
    maleGegner(ctx, g, x + wackel, y, `${n}/${rollt}/${glimmt}`, 60, () => teile((n / BILDER) * 6.283, rollt, glimmt), { schein: glimmt || !g.wach ? null : 'rot' });
    const kopf = { x: x + wackel + g.blick.x * 3 + g.blick.y * 39, y: y + g.blick.y * 3 - g.blick.x * 39 };
    if (glimmt) maleSchein(ctx, kopf.x, kopf.y, 5, 'rot', 0.25 + 0.2 * Math.sin(z.schritt / 25 + g.id)); else if (g.zustand === 'ruckelt') maleSchein(ctx, kopf.x, kopf.y, 10, 'rot', 0.9);
  },
});
