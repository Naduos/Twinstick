// Pilzschamane: greift nicht an. Er bleibt hinten und heilt verletzte Gegner in seiner Nähe.
import { PIXEL, maleSchein } from '../../kern/pixel/bilder.js';
import { REIHEN } from '../../kern/pixel/farben.js';
import { wechsle } from '../../kern/gegner/verhalten.js';
import { abstand } from '../../kern/gegner/wegsuche.js';
import { melde } from '../../kern/systeme.js';
import { FLACH, RUND, horn, imKreis, kreis, linie } from '../formteile.js';
import { art, halteWeite } from './art.js';
import { augen, fuesse, hut, maleKoerper, schrittbild, stacheln, tonVon } from './bild.js';

export const HEILWEITE = 270, HEILT = 0.2;           // Anteil der vollen Leben
const WEITE = 480, ZU_NAH = 340;
const BESCHWOERT = 50, PAUSE = 130;                  // Schritte

const verletzte = (z, g) => z.gegner.filter((o) => o !== g && !o.tot && o.leben < o.maxLeben && o.maxLeben < 1000 && abstand(o, g) < HEILWEITE);

const teile = (g, r, lauf, hoch) => {
  const sx = r * (hoch ? 1.25 : 0.95), sy = r * (hoch ? 0.35 : 0.95);
  return [
    ...fuesse(r, lauf, 'metall', 3), linie(0, r * 0.6, sx, sy, r * 0.26, 'metall', 3), linie(0, -r * 0.6, r * (hoch ? 1 : 0.6), -r * 0.9, r * 0.26, 'metall', 3),
    linie(sx - r * 0.9, sy + r * 0.35, sx + r * 0.3, sy - r * 0.1, r * 0.17, 'kiste', 3), kreis(sx + r * 0.4, sy - r * 0.14, r * 0.36, 'gruen', 1), kreis(sx + r * 0.4, sy - r * 0.14, r * 0.26, 'gruen', hoch ? 5 : 3, FLACH),
    kreis(r * 0.5, 0, r * 0.58, 'metall', 4), ...augen(r * 0.86, r * 0.25, Math.max(0.9, r * 0.13)), ...stacheln(g, r * 0.9),
    ...imKreis(6, (c, s, i, w) => horn(w, r * 0.7, r * 1.08, r * 0.17, 0.35, 'metall', 4, 4), 0.5),            // Kranz aus Knochen
    ...hut(-r * 0.12, r * 0.78, 'blau', tonVon(g, 3)), ...imKreis(9, (c, s) => kreis(-r * 0.12 + c * r * 0.48, s * r * 0.48, r * 0.08, 'gruen', 4, FLACH)), kreis(-r * 0.12, 0, r * 0.22, 'gruen', 4, RUND),
  ];
};

art({
  name: 'pilzschamane', tarnung: 'pilzBlau',
  neu(z, g) { g.heiltAm = null; },
  handle(z, g, lage) {
    if (g.zustand === 'jagen') {
      halteWeite(z, g, lage, WEITE, ZU_NAH);
      if (z.schritt >= g.bis && z.schritt % 10 === 0 && verletzte(z, g).length) { wechsle(z, g, 'beschwoert', BESCHWOERT); melde(z, 'geraeusch', { name: 'heilgesang', x: g.x, y: g.y }); }
    } else if (z.schritt >= g.bis) {
      for (const o of verletzte(z, g)) { o.leben = Math.min(o.maxLeben, o.leben + o.maxLeben * HEILT); o.geheiltAm = z.schritt; }
      wechsle(z, g, 'jagen', PAUSE);
    }
  },
  warne(ctx, z, g, x, y) {                           // grüner Kreis aus Punkten: So weit reicht die Heilung
    if (g.zustand !== 'beschwoert') return;
    const t = 1 - (g.bis - z.schritt) / BESCHWOERT;
    ctx.fillStyle = REIHEN.gruen[4]; ctx.globalAlpha = 0.35 + 0.4 * t;
    for (let i = 0; i < 48; i++) { const w = (i / 48) * 2 * Math.PI + z.schritt / 60, d = HEILWEITE * t; ctx.fillRect(Math.round((x + Math.cos(w) * d) / PIXEL) * PIXEL, Math.round((y + Math.sin(w) * d) / PIXEL) * PIXEL, PIXEL * 2, PIXEL * 2); }
    ctx.globalAlpha = 1;
    maleSchein(ctx, x, y, 40, 'gruen', 0.5 * t);
  },
  male(ctx, z, g, x, y) {
    const hoch = g.zustand === 'beschwoert', lauf = hoch ? 0 : schrittbild(z, g);
    maleKoerper(ctx, g, x, y, `${hoch}/${lauf}`, (r) => teile(g, r, lauf, hoch), { weit: 2.2, schein: 'gruen' });
  },
});

// Kleine grüne Kreuze steigen auf, wo gerade jemand geheilt wurde.
export function maleHeilung(ctx, z, bild) {
  for (const g of z.gegner) {
    const alter = z.schritt - (g.geheiltAm ?? -99);
    if (alter > 40) continue;
    const { x, y } = bild.pos(g);
    ctx.fillStyle = REIHEN.gruen[4]; ctx.globalAlpha = 1 - alter / 40;
    for (const [a, b] of [[-14, 0], [4, -14], [16, 4]]) {
      const px = Math.round((x + a) / PIXEL) * PIXEL, py = Math.round((y + b - alter) / PIXEL) * PIXEL;
      ctx.fillRect(px - PIXEL, py, PIXEL * 3, PIXEL); ctx.fillRect(px, py - PIXEL, PIXEL, PIXEL * 3);
    }
    ctx.globalAlpha = 1;
  }
}
