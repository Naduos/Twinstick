// Drohne: läuft, fliegt aber nicht. Mit den Flügeln sprintet sie für einen Augenblick sehr schnell heran und schlägt mit den
// Klingen zu. Aus der Entfernung spuckt sie Säuresalven, die keine Pfützen hinterlassen.
import { aufBildschirm, fahre, jage, wechsle } from '../../../kern/gegner/verhalten.js';
import { linieFrei, richtung } from '../../../kern/gegner/wegsuche.js';
import { kreiseTreffen } from '../../../kern/kollision.js';
import { maleSchein } from '../../../kern/pixel/bilder.js';
import { melde } from '../../../kern/systeme.js';
import { FLACH, kasten, kreis, linie, vieleck } from '../../bilder/teile.js';
import { maleGegner } from '../bild.js';
import { lenke } from '../hilfen.js';
import { hiebe, maleHieb, schlaegtZu } from '../klinge.js';
import { beide, fangarm, kopf, leib } from '../rasse.js';
import { spucke } from '../saeure.js';
import { eigenerGegner } from '../werte.js';

const KLINGEN = 22, SAEURE = 7;
const NAH = 100, HIEBWEITE = 98, AUSHOLEN = 18, PAUSE = 34;
const SPRINT_AB = 480, SCHWIRREN = 24, SPRINT = 34, SPRINTTEMPO = 930, SPRINTPAUSE = 170;
const SALVE_AB = 520, ANSETZEN = 26, SCHUESSE = 5, TAKT = 9, SALVENPAUSE = 190;

const teile = (auf, fl) => [
  ...beide((s) => [
    vieleck([[0, s * 2], [-9, s * (13 + fl)], [-23, s * (15 + fl)], [-19, s * (8 + fl)], [-8, s * 3]], 'tuerkis', 3), linie(-1, s * 3, -20, s * (13 + fl), 0.9, 'tuerkis', 5, FLACH),
    vieleck([[-2, s * 2], [-13, s * 7.5], [-22, s * 7], [-14, s * 2.5]], 'tuerkis', 2),
  ]),
  ...leib(21, 4.4, 2), kasten(2, 0, 13, 7, 'violett', 3, { ecke: 3 }), ...beide((s) => [linie(0, s * 4.4, 8, s * 5, 2.6, 'chitin', 5), kreis(8.6, s * 5, 1.3, 'gruen', 4, FLACH)]),
  ...fangarm(-1, 5, auf, 1.15), ...fangarm(1, 5, auf, 1.15), ...kopf(10, 1.05, 4),
];

function entscheide(z, g, lage) {
  const sieht = aufBildschirm(z, g, 10) && linieFrei(z, g, lage.ziel, 14);
  if (sieht && lage.weit < NAH) { g.blick = richtung(g, lage.ziel); wechsle(z, g, 'holtAus', AUSHOLEN); } else if (sieht && lage.weit < SPRINT_AB && z.schritt >= g.sprintAb) {
    melde(z, 'geraeusch', { name: 'biom1-schwirren', x: g.x, y: g.y });
    wechsle(z, g, 'schwirrt', SCHWIRREN);
  } else if (sieht && lage.weit < SALVE_AB && z.schritt >= g.salveAb) { g.nr = 0; wechsle(z, g, 'salve', ANSETZEN); } else jage(z, g, lage);
}

eigenerGegner({
  name: 'biom1-drohne', level: 3, leben: 380, schaden: KLINGEN, tempo: 210, radius: 28, zaehlt: 'zaeh',
  neu(z, g) { g.hiebAb = null; g.nr = 0; g.sprintAb = z.schritt + 40 + (g.id % 4) * 40; g.salveAb = z.schritt + 20 + (g.id % 3) * 40; wechsle(z, g, 'jagen'); },
  handle(z, g, lage) {
    if (g.zustand === 'jagen') { entscheide(z, g, lage); return; }
    if (g.zustand === 'sprintet') {
      g.blick = lenke(g.blick, richtung(g, lage.ziel), 0.05);
      const wand = fahre(z, g, g.blick, SPRINTTEMPO), da = lage.spieler.some((s) => kreiseTreffen({ ...g, radius: g.radius + 26 }, s));
      if (!wand && !da && z.schritt < g.bis) return;
      g.sprintAb = z.schritt + SPRINTPAUSE;
      wechsle(z, g, 'holtAus', AUSHOLEN / 2);
      return;
    }
    if (g.zustand === 'schwirrt' || g.zustand === 'salve') g.blick = richtung(g, lage.ziel);
    if (z.schritt < g.bis) return;
    if (g.zustand === 'schwirrt') wechsle(z, g, 'sprintet', SPRINT); else if (g.zustand === 'holtAus') { hiebe(z, g, lage.spieler, HIEBWEITE); wechsle(z, g, 'ruht', PAUSE); } else if (g.zustand === 'salve') {
      const seite = g.nr % 2 ? 16 : -16, ziel = { x: lage.ziel.x - g.blick.y * seite, y: lage.ziel.y + g.blick.x * seite };
      spucke(z, g, ziel, { radius: 26, pfuetze: 0, dauer: 28, vorn: 38, schaden: (g.schaden / KLINGEN) * SAEURE });
      if (++g.nr < SCHUESSE) wechsle(z, g, 'salve', TAKT); else { g.salveAb = z.schritt + SALVENPAUSE; wechsle(z, g, 'ruht', PAUSE); }
    } else wechsle(z, g, 'jagen');
  },
  malePixel(ctx, z, g, x, y) {
    const fliegt = g.zustand === 'schwirrt' || g.zustand === 'sprintet', auf = schlaegtZu(z, g) ? 1 : 0, fl = fliegt ? [4, -4][Math.floor(z.schritt / 2) % 2] : 0;
    if (g.zustand === 'sprintet') for (const n of [2, 1]) maleSchein(ctx, x - g.blick.x * n * 42, y - g.blick.y * n * 42, 20, 'biom1-tuerkis', 0.6 / n);
    maleGegner(ctx, g, x, y, `${auf}/${fl}`, 84, () => teile(auf, fl), { hoehe: fliegt ? 6 : 3, schein: g.wach ? 'violett' : null });
    if (g.zustand === 'salve') maleSchein(ctx, x + g.blick.x * 30, y + g.blick.y * 30, 13, 'gruen', 0.7);
    maleHieb(ctx, z, g, x, y, HIEBWEITE);
  },
});
