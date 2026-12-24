// Sporenwerfer: hält Abstand und wirft Sporenkugeln im Bogen über Hindernisse. Wo sie landen, liegt kurz eine Giftwolke.
import { aufBildschirm, jage, wechsle } from '../../kern/gegner/verhalten.js';
import { richtung } from '../../kern/gegner/wegsuche.js';
import { melde } from '../../kern/systeme.js';
import { zufallGanz } from '../../kern/zufall.js';
import { FLACH, RUND, imKreis, kreis, linie } from '../formteile.js';
import { art, weiche } from './art.js';
import { augen, fuesse, maleKoerper, schrittbild, stacheln, tonVon } from './bild.js';
import { wirfSporen } from './gift.js';

const WEITE = 430, ZU_NAH = 230;
const HOLT_AUS = 40, PAUSE = 130;                    // Schritte

const teile = (g, r, lauf, voll) => {
  const ton = tonVon(g, 2);
  return [
    ...fuesse(r, lauf, 'metall', 3), ...[-1, 1].map((s) => linie(0, s * r * 0.7, r * (voll ? 0.2 : 0.75), s * r * (voll ? 1.15 : 0.85), r * 0.26, 'metall', 3)),
    kreis(r * 0.5, 0, r * 0.6, 'metall', 4), ...augen(r * 0.88, r * 0.26, Math.max(0.9, r * 0.13)), ...stacheln(g, r * 0.9),
    // offener Trichter, darin reift die nächste Kugel
    ...imKreis(10, (c, s) => kreis(-r * 0.15 + c * r * 0.82, s * r * 0.82, r * 0.2, 'mint', ton)), kreis(-r * 0.15, 0, r * 0.86, 'mint', ton), kreis(-r * 0.15, 0, r * 0.62, 'mint', 0, FLACH),
    ...(voll ? [kreis(-r * 0.15, 0, r * 0.52, 'violett', 1), kreis(-r * 0.15, 0, r * 0.45, 'pink', 3, RUND)] : [kreis(-r * 0.15, 0, r * 0.28, 'pink', 2, RUND)]),
  ];
};

art({
  name: 'sporenwerfer', tarnung: 'trichter',
  handle(z, g, lage) {
    if (g.zustand === 'jagen') {
      if (!aufBildschirm(z, g, 40) || lage.weit > WEITE) { jage(z, g, lage); return; }     // er braucht keine freie Bahn
      g.blick = richtung(g, lage.ziel);
      if (lage.weit < ZU_NAH) weiche(z, g, lage.ziel);
      if (z.schritt >= g.bis) wechsle(z, g, 'zielen', HOLT_AUS);
      return;
    }
    g.blick = richtung(g, lage.ziel);
    if (z.schritt < g.bis) return;
    wirfSporen(z, g, lage.ziel);
    melde(z, 'geraeusch', { name: 'sporenwurf', x: g.x, y: g.y });
    wechsle(z, g, 'jagen', PAUSE + zufallGanz(z.zufall, 0, 30));
  },
  male(ctx, z, g, x, y) {
    const voll = g.zustand === 'zielen', lauf = voll ? 0 : schrittbild(z, g);
    maleKoerper(ctx, g, x, y, `${voll}/${lauf}`, (r) => teile(g, r, lauf, voll), { schein: voll ? 'pink' : 'mint' });
  },
});
