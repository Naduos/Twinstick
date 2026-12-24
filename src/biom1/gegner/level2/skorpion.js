// Skorpion: verschwindet in einer Wolke, taucht hinter einem Spieler auf und sticht nach kurzer Zeit zu.
// Verfehlt er, steckt der Stachel eine Sekunde lang im Boden fest.
import { maleSchein } from '../../../kern/pixel/bilder.js';
import { imWeg } from '../../../kern/kollision.js';
import { jage, wechsle } from '../../../kern/gegner/verhalten.js';
import { linieFrei, richtung } from '../../../kern/gegner/wegsuche.js';
import { verletze } from '../../../kern/schaden.js';
import { melde } from '../../../kern/systeme.js';
import { FLACH, RUND, kasten, kreis, linie } from '../../bilder/teile.js';
import { maleGegner, punkt } from '../bild.js';
import { abstandZurStrecke, weiche } from '../hilfen.js';
import { eigenerGegner } from '../werte.js';

const WEITE = 520, WOLKE = 26, DAHINTER = [92, 74, 120], AUSHOLEN = 40, FEST = 12;
const STICH = 125, DICK = 10, SCHLAG = 10, STECKT = 60, PAUSE = 40, KUEHLEN = 150;
const ABSTAND = 260;                   // so weit bleibt er weg, bis er wieder verschwinden kann

const beide = (mache) => [-1, 1].flatMap(mache);
const OBEN = [[-11, 0], [-16, 1], [-20, 4], [-20, 9], [-16, 12], [-11, 11], [-7, 8]], VORN = [[-10, 0], [-7, -2], [-1, -2], [5, -1], [12, 0], [19, 0], [26, 0]];
// schlag 0 = Schwanz über dem Rücken, 1 = er sticht nach vorn
const teile = (schlag, lauf) => {
  const t = beide((s) => [
    ...[-7, -3, 1, 5].flatMap((x, i) => { const dx = (i - 1.5) * 2.6 + ((i % 2) * 2 - 1) * lauf * s * 1.6; return [linie(x, s * 4, x + dx, s * 11, 1.8, 'chitin', 5), linie(x + dx, s * 11, x + dx * 1.9, s * 15, 1.4, 'violett', 2)]; }),
    linie(7, s * 3, 12, s * 9, 3, 'chitin', 4), kreis(15, s * 10, 4, 'violett', 2, RUND), linie(17, s * 12, 23, s * 11, 2.6, 'violett', 3), linie(17, s * 8, 22, s * 8, 2, 'violett', 3),
  ]);
  t.push(kasten(0, 0, 21, 11, 'chitin', 4, { ecke: 5 }), ...[-7, -3, 1].map((x) => kasten(x, 0, 1.4, 10, 'violett', 2)), kasten(8, 0, 6, 9, 'violett', 2, { ecke: 2 }), kreis(9, -2, 1, 'tuerkis', 4, FLACH), kreis(9, 2, 1, 'tuerkis', 4, FLACH));
  const p = schlag ? VORN : OBEN, [x, y] = p[6];
  p.forEach(([a, b], i) => t.push(kreis(a, b, schlag ? 3.4 : 3.3 - i * 0.12, i % 2 ? 'violett' : 'chitin', i % 2 ? 2 : 4, RUND)));
  t.push(kreis(x, y, 3.6, 'violett', 3, RUND), ...(schlag ? [linie(x + 3, y, x + 13, y, 2, 'tuerkis', 4), kreis(x + 13, y, 0.8, 'tuerkis', 5, FLACH)] : [linie(x + 1, y - 2, x + 5, y - 5, 1.8, 'tuerkis', 4)]));
  return t;
};

// Ein freier Platz hinter dem Spieler, notfalls seitlich
function dahinter(z, g, s) {
  const v = s.ziel ?? { x: 0, y: -1 };
  for (const weit of DAHINTER) for (const [a, b] of [[-1, 0], [-0.7, 0.7], [-0.7, -0.7], [0, 1], [0, -1]]) {
    const p = { x: s.x + (v.x * a - v.y * b) * weit, y: s.y + (v.y * a + v.x * b) * weit };
    if (!imWeg(z, p.x, p.y, g.radius) && linieFrei(z, s, p, 10)) return p;
  }
  return null;
}

function stich(z, g, spieler) {
  const spitze = { x: g.x + g.blick.x * STICH, y: g.y + g.blick.y * STICH };
  let getroffen = false;
  for (const s of spieler) if (abstandZurStrecke(s, g, spitze) < s.radius + DICK) { verletze(z, s, g.schaden, g.id); getroffen = true; }
  melde(z, 'geraeusch', { name: 'biom1-stich', x: g.x, y: g.y });
  return getroffen;
}
const holeAus = (z, g) => wechsle(z, g, 'holtAus', AUSHOLEN);

