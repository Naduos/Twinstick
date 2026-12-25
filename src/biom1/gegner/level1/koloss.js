// Koloss: riesig, langsam, hält sehr viel aus. Schlägt mit beiden Armen auf den Boden und springt die Spieler an.
import { PIXEL, maleSchein } from '../../../kern/pixel/bilder.js';
import { REIHEN } from '../../../kern/pixel/farben.js';
import { maleWarnkreis } from '../../../kern/pixel/explosion.js';
import { bebe } from '../../../kern/kamera.js';
import { imWeg } from '../../../kern/kollision.js';
import { jage, wechsle } from '../../../kern/gegner/verhalten.js';
import { linieFrei, richtung } from '../../../kern/gegner/wegsuche.js';
import { melde } from '../../../kern/systeme.js';
import { FLACH, RUND, kasten, kreis, linie, vieleck } from '../../bilder/teile.js';
import { auge, kabel, maleGegner, vieleckig } from '../bild.js';
import { wuchtschaden } from '../hilfen.js';
import { eigenerGegner } from '../werte.js';

const ANFANGEN = 135, AUSHOLEN = 44, SCHLAG = 14;
const VORN = 74, SCHLAGRADIUS = 105;   // so weit vor ihm schlägt es ein, und so weit reicht es
const DUCKEN = 34, FLUG = 48, LANDERADIUS = 125, HOCH = 130;
const SPRUNG_AB = 190, SPRUNG_BIS = 520;
const STECKT = 45;                     // so viele Schritte kommt er nicht voran, dann springt er
const NACHBEBEN = 22;                  // Schritte, die man die Risse im Boden sieht
const DANEBEN = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]];

// schlag: 0 = steht, 1 = Arme am Boden, -1 = holt aus
export const kolossteile = (schlag, { unten = [], oben = [] } = {}) => {
  const t = [
    ...unten, kasten(-5, -14, 22, 8, 'kette', 2, { ecke: 2 }), kasten(-5, 14, 22, 8, 'kette', 2, { ecke: 2 }), vieleck(vieleckig(16, -3), 'gegner', 2, { rost: 0.6 }),
    kasten(-10, 0, 9, 20, 'huelle', 2, { ecke: 2, rost: 0.6 }), ...[-5, 0, 5].map((y) => kasten(-10, y, 5, 1.4, 'kette', 0, FLACH)), vieleck(vieleckig(9, 1), 'gegner', 3, { rost: 0.5 }),
  ];
  for (const s of [-1, 1]) {
    const x = [4, 14, 25][schlag + 1], y = s * [22, 18, 8.5][schlag + 1];
    t.push(
      linie(-1, s * 14, x - 4, y + s * (schlag > 0 ? 3 : 2), 6, 'metall', 2), kreis(-1, s * 14, 6.5, s < 0 ? 'gegner' : 'gelb', s < 0 ? 3 : 2, { ...RUND, rost: 0.6 }),
      kasten(x, y, 13, 14, 'metall', schlag < 0 ? 4 : 3, { ecke: 2, rost: 0.6 }), kasten(x + 5, y, 3, 14, 'gelb', 3, FLACH), ...[-4, 0, 4].map((d) => kasten(x + 5, y + d, 3, 1.5, 'kette', 1, FLACH)),
      kasten(x - 3, y, 3, 9, 'gegner', 3),
    );
  }
  return [...t, kabel(-4, 10, 2, 16), ...oben, ...auge(4.5, 0, 2.6)];
};

const landeplatz = (z, g, ziel) => {
  for (const weit of [0, 40, 80]) {
    for (const [a, b] of DANEBEN) {
      const p = { x: ziel.x + a * weit, y: ziel.y + b * weit };
      if (!imWeg(z, p.x, p.y, g.radius + 2)) return p;
      if (!weit) break;
    }
  }
  return null;
};
const einschlag = (z, g, x, y, radius) => {
  g.risse = { x, y, radius, ab: z.schritt };
  bebe(z, 9, 24);
  melde(z, 'geraeusch', { name: 'biom1-stampfen', x, y });
  wuchtschaden(z, { x, y, radius, schaden: g.schaden, von: g.id });
};

export const vorKoloss = (g) => ({ x: g.x + g.blick.x * VORN, y: g.y + g.blick.y * VORN });

