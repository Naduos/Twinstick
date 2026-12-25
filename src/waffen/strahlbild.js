// Malt die Strahlen aus z.strahlen in der Farbe des Spielers. Jede Waffe hat ihren eigenen, je nach aussehen ihres Geschosses:
//   sonst     schmal und glatt mit hellem Kern, für die Standardwaffe und alle neuen Waffen ohne eigenen
//   rakete    dicker, zwei Bänder winden sich darum
//   granate   sehr dick, aus lauter Kugeln mit hellen Ringen dazwischen
// Brennen, Frost, Kettenblitz und Splitter sieht man an Flammen, Eis, Funken und Metall am Rand.
import { FARBEN } from '../kern/werte.js';
import { STRAHLDAUER } from '../kern/strahl.js';
import { PIXEL, maleSchein } from '../kern/pixel/bilder.js';
import { REIHEN, SPIELERREIHE, streu } from '../kern/pixel/farben.js';

const HELL = 2;                       // Schritte in voller Breite, danach wird er schnell dünn: So sieht man beim Doppelschuss zwei
const LICHTABSTAND = 36;              // Pixel zwischen zwei Lichtscheinen, bei vielen Strahlen mehr

// Ein Band entlang des Wegs. breite(l) und versatz(l): halbe Breite und Abstand zur Mitte in Bildpunkten, l = Weg bis dorthin
function band(ctx, punkte, farbe, breite, versatz = () => 0) {
  let weg = 0, offen = null;           // offen: [x, y, b, h] in Bildpunkten, wächst, solange es gleich weitergeht
  const male = () => { if (offen) ctx.rect(offen[0] * PIXEL, offen[1] * PIXEL, offen[2] * PIXEL, offen[3] * PIXEL); offen = null; };
  ctx.fillStyle = farbe;
  ctx.beginPath();
  for (let i = 1; i < punkte.length; i++) {
    const ax = punkte[i - 1].x / PIXEL, ay = punkte[i - 1].y / PIXEL, dx = punkte[i].x / PIXEL - ax, dy = punkte[i].y / PIXEL - ay;
    const flach = Math.abs(dx) >= Math.abs(dy), lang = flach ? Math.abs(dx) : Math.abs(dy), l = Math.hypot(dx, dy);
    if (!lang) continue;
    const n = Math.ceil(lang), schraeg = l / lang, seite = flach ? Math.sign(dx) : -Math.sign(dy);
    for (let k = 0; k < n; k++) {
      const hier = weg + (l * k) / n, b = breite(hier) * schraeg;
      if (b <= 0) continue;
      const x = Math.round(ax + (dx * k) / n), y = Math.round(ay + (dy * k) / n), v = versatz(hier) * schraeg * seite, dick = Math.max(1, Math.round(2 * b));
      const quer = Math.round((flach ? y : x) + v - dick / 2), laengs = flach ? x : y;
      const [l0, q0, ln, qn] = flach ? [0, 1, 2, 3] : [1, 0, 3, 2];
      if (offen && offen[q0] === quer && offen[qn] === dick && (laengs === offen[l0] + offen[ln] || laengs === offen[l0] - 1)) {
        offen[l0] = Math.min(offen[l0], laengs);
        offen[ln]++;
      } else {
        male();
        offen = flach ? [x, quer, 1, dick] : [quer, y, dick, 1];
      }
    }
    male();
    weg += l;
  }
  ctx.fill();
}

const WAFFEN = {
  sonst(male, reihe, b, alter, id) {
    const flackern = (l) => b + streu(l >> 2, id, alter >> 1) * 0.9;
    male(reihe[2], flackern);
    male(reihe[4], () => b * 0.72);
    male(reihe[5], () => b * 0.36);
  },
  rakete(male, reihe, b, alter, id) {
    const welle = (l) => l / 6 - alter * 0.7, um = (l) => Math.sin(welle(l)) * b, vorn = (l) => Math.cos(welle(l)) > 0;
    male(reihe[3], (l) => (vorn(l) ? 0 : 0.9), um);
    male(reihe[3], (l) => (vorn(l) ? 0.9 : 0), (l) => -um(l));
    male(reihe[2], (l) => b * 0.72 + streu(l >> 2, id, alter >> 1));
    male(reihe[4], () => b * 0.5);
    male(reihe[5], () => b * 0.24);
    male(reihe[5], (l) => (vorn(l) ? 0.9 : 0), um);
    male(reihe[5], (l) => (vorn(l) ? 0 : 0.9), (l) => -um(l));
  },
  granate(male, reihe, b, alter) {
    const kugel = (l) => { const t = ((l + alter * 2) % 20) / 10 - 1; return Math.sqrt(Math.max(0, 1 - t * t)); };
    male(reihe[2], (l) => b * (0.25 + 0.85 * kugel(l)));
    male(reihe[3], (l) => b * (0.15 + 0.7 * kugel(l)));
    male(reihe[4], (l) => b * (0.12 + 0.5 * kugel(l)));
    male(reihe[5], (l) => b * (0.08 + 0.3 * kugel(l)));
    male(reihe[5], (l) => ((l + alter * 2) % 20 < 1.5 ? b * 0.75 : 0));
  },
};

