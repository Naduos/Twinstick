// Blütenauge: bleibt stehen. Es öffnet sich, zeigt eine dünne Linie und schwenkt dann einen Lichtstrahl langsam über den Spieler hinweg.
import { verletze } from '../../kern/schaden.js';
import { PIXEL, maleSchein } from '../../kern/pixel/bilder.js';
import { REIHEN } from '../../kern/pixel/farben.js';
import { aufBildschirm, wechsle } from '../../kern/gegner/verhalten.js';
import { richtung, schussFrei, schussHaelt } from '../../kern/gegner/wegsuche.js';
import { melde } from '../../kern/systeme.js';
import { FLACH, RUND, imKreis, kasten, kreis, vieleck } from '../formteile.js';
import { art } from './art.js';
import { maleKoerper, stacheln, tonVon } from './bild.js';

export const REICHT = 1100;                          // fast der ganze Bildschirm (Wunsch von Nadu)
const OEFFNET = 54, STRAHLT = 150, PAUSE = 110;      // Schritte
const BREIT = 7;
// Fest ausgerechnete Drehungen, ohne sin und cos: Der Strahl beginnt 0,6 neben dem Spieler und wandert 0,008 pro Schritt.
// Ist der Spieler weiter weg als FERN, sind es 0,34 und 0,0045. Sonst käme der Strahl dort zu schnell an.
const FERN = 560;
const SEITE = [{ c: 0.8253356149, s: 0.5646424734 }, { c: 0.9427546655, s: 0.3334870921 }];
const WANDERT = [{ c: 0.9999680002, s: 0.0079999147 }, { c: 0.9999898750, s: 0.0044999848 }];

function dreheUm(v, { c, s }, seite) {
  const x = v.x * c - v.y * s * seite, y = v.y * c + v.x * s * seite, l = Math.sqrt(x * x + y * y);
  return { x: x / l, y: y / l };
}

function laenge(z, g) {
  for (let d = g.radius; d < REICHT; d += 10) if (schussHaelt(z, g.x + g.blick.x * d, g.y + g.blick.y * d, 3)) return d;
  return REICHT;
}

const teile = (g, r, auf) => {
  const ton = tonVon(g, 2), L = r * (auf ? 1.5 : 1.02);
  const blatt = (n, ab, lang, farbe, t) => imKreis(n, (c, s) => { const b = r * 0.36; return [vieleck([[c * r * 0.2, s * r * 0.2], [c * lang * 0.62 - s * b, s * lang * 0.62 + c * b], [c * lang, s * lang], [c * lang * 0.62 + s * b, s * lang * 0.62 - c * b]], farbe, t)]; }, ab);
  return [
    ...stacheln(g, r * 1.15, 9), ...blatt(6, 0.52, L * 1.02, 'gruen', 1), ...blatt(8, 0, L, 'blau', ton), ...blatt(8, 0.39, L * 0.76, 'blau', ton + 1),
    kreis(0, 0, r * 0.62, 'violett', 0), kreis(0, 0, r * 0.54, 'metall', 5, RUND),
    ...(auf ? [kreis(r * 0.14, 0, r * 0.34, 'rot', 2, FLACH), kreis(r * 0.16, 0, r * 0.26, 'rot', 4, FLACH), kasten(r * 0.18, 0, r * 0.12, r * 0.42, 'rauch', 0, FLACH), kreis(r * 0.04, -r * 0.14, r * 0.08, 'rot', 5, FLACH)]
      : [kreis(0, 0, r * 0.52, 'violett', 2, RUND), kasten(r * 0.12, 0, r * 0.13, r * 0.8, 'rot', 3, FLACH)]),
  ];
};

