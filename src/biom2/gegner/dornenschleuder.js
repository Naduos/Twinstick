// Dornenschleuder: langsam. Sie bläht sich auf und verschießt Dornen rundherum, jedes Mal etwas versetzt.
import { schiesse } from '../../kern/geschosse.js';
import { geschossbild } from '../../kern/geschossbild.js';
import { aufBildschirm, jage, wechsle } from '../../kern/gegner/verhalten.js';
import { richtung } from '../../kern/gegner/wegsuche.js';
import { ellipse } from '../../kern/formen.js';
import { zufallGanz } from '../../kern/zufall.js';
import { FLACH, RUND, horn, imKreis, kreis, vieleck } from '../formteile.js';
import { art } from './art.js';
import { augen, maleKoerper, schrittbild, stufeVon, tonVon } from './bild.js';

const WEITE = 420, NAH = 170;
const BLAEHT = 46, PAUSE = 115;                      // Schritte
const PRO_VIERTEL = { schwach: 2, mittel: 3, zaeh: 4 };               // mal 4 Dornen
const TEMPO = 300, REICHT = 620;

geschossbild('dorn', { groesse: 18, teile: () => [vieleck([[-6, -2.2], [7, 0], [-6, 2.2]], 'gruen', 4), vieleck([[1, -1], [7, 0], [1, 1]], 'metall', 5, FLACH)] });

const teile = (g, r, lauf, voll) => {
  const ton = tonVon(g, 2), R = r * (voll ? 1.02 : 0.88), n = { schwach: 8, mittel: 11, zaeh: 14 }[stufeVon(g)];
  return [
    ...imKreis(5, (c, s, i, w) => horn(w, r * 0.6, r * 1.18, r * 0.24, (lauf === 1 ? 0.5 : lauf === 2 ? 0.1 : 0.3), 'kiste', 2, 5), 0.6),           // Wurzelfüße
    ...imKreis(n, (c, s, i, w) => { const L = r * (voll ? 1.5 : 1.12), q = r * 0.13; return vieleck([[c * R * 0.8 - s * q, s * R * 0.8 + c * q], [c * L, s * L], [c * R * 0.8 + s * q, s * R * 0.8 - c * q]], 'metall', 4); }, 0.2),
    kreis(0, 0, R, 'gruen', Math.max(0, ton - 1)), kreis(0, 0, R - 1, 'gruen', ton, RUND),
    ...imKreis(Math.ceil(n / 2), (c, s) => kreis(c * R * 0.6, s * R * 0.6, r * 0.09, 'gruen', 5, FLACH)),
    kreis(-r * 0.1, 0, r * 0.3, 'pink', 2), ...imKreis(5, (c, s) => kreis(-r * 0.1 + c * r * 0.22, s * r * 0.22, r * 0.15, 'pink', 4, FLACH)), ...augen(r * 0.62, r * 0.28, Math.max(0.9, r * 0.13)),
  ];
};

art({
  name: 'dornenschleuder', tarnung: 'alienknolle',
  neu(z, g) { g.versetzt = false; },
  handle(z, g, lage) {
    if (g.zustand === 'jagen') {
      if (!aufBildschirm(z, g, 40) || !lage.frei || lage.weit > NAH) jage(z, g, lage); else g.blick = richtung(g, lage.ziel);
      if (z.schritt >= g.bis && lage.weit < WEITE && aufBildschirm(z, g, 20)) wechsle(z, g, 'blaeht', BLAEHT);
    } else if (z.schritt >= g.bis) {
      const n = PRO_VIERTEL[g.staerke], rundum = ellipse(0, 0, 1, 1, n * 2);
      for (let i = g.versetzt ? 1 : 0; i < rundum.length; i += 2) {
        const r = rundum[i];
        schiesse(z, { x: g.x + r.x * g.radius * 0.8, y: g.y + r.y * g.radius * 0.8, richtung: r, team: 'gegner', schaden: g.schaden, tempo: TEMPO, radius: 6, reichweite: REICHT, farbe: '#ff4d5e', von: g.id, aussehen: 'dorn' });
      }
      g.versetzt = !g.versetzt;
      wechsle(z, g, 'jagen', PAUSE + zufallGanz(z.zufall, 0, 25));
    }
  },
  male(ctx, z, g, x, y) {
    const voll = g.zustand === 'blaeht', lauf = voll ? 0 : schrittbild(z, g, 11), rest = g.bis - z.schritt;
    maleKoerper(ctx, g, x + (voll && rest < 24 ? ((z.schritt >> 1) % 2) * 4 - 2 : 0), y, `${voll}/${lauf}`, (r) => teile(g, r, lauf, voll), { weit: 1.8, schein: voll ? 'rot' : 'gruen' });
  },
});
