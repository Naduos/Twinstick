// Krieger: lauert kurz ganz still, schnellt dann weit nach vorn und schlägt mit beiden Klingen zu.
import { maleSchein } from '../../../kern/pixel/bilder.js';
import { kreiseTreffen } from '../../../kern/kollision.js';
import { aufBildschirm, fahre, jage, wechsle } from '../../../kern/gegner/verhalten.js';
import { linieFrei, richtung } from '../../../kern/gegner/wegsuche.js';
import { melde } from '../../../kern/systeme.js';
import { vieleck } from '../../bilder/teile.js';
import { maleGegner, punkt } from '../bild.js';
import { hiebe, maleHieb, schlaegtZu } from '../klinge.js';
import { beide, beine, brust, fangarm, kopf, leib } from '../rasse.js';
import { eigenerGegner } from '../werte.js';

const NAH = 95, SPRINGT_AB = 350;      // näher schlägt er gleich zu, ab hier schnellt er los
const LAUERN = 38, FEST = 10, KURZ = 20;                  // die letzten Schritte zielt er nicht mehr nach
const VORSTOSS = 1150, WEIT = 400;     // Tempo und Länge des Vorstoßes
const HIEBWEITE = 88, PAUSE = 48;

const teile = (auf, lauf) => [
  ...beine(1 + lauf * 0.06), ...leib(19, 5), ...beide((s) => vieleck([[1, s], [-4, s * 6], [-13, s * 6.5], [-9, s * 2]], 'chitin', 5)), brust(), ...fangarm(-1, 5, auf), ...fangarm(1, 5, auf), ...kopf(11),
];

eigenerGegner({
  name: 'biom1-krieger', level: 3, leben: 270, schaden: 25, tempo: 215, radius: 26, zaehlt: 'mittel',
  neu(z, g) { g.hiebAb = null; g.lauertAb = z.schritt + (g.id % 5) * 12; wechsle(z, g, 'jagen'); },
  handle(z, g, lage) {
    if (g.zustand === 'jagen') {
      const sieht = aufBildschirm(z, g, 10) && linieFrei(z, g, lage.ziel, 14);
      if (sieht && lage.weit < NAH) { g.blick = richtung(g, lage.ziel); wechsle(z, g, 'holtAus', KURZ); } else if (sieht && lage.weit < SPRINGT_AB && z.schritt >= g.lauertAb) {
        melde(z, 'geraeusch', { name: 'biom1-lauern', x: g.x, y: g.y });
        wechsle(z, g, 'lauert', LAUERN);
      } else jage(z, g, lage);
    } else if (g.zustand === 'schnellt') {
      const wand = fahre(z, g, g.blick, VORSTOSS), da = lage.spieler.some((s) => kreiseTreffen({ ...g, radius: g.radius + 22 }, s));
      if (!da && !wand && z.schritt < g.bis) return;
      hiebe(z, g, lage.spieler, HIEBWEITE);
      g.lauertAb = z.schritt + PAUSE + 25;
      wechsle(z, g, 'ruht', PAUSE);
    } else {
      if ((g.zustand === 'lauert' || g.zustand === 'holtAus') && z.schritt < g.bis - FEST) g.blick = richtung(g, lage.ziel);
      if (z.schritt < g.bis) return;
      if (g.zustand === 'lauert') { melde(z, 'geraeusch', { name: 'biom1-vorstoss', x: g.x, y: g.y }); wechsle(z, g, 'schnellt', Math.round((WEIT * 60) / VORSTOSS)); } else if (g.zustand === 'holtAus') { hiebe(z, g, lage.spieler, HIEBWEITE); wechsle(z, g, 'ruht', PAUSE); } else wechsle(z, g, 'jagen');
    }
  },
  malePixel(ctx, z, g, x, y) {
    const auf = schlaegtZu(z, g) || g.zustand === 'schnellt' ? 1 : 0, lauf = g.zustand === 'jagen' ? Math.floor(z.schritt / 5) % 2 : 0;
    if (g.zustand === 'schnellt') for (let i = 1; i < 24; i++) punkt(ctx, x - g.blick.x * i * 7 - g.blick.y * (((i * 7) % 5) - 2) * 9, y - g.blick.y * i * 7 + g.blick.x * (((i * 7) % 5) - 2) * 9, 'violett', i < 10 ? 4 : 2, 3, 2);
    maleGegner(ctx, g, x, y, `${auf}/${lauf}`, 76, () => teile(auf, lauf), { schein: g.wach ? 'violett' : null });
    if (g.zustand === 'lauert') maleSchein(ctx, x + g.blick.x * 34, y + g.blick.y * 34, 13, 'pink', 0.3 + 0.6 * (1 - (g.bis - z.schritt) / LAUERN));
    maleHieb(ctx, z, g, x, y, HIEBWEITE);
  },
});