// Kleine Stücke am Rand, die jeden zweiten Schritt springen
function maleRand(male, g, b, alter) {
  const stuecke = (reihe, ton, nr) => {
    const da = (l) => streu(l >> 1, g.id + nr, alter >> 1), seite = (l) => (streu(l >> 1, g.id + nr, 77) < 0.5 ? -1 : 1);
    male(REIHEN[reihe][ton], (l) => (da(l) < 0.16 ? 1 : 0), (l) => seite(l) * (b + 1 + da(l) * 12));
  };
  if (g.brennen) { stuecke('feuer', 2, 1); stuecke('feuer', 4, 2); }
  if (g.frost) { stuecke('blau', 5, 3); stuecke('blau', 4, 4); }
  if (g.splitter) { stuecke('metall', 5, 5); stuecke('metall', 3, 6); }
  if (g.blitz) {
    const zacke = (l) => { const i = Math.floor(l / 7), t = l / 7 - i, h = (n) => (streu(n, g.id, alter >> 1) * 2 - 1) * (b + 3); return h(i) * (1 - t) + h(i + 1) * t; };
    male(REIHEN.violett[4], () => 0.6, zacke);
  }
}

// Funken, die vom Treffer wegspringen
function maleFunken(ctx, reihe, { x, y }, gross, alter, nr) {
  const farbe = REIHEN[reihe];
  maleSchein(ctx, x, y, Math.round(gross) + 8, reihe, 0.6 * (1 - alter / STRAHLDAUER));
  for (let i = 0; i < 7; i++) {
    const w = (i + streu(i, nr)) * 0.9, weit = (gross * 0.4 + alter * (0.6 + streu(i, nr, 1))) * PIXEL, dick = alter < 5 ? 2 : 1;
    ctx.fillStyle = farbe[alter < 6 ? 5 : 4];
    ctx.fillRect(Math.round((x + Math.cos(w) * weit) / PIXEL) * PIXEL, Math.round((y + Math.sin(w) * weit) / PIXEL) * PIXEL, dick * PIXEL, dick * PIXEL);
  }
}

function maleLicht(ctx, punkte, reihe, radius, staerke, abstand) {
  let rest = 0;
  for (let i = 1; i < punkte.length; i++) {
    const a = punkte[i - 1], dx = punkte[i].x - a.x, dy = punkte[i].y - a.y, l = Math.hypot(dx, dy);
    for (; rest < l; rest += abstand) maleSchein(ctx, a.x + (dx * rest) / l, a.y + (dy * rest) / l, radius, reihe, staerke);
    rest -= l;
  }
}

export function maleStrahlen(ctx, z) {
  const abstand = LICHTABSTAND * Math.max(1, z.strahlen.length / 3);
  for (const g of z.strahlen) {
    const alter = z.schritt - g.ab, reihe = SPIELERREIHE[FARBEN.indexOf(g.farbe)] ?? 'rot';
    const rest = alter < HELL ? 1 : (1 - (alter - HELL) / (STRAHLDAUER - HELL)) ** 3, b = Math.max(0.5, (g.breite / PIXEL) * rest);
    const male = (farbe, breite, quer) => band(ctx, g.punkte, farbe, breite, quer);
    maleLicht(ctx, g.punkte, reihe, Math.round(g.breite / PIXEL) + 12, 0.3 * rest, abstand);
    (WAFFEN[g.aussehen] ?? WAFFEN.sonst)(male, REIHEN[reihe], b, alter, g.id);
    maleRand(male, g, b, alter);
    [...g.treffer, ...(g.ende ? [g.ende] : [])].forEach((p, i) => maleFunken(ctx, reihe, p, g.breite / PIXEL + 2, alter, g.id + i));
  }
}
