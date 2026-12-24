// Rankenpeitscher: zeigt eine rote Bahn, schlägt mit einer langen Ranke geradeaus und zieht den Getroffenen zu sich heran.
import { bewegeKreis } from '../../kern/kollision.js';
import { verletze } from '../../kern/schaden.js';
import { PIXEL, figur, gedreht, maleFigur } from '../../kern/pixel/bilder.js';
import { jage, wechsle } from '../../kern/gegner/verhalten.js';
import { abstand, richtung, schussHaelt } from '../../kern/gegner/wegsuche.js';
import { melde } from '../../kern/systeme.js';
import { FLACH, RUND, imKreis, kreis, vieleck } from '../formteile.js';
import { art } from './art.js';
import { augen, maleKoerper, schrittbild, stacheln, tonVon } from './bild.js';

const REICHT = 330, BREIT = 20;                      // Länge der Ranke und halbe Breite der Bahn
const ZIELT = 40, FEST = 16, SCHLAG = 9, ZIEHT = 24, PAUSE = 55;      // Schritte. FEST: so lange vorher dreht er sich nicht mehr mit
const ZUG = 9;                                       // Pixel pro Schritt

function freieLaenge(z, g) {
  for (let d = g.radius; d < REICHT; d += 12) if (schussHaelt(z, g.x + g.blick.x * d, g.y + g.blick.y * d, 4)) return d;
  return REICHT;
}

function peitsche(z, g, spieler) {
  let opfer = null, nah = Infinity;
  for (const s of spieler) {
    const dx = s.x - g.x, dy = s.y - g.y, vor = dx * g.blick.x + dy * g.blick.y, quer = Math.abs(dy * g.blick.x - dx * g.blick.y);
    if (vor > 0 && vor - s.radius < g.lang && quer < BREIT + s.radius * 0.7 && vor < nah) { opfer = s; nah = vor; }
  }
  if (!opfer) return;
  g.lang = Math.min(g.lang, nah);
  if (verletze(z, opfer, g.schaden, g.id)) g.opfer = opfer.id;
}

const teile = (g, r, lauf, holt) => {
  const ton = tonVon(g, 2);
  return [
    ...imKreis(6, (c, s, i, w) => { const a = w + (lauf ? ((i + lauf) % 2 ? 0.2 : -0.2) : 0), x = Math.cos(a), y = Math.sin(a), L = r * 1.3, b = r * 0.34; return [vieleck([[x * r * 0.3, y * r * 0.3], [x * L * 0.65 - y * b, y * L * 0.65 + x * b], [x * L, y * L], [x * L * 0.65 + y * b, y * L * 0.65 - x * b]], 'gruen', Math.max(0, ton - (i % 2)))]; }, 0.5),
    ...stacheln(g, r * 0.9), kreis(0, 0, r * 0.74, 'violett', 1), kreis(0, 0, r * 0.66, 'violett', ton, RUND),
    // Das Maul, in dem die Ranke aufgerollt liegt
    kreis(r * 0.34, 0, r * (holt ? 0.46 : 0.36), 'pink', 1), kreis(r * 0.38, 0, r * (holt ? 0.34 : 0.24), 'rauch', 0, FLACH), ...(holt ? [] : [kreis(r * 0.38, 0, r * 0.15, 'gruen', 3, RUND)]),
    ...augen(r * 0.02, r * 0.4, Math.max(0.9, r * 0.13)),
  ];
};

art({
  name: 'rankenpeitscher', tarnung: 'blattpflanze',
  neu(z, g) { g.lang = 0; g.opfer = null; },
  handle(z, g, lage) {
    if (g.zustand === 'jagen') {
      if (lage.frei && lage.weit < REICHT - 40) { g.blick = richtung(g, lage.ziel); wechsle(z, g, 'zielen', ZIELT); g.lang = freieLaenge(z, g); } else jage(z, g, lage);
    } else if (g.zustand === 'zielen') {
      if (z.schritt < g.bis - FEST && lage.weit > 1) g.blick = richtung(g, lage.ziel);
      g.lang = freieLaenge(z, g);
      if (z.schritt < g.bis) return;
      g.opfer = null;
      peitsche(z, g, lage.spieler);
      melde(z, 'geraeusch', { name: 'peitsche', x: g.x, y: g.y });
      wechsle(z, g, 'peitscht', SCHLAG);
    } else if (g.zustand === 'peitscht') {
      if (z.schritt >= g.bis) wechsle(z, g, 'zieht', ZIEHT);
    } else if (g.zustand === 'zieht') {
      const s = lage.spieler.find((o) => o.id === g.opfer);
      if (s) {
        const d = abstand(g, s), r = richtung(s, g), weg = Math.min(ZUG, d - g.radius - s.radius - 10);
        if (weg > 0) bewegeKreis(z, s, r.x * weg, r.y * weg);
        g.blick = richtung(g, s); g.lang = abstand(g, s);
      } else g.lang = Math.max(0, g.lang - 16);
      if (z.schritt >= g.bis) { g.opfer = null; g.lang = 0; wechsle(z, g, 'pause', PAUSE); }
    } else if (z.schritt >= g.bis) wechsle(z, g, 'jagen');
  },
  warne(ctx, z, g, x, y) {
    if (g.zustand !== 'zielen') return;
    const fest = z.schritt >= g.bis - FEST;
    ctx.globalAlpha = fest ? 0.6 : 0.35;
    const punkt = gedreht(`peitschbahn/${fest}`, 24, g.blick, () => [{ form: 'kasten', x: 0, y: 0, b: 7, h: (BREIT * 2) / PIXEL, farbe: 'rot', ton: fest ? 3 : 2, flach: true }], false);
    for (let d = g.radius + 10; d < g.lang; d += 24) maleFigur(ctx, punkt, x + g.blick.x * d, y + g.blick.y * d);
    ctx.globalAlpha = 1;
  },
  male(ctx, z, g, x, y) {
    const raus = g.zustand === 'peitscht' || g.zustand === 'zieht', holt = raus || g.zustand === 'zielen', lauf = holt ? 0 : schrittbild(z, g);
    if (raus) {
      const t = g.zustand === 'peitscht' ? Math.min(1, 1 - (g.bis - z.schritt - 5) / (SCHLAG - 5)) : 1, lang = g.lang * t;
      const glied = figur('peitschglied', 10, 10, () => [kreis(0, 0, 3.4, 'gruen', 2, RUND)]), dornglied = figur('peitschdorn', 12, 12, () => [vieleck([[-1.5, 0], [0, -5.4], [1.5, 0], [0, 5.4]], 'metall', 4), kreis(0, 0, 3.4, 'gruen', 3, RUND)]);
      for (let d = g.radius * 0.6, i = 0; d < lang; d += 9, i++) {
        const quer = Math.sin(d / 26 + z.schritt / 3) * 7 * (1 - d / (lang + 1));
        maleFigur(ctx, i % 3 === 1 ? dornglied : glied, x + g.blick.x * d - g.blick.y * quer, y + g.blick.y * d + g.blick.x * quer, 2);
      }
      maleFigur(ctx, gedreht('peitschspitze', 22, g.blick, () => [vieleck([[-6, -4], [8, 0], [-6, 4]], 'pink', 3), kreis(-4, 0, 3.6, 'gruen', 3, RUND)]), x + g.blick.x * lang, y + g.blick.y * lang, 2);
    }
    maleKoerper(ctx, g, x, y, `${holt}/${lauf}`, (r) => teile(g, r, lauf, holt), { weit: 1.7, schein: 'violett' });
  },
});