art({
  name: 'bluetenauge', tarnung: 'alienblume',
  neu(z, g) { g.seite = g.id % 2 ? 1 : -1; g.lang = 0; g.fern = 0; },
  handle(z, g, lage) {
    if (g.zustand === 'jagen') {
      if (z.schritt < g.bis || lage.weit > REICHT || !aufBildschirm(z, g) || !schussFrei(z, g, lage.ziel, 3)) return;
      g.seite = -g.seite;
      g.fern = lage.weit > FERN ? 1 : 0;
      g.blick = dreheUm(richtung(g, lage.ziel), SEITE[g.fern], -g.seite);
      g.lang = laenge(z, g);
      melde(z, 'geraeusch', { name: 'augeOeffnet', x: g.x, y: g.y });
      wechsle(z, g, 'oeffnet', OEFFNET);
    } else if (g.zustand === 'oeffnet') {
      if (z.schritt < g.bis) return;
      melde(z, 'geraeusch', { name: 'augenstrahl', x: g.x, y: g.y });
      wechsle(z, g, 'strahlt', STRAHLT);
    } else {
      g.blick = dreheUm(g.blick, WANDERT[g.fern], g.seite);
      g.lang = laenge(z, g);
      for (const s of lage.spieler) {
        const dx = s.x - g.x, dy = s.y - g.y, vor = dx * g.blick.x + dy * g.blick.y, quer = Math.abs(dy * g.blick.x - dx * g.blick.y);
        if (vor > 0 && vor < g.lang + s.radius && quer < BREIT + s.radius * 0.7) verletze(z, s, g.schaden, g.id);
      }
      if (z.schritt >= g.bis) wechsle(z, g, 'jagen', PAUSE);
    }
  },
  male(ctx, z, g, x, y) { maleKoerper(ctx, g, x, y, `${g.zustand !== 'jagen'}`, (r) => teile(g, r, g.zustand !== 'jagen'), { weit: 1.8, schein: g.zustand === 'strahlt' ? 'rot' : 'blau' }); },
});

// Der Strahl liegt über den Robotern. Vorher zeigt eine Linie, wo er beginnt, und Punkte, wohin er wandert.
// Kurz bevor er kommt, wird die Linie dick und blinkt.
export function maleStrahlen(ctx, z, bild) {
  for (const g of z.gegner) {
    if (g.art !== 'bluetenauge' || (g.zustand !== 'oeffnet' && g.zustand !== 'strahlt')) continue;
    const { x, y } = bild.pos(g), an = g.zustand === 'strahlt', gleich = !an && g.bis - z.schritt < 20, schmal = an && g.bis - z.schritt < 10;
    const lagen = an ? [[schmal ? 3 : 7, REIHEN.rot[3]], [schmal ? 1 : 5, REIHEN.rot[4]], [schmal ? 1 : 2, REIHEN.rot[5]]] : [[gleich ? 3 : 2, REIHEN.rot[gleich && z.schritt >> 2 & 1 ? 5 : 4]]];
    for (const [dick, farbe] of lagen) {
      ctx.fillStyle = farbe;
      const d0 = PIXEL * dick;
      for (let d = g.radius * 0.5; d < g.lang; d += PIXEL) {
        if (!an && !gleich && (Math.floor(d / 14) + (z.schritt >> 2)) % 3 === 0) continue;
        ctx.fillRect(Math.round((x + g.blick.x * d) / PIXEL) * PIXEL - d0 / 2, Math.round((y + g.blick.y * d) / PIXEL) * PIXEL - d0 / 2, d0, d0);
      }
    }
    if (an) { maleSchein(ctx, x + g.blick.x * g.lang, y + g.blick.y * g.lang, 16, 'rot', 0.7); continue; }
    ctx.fillStyle = REIHEN.rot[4];
    for (const weit of [150, 400, 650]) for (let i = 1; i < 7; i++) {
      const w = g.seite * (g.fern ? 0.11 : 0.2) * ((i + z.schritt / 14) % 6), c = Math.cos(w), s = Math.sin(w), d = Math.min(weit, g.lang);
      ctx.fillRect(Math.round((x + (g.blick.x * c - g.blick.y * s) * d) / PIXEL) * PIXEL, Math.round((y + (g.blick.y * c + g.blick.x * s) * d) / PIXEL) * PIXEL, PIXEL * 2, PIXEL * 2);
    }
  }
}
