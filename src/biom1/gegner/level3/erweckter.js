// Der Wiedererweckte: ein geopferter Roboter, den Magie zusammenhält. Er kämpft wie ein Spieler: fährt seitlich, schießt gezielt,
// sprintet zur Seite und schießt ab und zu eine Rakete.
import { maleSchein } from '../../../kern/pixel/bilder.js';
import { aufBildschirm, fahre, jage, wechsle } from '../../../kern/gegner/verhalten.js';
import { richtung, schussFrei } from '../../../kern/gegner/wegsuche.js';
import { melde } from '../../../kern/systeme.js';
import { FLACH, RUND, kasten, kreis, linie, vieleck } from '../../bilder/teile.js';
import { maleGegner, punkt } from '../bild.js';
import { schuss } from '../fernkampf.js';
import { normiert, vorhalt } from '../hilfen.js';
import { beide } from '../rasse.js';
import { eigenerGegner } from '../werte.js';

const SCHUSS = 12, RAKETE = 35;
const WEITE = 520, FERN = 380, NAH = 230;                  // in diesem Bereich bleibt er
const TAKT = 13, SALVE = 7, LUFT = 46, TEMPO = 560;
const SPRINT = 13, SPRINTTEMPO = 900, SPRINTPAUSE = 135;
const RAKETENPAUSE = 270, ANSAGE = 26, KNALL = 100;

const teile = (an) => [
  ...beide((s) => [linie(-6, s * 8, -13, s * 19, 2.6, 'fleisch', 4), linie(-13, s * 19, -19, s * 21, 1.8, 'fleisch', 5), linie(5, s * 9, 13, s * 18, 3, 'fleisch', 4), linie(13, s * 18, 25, s * 13, 2.6, 'knochen', 4)]),
  ...beide((s) => [kasten(-0.5, s * 10, 25, 7, 'metall', 2, { ecke: 1, rost: 0.6 }), ...[-9, -4, 1, 6].map((x) => linie(x, s * 8, x, s * 12, 1, 'kette', 1, FLACH))]),
  kasten(0, 0, 23, 16, 'metall', 3, { ecke: 3, rost: 0.7 }), vieleck([[-8, -6], [2, -7], [8, -1], [4, 6], [-6, 6], [-10, 0]], 'fleisch', 1), linie(-9, -3, 6, 3, 1.2, 'fleisch', 5, FLACH), linie(-6, 5, 5, -5, 1.2, 'fleisch', 5, FLACH),
  linie(4, 0, 21, 0, 5, 'metall', 3), kreis(22, 0, 1.8, 'pink', an ? 5 : 3, FLACH), kreis(-1, 0, 5, 'pink', 2, RUND), kreis(-1, 0, 2.4, 'pink', an ? 5 : 4, FLACH),
  ...[-2.4, 0, 2.4].map((y) => vieleck([[-12, y * 2.6 - 1.6], [-20 + Math.abs(y), y * 3.6], [-12, y * 2.6 + 1.6]], 'knochen', 4)), ...beide((s) => [kreis(8, s * 4.6, 1.3, 'pink', 5, FLACH)]),
];

// Hält Abstand und umkreist sein Ziel. An einer Wand kehrt er um.
function umkreise(z, g, lage) {
  const r = richtung(g, lage.ziel), vor = lage.weit > FERN ? 0.8 : lage.weit < NAH ? -0.9 : 0, weg = normiert(r.x * vor - r.y * g.seite, r.y * vor + r.x * g.seite);
  if (fahre(z, g, weg, g.tempo) && z.schritt >= g.wendeAb) { g.seite = -g.seite; g.wendeAb = z.schritt + 30; }
  g.blick = r;
}

eigenerGegner({
  name: 'biom1-erweckter', level: 3, leben: 1800, schaden: SCHUSS, tempo: 235, radius: 34, zaehlt: 'zaeh',
  neu(z, g) { Object.assign(g, { nr: 0, seite: 1, wendeAb: 0, schussAb: z.schritt + 50, sprintAb: z.schritt + 90, raketeAb: z.schritt + 150, weg: null }); wechsle(z, g, 'kaempft'); },
  handle(z, g, lage) {
    if (g.zustand === 'sprintet') {
      if (fahre(z, g, g.weg, SPRINTTEMPO) || z.schritt >= g.bis) wechsle(z, g, 'kaempft');
      return;
    }
    const sieht = lage.weit < WEITE && aufBildschirm(z, g, 30) && schussFrei(z, g, lage.ziel, 6);
    if (g.zustand === 'zielt') {                           // gleich kommt die Rakete
      g.blick = richtung(g, vorhalt(lage.ziel, 20));
      if (z.schritt < g.bis) return;
      schuss(z, g, { vorn: 62, schaden: 0, tempo: 520, radius: 8, aussehen: 'rakete', explosion: { radius: KNALL, schaden: (g.schaden / SCHUSS) * RAKETE } });
      melde(z, 'geraeusch', { name: 'biom1-rakete', x: g.x, y: g.y });
      g.raketeAb = z.schritt + RAKETENPAUSE;
      wechsle(z, g, 'kaempft');
      return;
    }
    if (!sieht) { jage(z, g, lage); return; }
    umkreise(z, g, lage);
    if (z.schritt >= g.raketeAb) { wechsle(z, g, 'zielt', ANSAGE); return; }
    if (z.schritt >= g.sprintAb) {
      g.seite = -g.seite; g.sprintAb = z.schritt + SPRINTPAUSE + (g.nr % 3) * 20;
      g.weg = { x: -g.blick.y * g.seite, y: g.blick.x * g.seite };
      melde(z, 'geraeusch', { name: 'biom1-vorstoss', x: g.x, y: g.y });
      wechsle(z, g, 'sprintet', SPRINT);
      return;
    }
    if (z.schritt < g.schussAb) return;
    g.nr++;
    g.schussAb = z.schritt + (g.nr % SALVE ? TAKT : LUFT);
    schuss(z, g, { vorn: 62, tempo: TEMPO, blick: g.nr % 2 ? g.blick : richtung(g, vorhalt(lage.ziel, 16)) });
  },
  malePixel(ctx, z, g, x, y) {
    const an = g.zustand === 'zielt' || z.schritt % 40 < 20;
    if (g.zustand === 'sprintet') for (let i = 1; i < 20; i++) punkt(ctx, x - g.weg.x * i * 8 - g.weg.y * (((i * 7) % 7) - 3) * 9, y - g.weg.y * i * 8 + g.weg.x * (((i * 7) % 7) - 3) * 9, 'pink', i % 2 ? 4 : 3, 3, 2);
    maleSchein(ctx, x, y, 40, 'pink', an ? 0.45 : 0.3);
    maleGegner(ctx, g, x, y, an, 72, () => teile(an), { hoehe: 4, schein: null });
    if (g.zustand === 'zielt') maleSchein(ctx, x + g.blick.x * 62, y + g.blick.y * 62, 14, 'rot', 0.9);
  },
});
