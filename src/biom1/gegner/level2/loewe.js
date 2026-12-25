// Dämonischer Löwe: Seine Augen glühen auf, dann folgt ein Laserstrahl den Spielern langsam. Aus der Nähe springt er sie an.
import { PIXEL, maleSchein } from '../../../kern/pixel/bilder.js';
import { REIHEN } from '../../../kern/pixel/farben.js';
import { kreiseTreffen } from '../../../kern/kollision.js';
import { aufBildschirm, fahre, jage, wechsle } from '../../../kern/gegner/verhalten.js';
import { richtung, schussFrei, schussHaelt } from '../../../kern/gegner/wegsuche.js';
import { verletze } from '../../../kern/schaden.js';
import { melde } from '../../../kern/systeme.js';
import { SCHONZEIT, SICHT_B } from '../../../kern/werte.js';
import { FLACH, kasten, kreis, linie, vieleck } from '../../bilder/teile.js';
import { maleGegner, punkt } from '../bild.js';
import { abstandZurStrecke, drehe, lenke } from '../hilfen.js';
import { eigenerGegner } from '../werte.js';

const NAH = 250, DUCKEN = 24, SPRUNG = 330, SCHNELLER = 3.1, PAUSE = 46;
const WEITE = 620, GLUEHEN = 42, LASERN = 120, KUEHLEN = 170;
const PRANKE = 20, PRO_SEKUNDE = 25;   // Schaden, beides so wie es in diesem Level gilt
const DREHT = 0.0035;                  // Bogenmaß pro Schritt, so langsam folgt der Strahl: Wer quer dazu fährt, kommt sofort heraus
const DICK = 9, MAUL = 42;

const beide = (mache) => [-1, 1].flatMap(mache);
const maehne = (n, a, b, farbe, ton, d = 0) => vieleck(Array.from({ length: n * 2 }, (_, i) => { const w = ((i + d) / n) * Math.PI, r = i % 2 ? a : b + (i % 3) * 1.4; return [9 + Math.cos(w) * r, Math.sin(w) * r]; }), farbe, ton);
// lauf: Beine nach vorn oder hinten, -1 bis 1. glueht: 0 aus, 1 an
const teile = (lauf, glueht) => [
  linie(-14, 0, -21, 4 * (lauf || 1), 2, 'gegner', 2), linie(-21, 4 * (lauf || 1), -26, 1, 2, 'gegner', 2), vieleck([[-25, 3], [-28, -4], [-32, 0], [-29, 4]], 'feuer', 2),
  ...beide((s) => {
    const v = s * lauf * 4;
    return [linie(-10, s * 6, -15 - v, s * 11, 4, 'gegner', 2), linie(-15 - v, s * 11, -10 - v, s * 13, 3.4, 'gegner', 3), linie(-2, s * 6, 1 + v, s * 15, 4.4, 'gegner', 2), linie(1 + v, s * 15, 9 + v, s * 17.5, 4, 'gegner', 3),
      ...[-1.4, 0, 1.4].map((d) => linie(10 + v, s * 17.5 + d, 13 + v, s * 17.5 + d * 1.5, 0.9, 'knochen', 4, FLACH))];
  }),
  kasten(-5, 0, 22, 13, 'gegner', 2, { ecke: 5, rost: 0.5 }), ...[-12, -8, -4, 0].map((x) => vieleck([[x - 2, -2], [x + 2, 0], [x - 2, 2], [x - 4.5, 0]], 'knochen', 3)),
  ...beide((s) => [linie(-11, s * 3, -8, s * 5.6, 1, 'feuer', 3, FLACH), linie(-5, s * 3, -2, s * 5.6, 1, 'feuer', 3, FLACH)]),
  maehne(12, 9, 14, 'feuer', 2), maehne(12, 8, 11.5, 'chitin', 3, 0.6), maehne(9, 5, 8, 'violett', 1), ...beide((s) => [kreis(6, s * 5.5, 2.2, 'gegner', 3)]),
  vieleck([[4, -5], [12, -5.5], [20, -3], [23, 0], [20, 3], [12, 5.5], [4, 5]], 'gegner', 4), vieleck([[15, -1.6], [23, 0], [15, 1.6]], 'gegner', 1), ...beide((s) => [linie(17, s * 3, 20, s * 4, 1.2, 'knochen', 5, FLACH)]),
  ...beide((s) => [kreis(13.5, s * 3.4, glueht ? 2.2 : 1.5, glueht ? 'feuer' : 'rot', 4, FLACH), kreis(14, s * 3.4, glueht ? 1.2 : 0.7, glueht ? 'feuer' : 'rot', 5, FLACH)]),
];

function strahlende(z, g) {
  const p = { x: g.x + g.blick.x * MAUL, y: g.y + g.blick.y * MAUL };
  for (let weg = MAUL; weg < SICHT_B * 0.75; weg += 8) {
    if (schussHaelt(z, p.x, p.y, 4)) break;
    p.x += g.blick.x * 8; p.y += g.blick.y * 8;
  }
  return p;
}