eigenerGegner({
  name: 'biom1-skorpion', level: 2, leben: 200, schaden: 35, tempo: 220, radius: 26, zaehlt: 'mittel',
  neu(z, g) { g.wolkeAb = z.schritt + 20 + (g.id % 4) * 25; g.vorher = null; wechsle(z, g, 'jagen'); },
  handle(z, g, lage) {
    const sieht = linieFrei(z, g, lage.ziel, 10);
    if (g.zustand === 'jagen') {
      if (sieht && lage.weit < STICH - 15) { g.blick = richtung(g, lage.ziel); holeAus(z, g); } else if (lage.weit < WEITE && z.schritt >= g.wolkeAb) {
        melde(z, 'geraeusch', { name: 'biom1-wolke', x: g.x, y: g.y });
        g.opfer = lage.ziel.id;
        wechsle(z, g, 'wolke', WOLKE);
      } else if (sieht && lage.weit < ABSTAND) { g.blick = richtung(g, lage.ziel); weiche(z, g, lage.ziel); } else jage(z, g, lage);
      return;
    }
    if (g.zustand === 'holtAus' && z.schritt < g.bis - FEST) g.blick = richtung(g, lage.ziel);
    if (z.schritt < g.bis) return;
    if (g.zustand === 'wolke') {
      const s = lage.spieler.find((o) => o.id === g.opfer) ?? lage.ziel, p = dahinter(z, g, s);
      g.wolkeAb = z.schritt + KUEHLEN;
      if (!p) { wechsle(z, g, 'jagen'); return; }
      g.vorher = { x: g.x, y: g.y, ab: z.schritt };
      Object.assign(g, { x: p.x, y: p.y, altX: p.x, altY: p.y, blick: richtung(p, s) });
      holeAus(z, g);
    } else if (g.zustand === 'holtAus') {
      if (stich(z, g, lage.spieler)) wechsle(z, g, 'traf', SCHLAG); else wechsle(z, g, 'steckt', STECKT);
    } else if (g.zustand === 'traf') wechsle(z, g, 'ruht', PAUSE);
    else wechsle(z, g, 'jagen');
  },
  warne(ctx, z, g, x, y) {
    if (g.zustand !== 'holtAus') return;                           // hier sticht er hin
    for (let d = 40; d < STICH; d += 14) punkt(ctx, x + g.blick.x * d, y + g.blick.y * d, 'rot', (z.schritt >> 2) % 2 ? 4 : 3, 2, 2);
  },
  malePixel(ctx, z, g, x, y) {
    const sticht = g.zustand === 'traf' || g.zustand === 'steckt', lauf = g.zustand === 'jagen' ? (Math.floor(z.schritt / 5) % 2) * 2 - 1 : 0;
    const wackel = g.zustand === 'steckt' ? (z.schritt % 8 < 4 ? 1.5 : -1.5) : 0;
    if (g.zustand === 'wolke') ctx.globalAlpha = Math.max(0.1, (g.bis - z.schritt) / WOLKE);
    maleGegner(ctx, g, x + wackel, y, `${sticht}/${lauf}`, 84, () => teile(sticht, lauf), { hoehe: 4, schein: g.wach ? 'violett' : null });
    ctx.globalAlpha = 1;
    if (g.zustand === 'wolke') maleWolke(ctx, z, x, y, 1 - (g.bis - z.schritt) / WOLKE, 1);
    if (g.zustand === 'holtAus' && g.vorher && z.schritt - g.vorher.ab < 24) {
      const t = (z.schritt - g.vorher.ab) / 24;
      maleWolke(ctx, z, x, y, t, 1 - t);
      maleWolke(ctx, z, g.vorher.x, g.vorher.y, t, 1 - t);
    }
    if (g.zustand === 'holtAus') maleSchein(ctx, x - g.blick.x * 40, y - g.blick.y * 40, 9, 'blau', 0.7);
  },
});

function maleWolke(ctx, z, x, y, t, dicht) {
  maleSchein(ctx, x, y, 24, 'violett', 0.6 * dicht);
  for (let i = 0; i < 54 * dicht; i++) {
    const w = i * 2.4 + z.schritt / 7, r = Math.sqrt(i / 54) * (30 + 26 * t);
    punkt(ctx, x + Math.cos(w) * r, y + Math.sin(w) * r, 'violett', i % 4 === 0 ? 4 : i % 2 ? 2 : 1, 3, 3);
  }
}
