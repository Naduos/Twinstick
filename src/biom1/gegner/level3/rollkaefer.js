// Rollkäfer: rollt sich zusammen und ist dann geschützt. Er wird schnell, lenkt aber schlecht. Prallt er an eine Wand, liegt er
// zwei Sekunden lang auf dem Rücken und nimmt doppelten Schaden.
import { kreiseTreffen } from '../../../kern/kollision.js';
import { aufBildschirm, fahre, jage, wechsle } from '../../../kern/gegner/verhalten.js';
import { linieFrei, richtung } from '../../../kern/gegner/wegsuche.js';
import { verletze } from '../../../kern/schaden.js';
import { melde } from '../../../kern/systeme.js';
import { FLACH, RUND, kasten, kreis, linie } from '../../bilder/teile.js';
import { maleGegner, punkt } from '../bild.js';
import { lenke } from '../hilfen.js';
import { beide, kaeferbeine } from '../rasse.js';
import { eigenerGegner } from '../werte.js';

const ROLLT_AB = 430, EINROLLEN = 22, HOECHSTENS = 200;   // länger als HOECHSTENS Schritte rollt er nicht am Stück
const ANFANG = 260, SCHNELLER = 7, SPITZE = 590, LENKEN = 0.026;
const RUECKEN = 120, PAUSE = 45;
const BILDER = 4;

const laeuft = () => [
  ...kaeferbeine(8), kreis(6, 0, 2.6, 'chitin', 5), ...beide((s) => [kreis(7.6, s * 1.3, 0.8, 'pink', 4, FLACH)]), kasten(-1, 0, 13, 11, 'tuerkis', 1, { ecke: 5 }), ...[-5, -2, 1, 4].map((x) => linie(x, -4.4, x, 4.4, 1, 'tuerkis', 3, FLACH)),
];
const kugel = (n) => [
  kreis(0, 0, 7, 'tuerkis', 2, RUND), ...[-7, -3.5, 0, 3.5].map((q) => { const x = ((q + n * (3.5 / BILDER) + 7) % 14) - 7, h = Math.sqrt(Math.max(0.5, 40 - x * x)); return linie(x, -h, x, h, 1, 'tuerkis', 4, FLACH); }),
  ...[-4.5, 0, 4.5].map((y) => linie(5, y, 9.6, y * 1.3, 1.5, 'knochen', 4)), ...[-4.5, 4.5].map((y) => linie(-5, y, -9, y * 1.4, 1.5, 'knochen', 3)),
];
const liegt = (n) => [
  kasten(-1, 0, 13, 12, 'tuerkis', 1, { ecke: 5 }), kasten(-1, 0, 10, 8, 'fleisch', 4, { ecke: 4 }), ...[-4, -1, 2].map((x) => linie(x, -3, x, 3, 0.9, 'fleisch', 2, FLACH)),
  ...beide((s) => [-4, -1, 2].map((x, i) => linie(x, s * 1.5, x + ((i + n) % 2 ? 2.4 : -2.4), s * 7.5, 1.2, 'chitin', 5))), kreis(6, 0, 2.6, 'chitin', 5), ...beide((s) => [kreis(7.4, s * 1.3, 0.8, 'pink', 5, FLACH)]),
];

// Doppelter Schaden: Solange er auf dem Rücken liegt, hat er nur halb so viele Leben, der Anteil bleibt gleich.
const rechneLeben = (g, mal) => { g.leben *= mal; g.maxLeben *= mal; };

eigenerGegner({
  name: 'biom1-rollkaefer', level: 3, leben: 95, schaden: 15, tempo: 190, radius: 18, zaehlt: 'schwach',
  neu(z, g) { g.fahrt = 0; g.rolltAb = z.schritt + (g.id % 5) * 14; wechsle(z, g, 'laeuft'); },
  handle(z, g, lage) {
    if (g.zustand === 'laeuft') {
      if (lage.weit < ROLLT_AB && z.schritt >= g.rolltAb && aufBildschirm(z, g) && linieFrei(z, g, lage.ziel, 10)) { g.blick = richtung(g, lage.ziel); wechsle(z, g, 'rolltEin', EINROLLEN); } else jage(z, g, lage);
    } else if (g.zustand === 'rollt') {
      g.schonBis = z.schritt + 2;
      g.fahrt = Math.min(SPITZE, g.fahrt + SCHNELLER);
      g.blick = lenke(g.blick, richtung(g, lage.ziel), LENKEN);
      const wand = fahre(z, g, g.blick, g.fahrt), opfer = lage.spieler.find((s) => kreiseTreffen(g, s));
      if (opfer) verletze(z, opfer, g.schaden, g.id);
      if (wand) {
        g.schonBis = 0;
        rechneLeben(g, 0.5);
        melde(z, 'geraeusch', { name: 'biom1-panzer', x: g.x, y: g.y });
        wechsle(z, g, 'ruecken', RUECKEN);
      } else if (opfer || z.schritt >= g.bis) wechsle(z, g, 'ruht', PAUSE);
    } else if (z.schritt >= g.bis) {
      if (g.zustand === 'rolltEin') { g.fahrt = ANFANG; melde(z, 'geraeusch', { name: 'biom1-kugel', x: g.x, y: g.y }); wechsle(z, g, 'rollt', HOECHSTENS); return; }
      if (g.zustand === 'ruecken') rechneLeben(g, 2);
      g.rolltAb = z.schritt + 40;
      wechsle(z, g, 'laeuft');
    }
  },
  malePixel(ctx, z, g, x, y) {
    const n = Math.floor(z.schritt / 3) % BILDER, rund = g.zustand === 'rollt' || (g.zustand === 'rolltEin' && g.bis - z.schritt < 12), schein = g.wach ? 'violett' : null;
    if (g.zustand === 'rollt') for (let i = 0; i < 8; i++) punkt(ctx, x - g.blick.x * (22 + i * 6) - g.blick.y * (((i * 5) % 7) - 3) * 5, y - g.blick.y * (22 + i * 6) + g.blick.x * (((i * 5) % 7) - 3) * 5, 'biom1-tuerkis', i % 2 ? 4 : 3, 2, 2);
    if (rund) maleGegner(ctx, g, x, y, `kugel${n}`, 28, () => kugel(n), { schein }); else if (g.zustand === 'ruecken') maleGegner(ctx, g, x, y, `liegt${n % 2}`, 28, () => liegt(n % 2), { hoehe: 1, schein }); else maleGegner(ctx, g, x, y, 'laeuft', 28, laeuft, { hoehe: 2, schein });
  },
});
