// Leuchtmotte: fliegt über Hindernisse und Wasser, nur Dickicht hält sie auf. Sie umkreist den Spieler und schießt Leuchtkugeln.
import { bewegeKreis } from '../../kern/kollision.js';
import { schiesse } from '../../kern/geschosse.js';
import { geschossbild } from '../../kern/geschossbild.js';
import { TAKT } from '../../kern/werte.js';
import { tempofaktor } from '../../kern/wirkungen.js';
import { maleSchein } from '../../kern/pixel/bilder.js';
import { aufBildschirm, wechsle } from '../../kern/gegner/verhalten.js';
import { linieFrei, richtung, wegZumSpieler } from '../../kern/gegner/wegsuche.js';
import { zufallGanz } from '../../kern/zufall.js';
import { FLACH, RUND, imKreis, kreis, linie, vieleck } from '../formteile.js';
import { art } from './art.js';
import { augen, maleKoerper, stufeVon, tonVon } from './bild.js';

const KREIST = 260;                                  // so weit weg umkreist sie den Spieler
const GLUEHT = 26, PAUSE = 95;                       // Schritte
const TEMPO = 270;

geschossbild('leuchtkugel', { groesse: 16, teile: () => [kreis(0, 0, 4.6, 'blau', 3), kreis(0, 0, 3.4, 'blau', 5, FLACH), kreis(-5.5, 0, 1.6, 'blau', 4, FLACH)] });

// Beim Fliegen zählen nur Wände.
function fliege(z, g, r, tempo) {
  const weg = tempo * tempofaktor(z, g) * TAKT;
  return bewegeKreis({ welt: z.welt, einrichtung: [] }, g, r.x * weg, r.y * weg);
}

const teile = (g, r, schlag, glueht) => {
  const ton = tonVon(g, 3), b = [1, 0.72, 0.4][schlag], fluegel = (s) => [
    vieleck([[r * 0.35, s * r * 0.15], [r * 0.75, s * r * 1.5 * b], [r * 0.1, s * r * 1.85 * b], [-r * 0.45, s * r * 1.15 * b], [-r * 0.2, s * r * 0.15]], 'blau', ton),
    vieleck([[-r * 0.1, s * r * 0.15], [-r * 0.4, s * r * 1.2 * b], [-r * 1.05, s * r * 1.15 * b], [-r * 0.95, s * r * 0.4 * b]], 'violett', ton),
    kreis(r * 0.22, s * r * 1.15 * b, r * 0.24 * Math.max(0.5, b), 'blau', 1), kreis(r * 0.22, s * r * 1.15 * b, r * 0.14 * Math.max(0.5, b), 'pink', 5, FLACH), kreis(-r * 0.62, s * r * 0.85 * b, r * 0.13, 'mint', 5, FLACH),
  ];
  return [
    ...fluegel(-1), ...fluegel(1), ...[-1, 1].map((s) => linie(r * 0.6, s * r * 0.12, r * 1.15, s * r * 0.5, 1.2, 'metall', 4, FLACH)),
    linie(-r * 0.85, 0, r * 0.4, 0, r * 0.42, 'metall', 3), ...[-0.65, -0.35, -0.05].map((x) => linie(x * r, -r * 0.17, x * r + 0.01, r * 0.17, 1, 'metall', 1, FLACH)),
    kreis(-r * 0.85, 0, r * (glueht ? 0.36 : 0.24), glueht ? 'rot' : 'mint', glueht ? 4 : 5, FLACH), kreis(r * 0.5, 0, r * 0.3, 'metall', 4, RUND), ...augen(r * 0.62, r * 0.22, Math.max(0.8, r * 0.13)),
    ...(stufeVon(g) === 'zaeh' ? imKreis(4, (c, s) => kreis(r * 0.1 + c * r * 0.2, s * r * 0.2, r * 0.1, 'metall', 5, FLACH)) : []),
  ];
};

art({
  name: 'leuchtmotte', auftritt: 'dickicht',
  neu(z, g) { g.seite = g.id % 2 ? 1 : -1; },
  handle(z, g, lage) {
    const r = richtung(g, lage.ziel);
    if (!linieFrei(z, g, lage.ziel, g.radius)) { g.blick = wegZumSpieler(z, g) ?? r; fliege(z, g, g.blick, g.tempo); return; }
    g.blick = r;
    const rein = Math.max(-1, Math.min(1, (lage.weit - KREIST) / 90)), quer = (1 - Math.abs(rein) * 0.7) * g.seite;
    const x = r.x * rein - r.y * quer, y = r.y * rein + r.x * quer, l = Math.sqrt(x * x + y * y) || 1;
    if (fliege(z, g, { x: x / l, y: y / l }, g.zustand === 'glueht' ? g.tempo * 0.35 : g.tempo * 0.8)) g.seite = -g.seite;
    if (z.schritt < g.bis) return;
    if (g.zustand === 'jagen') { if (aufBildschirm(z, g, 40)) wechsle(z, g, 'glueht', GLUEHT); return; }
    for (const ab of g.staerke === 'zaeh' ? [-0.22, 0, 0.22] : [0]) {
      const u = r.x - r.y * ab, v = r.y + r.x * ab, w = Math.sqrt(u * u + v * v);
      schiesse(z, { x: g.x + r.x * g.radius, y: g.y + r.y * g.radius, richtung: { x: u / w, y: v / w }, team: 'gegner', schaden: g.schaden, tempo: TEMPO, radius: 7, farbe: '#ff4d5e', von: g.id, aussehen: 'leuchtkugel' });
    }
    wechsle(z, g, 'jagen', PAUSE + zufallGanz(z.zufall, 0, 30));
  },
  male(ctx, z, g, x, y) {
    const glueht = g.zustand === 'glueht', schlag = [0, 1, 2, 1][Math.floor((z.schritt + g.id * 3) / 4) % 4], auf = Math.sin((z.schritt + g.id * 9) / 14) * 4;
    maleSchein(ctx, x, y - 10 + auf, 30, glueht ? 'rot' : 'blau', 0.35);
    maleKoerper(ctx, g, x, y - 10 + auf, `${schlag}/${glueht}`, (r) => teile(g, r, schlag, glueht), { weit: 2.1, hoehe: 10 });
  },
});
