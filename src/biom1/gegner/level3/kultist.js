// Kultist: beschwört abwechselnd Kreise unter den Spielern und eine Ringwelle mit Lücken. Opfert er gerade auf einem Altar
// (g.altar, siehe ../../ritual.js), bleibt er dort stehen und wendet sich nur zum Zaubern um.
import { maleSchein } from '../../../kern/pixel/bilder.js';
import { aufBildschirm, wechsle } from '../../../kern/gegner/verhalten.js';
import { linieFrei, richtung } from '../../../kern/gegner/wegsuche.js';
import { FLACH, RUND, kreis, linie, vieleck } from '../../bilder/teile.js';
import { maleGegner } from '../bild.js';
import { fernkampf, zieltGerade } from '../fernkampf.js';
import { beschwoereKreise, beschwoereWelle } from '../magie.js';
import { beide, kopf } from '../rasse.js';
import { eigenerGegner } from '../werte.js';

const SCHADEN = 30, WELLE = 20;
const WEITE = 540, ZAUBERN = 40, PAUSE = 110, ABSTAND = 50;

const teile = (wirkt) => [
  ...beide((s) => [linie(-2, s * 3, -10, s * 12, 1.5, 'chitin', 5)]), vieleck([[4, -6], [-6, -10], [-17, -8], [-14, -3.5], [-20, 0], [-14, 3.5], [-17, 8], [-6, 10], [4, 6]], 'fleisch', 2),
  vieleck([[3, -4], [-6, -6], [-13, -4], [-15, 0], [-13, 4], [-6, 6], [3, 4]], 'fleisch', 3), linie(-13, 0, 2, 0, 1.2, 'gelb', 4, FLACH), ...beide((s) => linie(-6, s * 7.5, 1, s * 4.5, 1, 'gelb', 3, FLACH)),
  ...beide((s) => (wirkt
    ? [linie(2, s * 4, 9, s * 12, 2.6, 'violett', 3), linie(9, s * 12, 17, s * 11, 2, 'knochen', 4), kreis(18, s * 11, 2.2, 'pink', 4, FLACH), kreis(18, s * 11, 1, 'pink', 5, FLACH)]
    : [linie(2, s * 4, 10, s * 8, 2.6, 'violett', 3), linie(10, s * 8, 14, s * 1.5, 2, 'knochen', 4)])),
  ...[-0.95, -0.5, 0.5, 0.95].map((w) => vieleck([3, 11, 3].map((r, i) => [5 - Math.cos(w) * r, Math.sin(w) * (i === 1 ? 13 : 4) + (i - 1) * 1.2]), 'knochen', 4)),
  ...kopf(7), kreis(8, 0, 1.6, 'pink', 5, FLACH), ...(wirkt ? [] : [kreis(15, 0, 2.4, 'pink', 3, RUND), kreis(15, 0, 1, 'pink', 5, FLACH)]),
];

function zaubere(z, g, spieler) {
  // Zwei Wellen kurz hintereinander ließen keine Lücke mehr, dann kommt ein Kreis
  if (g.runde++ % 2 && z.biom1.wellen.every((w) => z.schritt - w.ab > ABSTAND)) beschwoereWelle(z, g, (g.schaden / SCHADEN) * WELLE);
  else beschwoereKreise(z, g, spieler.filter((s) => (s.x - g.x) ** 2 + (s.y - g.y) ** 2 < (WEITE + 120) ** 2));
}

const frei = fernkampf({ weite: WEITE, zuNah: 270, zielen: ZAUBERN, fest: 0, schuesse: 1, pause: PAUSE, feuere(z, g) { zaubere(z, g, z.spieler.filter((s) => !s.tot)); } });

eigenerGegner({
  name: 'biom1-kultist', level: 3, leben: 240, schaden: SCHADEN, tempo: 165, radius: 26, zaehlt: 'zaeh',
  neu(z, g) { g.runde = g.id % 2; g.altar = null; frei.neu(z, g); },
  handle(z, g, lage) {
    if (!g.altar) { frei.handle(z, g, lage); return; }
    const sieht = lage.weit < WEITE && aufBildschirm(z, g) && linieFrei(z, g, lage.ziel, 6);
    g.blick = richtung(g, g.zustand === 'zielen' ? lage.ziel : g.altar);
    if (z.schritt < g.bis) return;
    if (g.zustand === 'zielen') { zaubere(z, g, lage.spieler); wechsle(z, g, 'bewegen', PAUSE + 60 + (g.id % 5) * 14); } else if (sieht) wechsle(z, g, 'zielen', ZAUBERN);
  },
  malePixel(ctx, z, g, x, y) {
    const zielt = zieltGerade(g), wirkt = zielt || Boolean(g.altar && g.wach);
    maleGegner(ctx, g, x, y, wirkt, 70, () => teile(wirkt), { schein: g.wach ? 'violett' : null });
    if (zielt) maleSchein(ctx, x + g.blick.x * 48, y + g.blick.y * 48, 18, 'pink', 0.4 + 0.4 * (1 - (g.bis - z.schritt) / ZAUBERN));
  },
});