function lasere(z, g, lage) {
  const r = richtung(g, lage.ziel), quer = g.blick.x * r.y - g.blick.y * r.x, vorn = g.blick.x * r.x + g.blick.y * r.y;
  g.blick = vorn > 0 && Math.abs(quer) < DREHT ? r : drehe(g.blick, quer > 0 ? DREHT : -DREHT);
  g.strahl = strahlende(z, g);
  // Nach jedem Treffer ist man kurz geschützt, darum kommt der Schaden in Stücken
  const schaden = (g.schaden / PRANKE) * PRO_SEKUNDE * (SCHONZEIT / 60);
  for (const s of lage.spieler) if (abstandZurStrecke(s, g, g.strahl) < s.radius + DICK) verletze(z, s, schaden, g.id);
}

eigenerGegner({
  name: 'biom1-loewe', level: 2, leben: 300, schaden: PRANKE, tempo: 245, radius: 31, zaehlt: 'zaeh',
  neu(z, g) { g.strahl = null; g.laserAb = z.schritt + 40; wechsle(z, g, 'jagen'); },
  handle(z, g, lage) {
    if (g.zustand === 'jagen') {
      const sieht = lage.weit < WEITE && aufBildschirm(z, g, 20) && schussFrei(z, g, lage.ziel, 6);
      if (sieht && lage.weit < NAH) { g.blick = richtung(g, lage.ziel); melde(z, 'geraeusch', { name: 'biom1-fauchen', x: g.x, y: g.y }); wechsle(z, g, 'duckt', DUCKEN); } else if (sieht && z.schritt >= g.laserAb) { g.blick = richtung(g, lage.ziel); melde(z, 'geraeusch', { name: 'biom1-gluehen', x: g.x, y: g.y }); wechsle(z, g, 'glueht', GLUEHEN); } else jage(z, g, lage);
    } else if (g.zustand === 'springt') {
      const wand = fahre(z, g, g.blick, g.tempo * SCHNELLER), opfer = lage.spieler.find((s) => kreiseTreffen(g, s));
      if (opfer) verletze(z, opfer, g.schaden, g.id);
      if (opfer || wand || z.schritt >= g.bis) wechsle(z, g, 'ruht', PAUSE);
    } else if (g.zustand === 'lasert') {
      lasere(z, g, lage);
      if (z.schritt >= g.bis) { g.strahl = null; g.laserAb = z.schritt + KUEHLEN; wechsle(z, g, 'ruht', PAUSE); }
    } else {
      if (g.zustand === 'glueht') g.blick = lenke(g.blick, richtung(g, lage.ziel), 0.06);
      if (z.schritt < g.bis) return;
      if (g.zustand === 'duckt') wechsle(z, g, 'springt', Math.round((SPRUNG * 60) / (g.tempo * SCHNELLER)));
      else if (g.zustand === 'glueht') { melde(z, 'geraeusch', { name: 'biom1-laser', x: g.x, y: g.y }); wechsle(z, g, 'lasert', LASERN); } else wechsle(z, g, 'jagen');
    }
  },
  malePixel(ctx, z, g, x, y) {
    const rennt = g.zustand === 'jagen', lauf = g.zustand === 'springt' ? 1 : rennt ? [1, 0, -1, 0][Math.floor(z.schritt / 6) % 4] : 0, glueht = g.zustand === 'glueht' || g.zustand === 'lasert';
    maleGegner(ctx, g, x, y, `${lauf}/${glueht}`, 74, () => teile(lauf, glueht), { hoehe: g.zustand === 'springt' ? 9 : 4 });
    if (glueht) maleSchein(ctx, x + g.blick.x * 36, y + g.blick.y * 36, 14, 'feuer', g.zustand === 'lasert' || z.schritt % 8 < 4 ? 0.8 : 0.4);
  },
});

// Zwei dünne Strahlen aus den Augen, die sich am Ende treffen
export function maleLaser(ctx, z, bild) {
  for (const g of z.gegner) {
    if (!g.strahl || g.tot) continue;
    const { x, y } = bild.pos(g), nx = -g.blick.y, ny = g.blick.x, weit = Math.sqrt((g.strahl.x - x) ** 2 + (g.strahl.y - y) ** 2), flackern = Math.floor(z.schritt / 2) % 2;
    for (const s of [-1, 1]) {
      for (let d = MAUL - 4; d < weit; d += PIXEL) {
        const ab = s * 9 * (1 - (0.75 * d) / weit), px = x + g.blick.x * d + nx * ab, py = y + g.blick.y * d + ny * ab;
        punkt(ctx, px - PIXEL, py - PIXEL, 'feuer', 2 + flackern, 3, 3);
        ctx.fillStyle = REIHEN.feuer[5];
        ctx.fillRect(Math.round(px / PIXEL) * PIXEL, Math.round(py / PIXEL) * PIXEL, PIXEL, PIXEL);
      }
    }
    for (let d = 60; d < weit; d += 70) maleSchein(ctx, x + g.blick.x * d, y + g.blick.y * d, 14, 'feuer', 0.35);
    maleSchein(ctx, g.strahl.x, g.strahl.y, 15, 'feuer', 0.9);
  }
}