function maleRisse(ctx, z, { x, y, radius, ab }) {
  const t = (z.schritt - ab) / NACHBEBEN;
  if (t >= 1) return;
  ctx.globalAlpha = 1 - t;
  for (let i = 0; i < 90; i++) {
    const w = i * 0.0698, r = radius * (0.35 + 0.65 * Math.sqrt(t)) + Math.sin(i * 1.9) * 7;
    ctx.fillStyle = REIHEN['biom1-sand'][i % 3 ? 5 : 1];
    ctx.fillRect(Math.round((x + Math.cos(w) * r) / PIXEL) * PIXEL, Math.round((y + Math.sin(w) * r) / PIXEL) * PIXEL, 2 * PIXEL, 2 * PIXEL);
    if (i % 10) continue;
    for (let d = 12, u = w; d < radius * 0.8; d += PIXEL) {
      u += Math.sin(d * 0.7 + i) * 0.05;
      ctx.fillStyle = REIHEN['biom1-sand'][0];
      ctx.fillRect(Math.round((x + Math.cos(u) * d) / PIXEL) * PIXEL, Math.round((y + Math.sin(u) * d) / PIXEL) * PIXEL, PIXEL, PIXEL);
    }
  }
  ctx.globalAlpha = 1;
}

// sprungpause: Schritte zwischen zwei Sprüngen
export const koloss = ({ sprungpause, pause, dazu, ...werte }) => eigenerGegner({
  radius: 43, zaehlt: 'zaeh',
  neu(z, g) { g.sprungAb = z.schritt + 30; g.steckt = 0; g.risse = null; g.flug = null; wechsle(z, g, 'jagen'); },
  handle(z, g, lage) {
    if (g.zustand === 'jagen') {
      if (lage.weit < ANFANGEN && linieFrei(z, g, lage.ziel, 4)) { g.blick = richtung(g, lage.ziel); wechsle(z, g, 'ausholen', AUSHOLEN); return; }
      const darf = z.schritt >= g.sprungAb && lage.weit > SPRUNG_AB, muss = g.steckt > STECKT;
      if ((darf || muss) && lage.weit < SPRUNG_BIS && linieFrei(z, g, lage.ziel, 12)) { g.blick = richtung(g, lage.ziel); g.steckt = 0; wechsle(z, g, 'ducken', DUCKEN); return; }
      const { x, y } = g;
      jage(z, g, lage);
      g.steckt = (g.x - x) ** 2 + (g.y - y) ** 2 < 0.2 ? g.steckt + 1 : 0;
    } else if (g.zustand === 'flug') {
      const f = g.flug, t = Math.min(1, 1 - (g.bis - z.schritt) / FLUG);
      g.x = f.x + (f.nachX - f.x) * t; g.y = f.y + (f.nachY - f.y) * t;
      if (z.schritt < g.bis) return;
      g.flug = null; g.sprungAb = z.schritt + sprungpause;
      einschlag(z, g, g.x, g.y, LANDERADIUS);
      wechsle(z, g, 'pause', pause);
    } else if (z.schritt >= g.bis) {
      if (g.zustand === 'ausholen') { const { x, y } = vorKoloss(g); einschlag(z, g, x, y, SCHLAGRADIUS); wechsle(z, g, 'schlag', SCHLAG); } else if (g.zustand === 'schlag') wechsle(z, g, 'pause', pause); else if (g.zustand === 'ducken') {
        const p = linieFrei(z, g, lage.ziel, 12) && landeplatz(z, g, lage.ziel);
        if (!p) { g.sprungAb = z.schritt + 60; wechsle(z, g, 'jagen'); return; }
        g.blick = richtung(g, p); g.flug = { x: g.x, y: g.y, nachX: p.x, nachY: p.y };
        melde(z, 'geraeusch', { name: 'biom1-absprung', x: g.x, y: g.y });
        wechsle(z, g, 'flug', FLUG);
      } else wechsle(z, g, 'jagen');
    }
  },
  warne(ctx, z, g) {
    if (g.risse) maleRisse(ctx, z, g.risse);
    if (g.zustand === 'ausholen') { const p = vorKoloss(g); maleWarnkreis(ctx, p.x, p.y, SCHLAGRADIUS); }
    if (g.flug) maleWarnkreis(ctx, g.flug.nachX, g.flug.nachY, LANDERADIUS);
  },
  malePixel(ctx, z, g, x, y) {
    const t = g.flug ? 1 - (g.bis - z.schritt) / FLUG : 0, h = 4 * t * (1 - t) * HOCH, arme = g.zustand === 'schlag' ? 1 : ['ausholen', 'ducken', 'flug'].includes(g.zustand) ? -1 : 0;
    maleGegner(ctx, g, x, y - h, arme, 86, () => kolossteile(arme, dazu), { hoehe: 5 + Math.round(h / PIXEL / 2) });
    if (g.zustand === 'ausholen') maleSchein(ctx, x, y, 34, 'rot', 0.3);
  },
  ...werte,
});

koloss({ name: 'biom1-koloss', level: 1, leben: 1200, schaden: 35, tempo: 125, sprungpause: 300, pause: 55 });
