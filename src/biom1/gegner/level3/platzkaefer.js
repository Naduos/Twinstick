// Platzkäfer: Der Käferwerfer wirft ihn im hohen Bogen, beim Aufprall platzt er. In der Luft kann man ihn abschießen.
// g.flug: { x, y, nachX, nachY, ab }. Ohne Flug krabbelt er heran und platzt bei Berührung.
import { bebe } from '../../../kern/kamera.js';
import { kreiseTreffen } from '../../../kern/kollision.js';
import { jage } from '../../../kern/gegner/verhalten.js';
import { richtung } from '../../../kern/gegner/wegsuche.js';
import { verletze } from '../../../kern/schaden.js';
import { melde } from '../../../kern/systeme.js';
import { FLACH, RUND, kreis, linie } from '../../bilder/teile.js';
import { maleGegner } from '../bild.js';
import { wuchtschaden } from '../hilfen.js';
import { beide, kaeferbeine } from '../rasse.js';
import { maleSaeurekreis } from '../saeure.js';
import { eigenerGegner } from '../werte.js';

const NAME = 'biom1-platzkaefer', DAUER = 56, HOCH = 150, RADIUS = 92;

const teile = (prall) => [
  ...kaeferbeine(7), kreis(-1, 0, 6 + prall, 'gruen', 2, RUND), kreis(-3, -2, 1.7 + prall * 0.4, 'gruen', 5, FLACH), kreis(1, 2.4, 1.1, 'gruen', 4, FLACH), linie(-6, 0, 4, 0, 0.9, 'gruen', 1, FLACH),
  kreis(5.6 + prall * 0.6, 0, 2.3, 'chitin', 5), ...beide((s) => [kreis(6.8 + prall * 0.6, s * 1.2, 0.7, 'pink', 4, FLACH)]),
];

function platze(z, g) {
  z.biom1.geplatzt.push({ x: g.x, y: g.y, ab: z.schritt });
  melde(z, 'geraeusch', { name: 'biom1-ei', x: g.x, y: g.y });
  bebe(z, 2, 8);
  wuchtschaden(z, { x: g.x, y: g.y, radius: RADIUS, schaden: g.schaden, von: g.id });
  verletze(z, g, g.leben, g.id);
}

export function wirfKaefer(z, g, ziel) {
  const x = g.x + g.blick.x * 50, y = g.y + g.blick.y * 50;
  melde(z, 'stelleGegnerAuf', { x, y, art: NAME, staerke: 'schwach' });
  Object.assign(z.gegner.at(-1), { wach: true, blick: richtung({ x, y }, ziel), flug: { x, y, nachX: ziel.x, nachY: ziel.y, ab: z.schritt } });
  melde(z, 'geraeusch', { name: 'biom1-wurf', x: g.x, y: g.y });
}

eigenerGegner({
  name: NAME, level: 3, leben: 20, schaden: 20, tempo: 230, radius: 18, zaehlt: 'schwach',
  // Er ist nur ein Geschoss: Er lässt nichts fallen und zählt nicht für die Reparatur
  neu(z, g) { g.flug = null; g.anteil = 0; g.heilungschance = 0; g.staerke = 'klein'; },
  handle(z, g, lage) {
    if (!g.flug) { if (lage.spieler.some((s) => kreiseTreffen(g, s))) platze(z, g); else jage(z, g, lage); return; }
    const f = g.flug, t = Math.min(1, (z.schritt - f.ab) / DAUER);
    g.x = f.x + (f.nachX - f.x) * t; g.y = f.y + (f.nachY - f.y) * t;
    if (t === 1) platze(z, g);
  },
  warne(ctx, z, g) { if (g.flug) maleSaeurekreis(ctx, g.flug.nachX, g.flug.nachY, RADIUS); },
  malePixel(ctx, z, g, x, y) {
    const t = g.flug ? (z.schritt - g.flug.ab) / DAUER : 0, h = 4 * t * (1 - t) * HOCH, prall = g.flug ? Math.round(t * 3) / 2 : 0;
    maleGegner(ctx, g, x, y - h, prall, 30, () => teile(prall), { hoehe: g.flug ? 4 + Math.round(h / 8) : 2, schein: 'gruen' });
  },
});
