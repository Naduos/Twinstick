// Pilzmutter: langsam und zäh. Alle 4 Sekunden lässt sie 2 bis 3 Pilzlinge auf einmal aus dem Boden sprießen.
// Höchstens 4 von ihr leben gleichzeitig. Sie wartet, bis wieder Platz für 2 ist.
// Pilzlinge sind klein, sehr schnell und schwach, rennen los und beißen. Sie lassen nichts fallen.
import { imWeg } from '../../kern/kollision.js';
import { verletze } from '../../kern/schaden.js';
import { aufBildschirm, jage, wechsle } from '../../kern/gegner/verhalten.js';
import { abstand, richtung } from '../../kern/gegner/wegsuche.js';
import { melde } from '../../kern/systeme.js';
import { ellipse } from '../../kern/formen.js';
import { zufallGanz } from '../../kern/zufall.js';
import { FLACH, RUND, imKreis, kreis } from '../formteile.js';
import { art, stelleKleinen } from './art.js';
import { augen, fuesse, hut, maleKoerper, schrittbild, stacheln, tonVon } from './bild.js';

export const HOECHSTENS = 4, ALLE = 240;             // Schritte von einem Mal zum nächsten
export const WURF = [2, 3];                          // so viele auf einmal
const NAH = 280, PRESST = 36, SPRIESST = 34;
const BEISST = 14, BISSPAUSE = 40;

const kinder = (z, g) => z.gegner.filter((o) => o.art === 'pilzling' && o.von === g.id && !o.tot).length;

// Setzt 2 oder 3 Pilzlinge rings um sie herum ab, nie mehr als noch Platz ist.
function gebaere(z, g) {
  const anzahl = Math.min(zufallGanz(z.zufall, ...WURF), HOECHSTENS - kinder(z, g));
  const orte = ellipse(g.x, g.y, g.radius + 34, g.radius + 34, 3), ab = zufallGanz(z.zufall, 0, orte.length - 1), belegt = [];
  for (let n = 0; n < anzahl; n++) {
    const start = ab + Math.floor((n * orte.length) / anzahl);
    for (let i = 0; i < orte.length; i++) {
      const p = orte[(start + i) % orte.length];
      if (imWeg(z, p.x, p.y, 18) || belegt.some((o) => abstand(o, p) < 30)) continue;
      const k = stelleKleinen(z, g, 'pilzling', p.x, p.y);
      if (k) wechsle(z, k, 'spriesst', SPRIESST);
      melde(z, 'geraeusch', { name: 'spriessen', x: p.x, y: p.y });
      belegt.push(p);
      break;
    }
  }
}

const mutter = (g, r, lauf, presst) => {
  const ton = tonVon(g, 2), R = r * (presst ? 1.08 : 1);
  return [
    ...[-0.7, 0, 0.7].flatMap((x, i) => [-1, 1].map((s) => kreis(x * r + (lauf ? ((i + lauf + (s > 0 ? 1 : 0)) % 2) * r * 0.24 : 0), s * r * 0.85, r * 0.26, 'metall', 2))),
    kreis(r * 0.45, 0, r * 0.68, 'metall', 4), ...augen(r * 0.98, r * 0.28, Math.max(1, r * 0.12)), ...stacheln(g, r, 9),
    ...imKreis(16, (c, s) => kreis(-r * 0.1 + c * R * 0.95, s * R * 0.95, r * 0.13, 'violett', Math.max(0, ton - 1))), ...hut(-r * 0.1, R * 0.98, 'violett', ton),
    // Brutblasen, in denen die Kleinen heranwachsen
    ...[[-0.45, -0.4], [0.2, -0.5], [0.3, 0.32], [-0.35, 0.45], [-0.12, -0.02]].flatMap(([x, y], i) => [kreis(x * r, y * r, r * 0.24, 'violett', 0, FLACH), kreis(x * r, y * r, r * (presst ? 0.21 : 0.17), 'pink', i % 2 ? 3 : 4, RUND)]),
  ];
};

art({
  name: 'pilzmutter', tarnung: 'riesenpilz',
  handle(z, g, lage) {
    if (g.zustand === 'jagen') {
      if (!lage.frei || lage.weit > NAH) jage(z, g, lage); else g.blick = richtung(g, lage.ziel);
      if (z.schritt >= g.bis && aufBildschirm(z, g) && kinder(z, g) + WURF[0] <= HOECHSTENS) wechsle(z, g, 'presst', PRESST);
    } else if (z.schritt >= g.bis) { gebaere(z, g); wechsle(z, g, 'jagen', ALLE - PRESST); }
  },
  male(ctx, z, g, x, y) {
    const presst = g.zustand === 'presst', lauf = presst ? 0 : schrittbild(z, g, 12);
    maleKoerper(ctx, g, x + (presst ? ((z.schritt >> 1) % 2) * 3 : 0), y, `${presst}/${lauf}`, (r) => mutter(g, r, lauf, presst), { weit: 1.6, hoehe: 4, schein: 'violett' });
  },
});

art({
  name: 'pilzling', klein: true,
  handle(z, g, lage) {
    if (g.zustand === 'jagen') {
      jage(z, g, lage);
      if (lage.weit < g.radius + lage.ziel.radius + 8) wechsle(z, g, 'beisst', BEISST);
    } else if (z.schritt >= g.bis) {
      if (g.zustand === 'beisst') { if (abstand(g, lage.ziel) < g.radius + lage.ziel.radius + 14) verletze(z, lage.ziel, g.schaden, g.id); wechsle(z, g, 'pause', BISSPAUSE); } else wechsle(z, g, 'jagen');
    }
  },
  male(ctx, z, g, x, y) {
    const t = g.zustand === 'spriesst' ? Math.ceil((1 - (g.bis - z.schritt) / SPRIESST) * 4) / 4 : 1, lauf = t < 1 ? 0 : schrittbild(z, g, 5), beisst = g.zustand === 'beisst';
    maleKoerper(ctx, g, x, y, `${t}/${lauf}/${beisst}`, (r) => [
      ...(t < 1 ? imKreis(7, (c, s) => kreis(c * r * 1.1, s * r * 1.1, r * 0.3, 'kiste', 1)) : [...fuesse(r, lauf, 'metall', 3), kreis(r * 0.45, 0, r * 0.6, 'metall', 4), ...augen(r * (beisst ? 1 : 0.85), r * 0.3, 0.9)]),
      ...hut(0, r * 0.9 * Math.max(0.35, t), 'violett', 3, [[-0.3, -0.3, 0.24], [0.25, 0.35, 0.2]]),
    ], { hoehe: 2 });
  },
});
