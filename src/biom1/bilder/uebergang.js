// Ankunft und Ausgang jedes Levels:
//   Level 1: kommt aus dem Loch in der Stationswand oder einem Tor, geht in einen Felsspalt, der hinter den Spielern verschüttet wird
//   Level 2: kommt aus dem verschütteten Spalt, geht in den Eingang des Insektenbaus
//   Level 3: kommt durch den Tunnel, geht durch die Haut zum Boss
// Lichter am Ausgang zeigen pro Spieler: rot = hier leben noch Gegner, gelb = noch nicht drin, grün = drin.
import { PIXEL, figur, figurAus, maleFigur, maleSchein } from '../../kern/pixel/bilder.js';
import { REIHEN, streu, stufe } from '../../kern/pixel/farben.js';
import { zittern } from '../boden/stueck.js';
import { sandfarbe } from '../boden/wueste.js';
import { REIHE } from '../farben.js';
import { hautZu } from '../haut.js';
import { rauschen } from '../rauschen.js';
import { maleHaut } from './membran.js';
import { FLACH, RUND, kreis, vieleck } from './teile.js';

// Bild über Tür und Nische zusammen. farbe(u, v, x, y): u von 0 (vorn) bis 1 (hinten), v von -1 bis 1 quer dazu
function maleNische(ctx, name, a, farbe) {
  const { tuer: t, seite } = a, rand = name === 'tor' || name === 'loch' ? 0 : 2 * PIXEL;       // Fels und Bau wackeln am Rand, da soll nichts hervorschauen
  const x0 = Math.min(a.x, t.x) - rand, y0 = Math.min(a.y, t.y) - rand, b = Math.max(a.x + a.b, t.x + t.b) + rand - x0, h = Math.max(a.y + a.h, t.y + t.h) + rand - y0;
  const pb = Math.round(b / PIXEL), ph = Math.round(h / PIXEL);
  const f = figurAus(`biom1/${name}/${seite}/${pb}x${ph}`, () => ({
    b: pb, h: ph,
    farben: Array.from({ length: pb * ph }, (_, n) => {
      const x = n % pb, y = Math.floor(n / pb), i = (x + 0.5) / pb, j = (y + 0.5) / ph, quer = seite % 2, tief = quer ? j : i;
      return farbe(seite < 2 ? tief : 1 - tief, ((quer ? i : j) - 0.5) * 2, x, y);
    }),
  }));
  maleFigur(ctx, f, x0 + b / 2, y0 + h / 2);
}

const dunkel = (reihe, t, x, y) => reihe[stufe(t + zittern(x, y))];

const NISCHEN = {
  // Metallboden, der im Inneren der Station im Dunkeln verschwindet, mit gelben Streifen an der Schwelle
  tor: (u, v, x, y) => {
    if (u < 0.07) return (x + y) % 12 < 6 ? REIHEN.gelb[3] : REIHEN.kette[1];
    if (Math.abs(v) > 0.93) return REIHE.huelle[stufe(3.4 - u * 3)];
    const fuge = x % 16 === 0 || y % 16 === 0 ? -0.8 : 0;
    return u > 0.86 ? REIHEN.kette[(x + y) % 5 === 0 ? 2 : 0] : dunkel(REIHE.huelle, 3 - u * 3.4 + fuge, x, y);
  },
  // Aufgerissene Wand, innen ist es finster
  loch: (u, v, x, y) => {
    const rand = 1 - Math.abs(v) - rauschen(x / 6, y / 6, 71) * 0.42 * (1.15 - u);
    if (rand < 0) return null;
    if (rand < 0.1) return dunkel(REIHEN.gegner, 2.4 - u * 2, x, y);
    return dunkel(REIHEN.kette, 1.9 - u * 2.4, x, y);
  },
  // Zwischen den Felsen wird es nach hinten finster
  spalt: (u, v, x, y) => {
    if (u < 0.12 && zittern(x, y) + 0.5 > u * 8) return null;
    const t = 3 - u * 4.2 - Math.abs(v) ** 3 * 1.4 + (rauschen(x / 9, y / 9, 77) - 0.5) * 1.6;
    return t < 0.2 ? dunkel(REIHE.fels, 0.9 + t * 0.5, x, y) : dunkel(REIHE.sand, t, x, y);
  },
  // Ausgefressener Rand, dahinter leuchtet es violett
  nest: (u, v, x, y) => {
    const rand = 1 - Math.abs(v) - 0.1 - rauschen(x / 7, y / 7, 97) * 0.16;
    if (u < 0.1 && u < 0.02 + rauschen(x / 6, y / 6, 98) * 0.1) return null;
    if (rand < 0 || u < 0.16) return dunkel(REIHE.knochen, 2.2 + (Math.sin((x + y) * 0.9) > 0.4 ? -1 : 0) - u * 1.6, x, y);
    if (rand < 0.12) return dunkel(REIHE.bau, 4 - u * 2, x, y);
    return Math.abs(rauschen(x / 11, y / 11, 99) - 0.5) < 0.045 ? REIHEN.violett[stufe(3 - u * 2)] : dunkel(REIHE.bau, 3 - u * 3, x, y);
  },
  tunnel: (u, v, x, y) => {
    if (u < 0.12 && zittern(x, y) + 0.5 > u * 8) return null;
    const rand = 1 - Math.abs(v) - rauschen(x / 8, y / 8, 72) * 0.16;
    return rand < 0.06 ? dunkel(REIHE.fleisch, 3 - u * 2.6, x, y) : dunkel(REIHE.chitin, 2.6 - u * 3, x, y);
  },
};

const stein = (g, s) => {
  const punkte = Array.from({ length: 7 }, (_, i) => { const w = (i / 7) * 6.283, r = g * (0.78 + 0.3 * streu(i, s, 73)); return [Math.cos(w) * r, Math.sin(w) * r * 0.9]; });
  return [vieleck(punkte, 'fels', 3), vieleck(punkte.map(([x, y]) => [x * 0.55 - g * 0.15, y * 0.55 - g * 0.18]), 'fels', 4, FLACH)];
};
// Felsbrocken quer über eine Stelle. wieviel von 0 bis 1: So viele liegen schon da, die nächsten fallen gerade.
function schutt(ctx, a, von, bis, wieviel) {
  const quer = a.seite % 2, vor = a.seite < 2 ? 1 : -1, breit = quer ? a.b : a.h, n = Math.ceil((breit * (bis - von)) / 1500);
  const kante = quer ? (vor > 0 ? a.tuer.y : a.tuer.y + a.tuer.h) : (vor > 0 ? a.tuer.x : a.tuer.x + a.tuer.b), mitte = quer ? a.x + a.b / 2 : a.y + a.h / 2;
  for (let i = 0; i < n; i++) {
    const wann = (i * 0.618) % 1, da = Math.min(1, (wieviel - wann * 0.7) / 0.3);
    if (da <= 0) continue;
    const g = 7 + Math.floor(streu(i, 1, 74) * 6), s = i % 5, l = kante + vor * (von + streu(i, 2, 74) * (bis - von)), q = mitte + (((i + 0.5) / n) * 2 - 1 + (streu(i, 3, 74) - 0.5) * 0.3) * (breit / 2 - 12);
    const x = quer ? q : l, y = (quer ? l : q) - (1 - da) * 160;
    maleFigur(ctx, figur(`biom1/schutt/${g}/${s}`, 2 * g + 8, 2 * g + 8, () => stein(g, s)), x, y, 3 + Math.round((1 - da) * 20));
  }
}

function boden(ctx, z, a) {
  const level = z.welt.bauplan?.level ?? 3;         // in der Arena eines eigenen Bosses gibt es keinen Bauplan
  if (a.zweck === 'ausgang') maleNische(ctx, ['spalt', 'nest', 'tunnel'][level - 1], a, NISCHEN[['spalt', 'nest', 'tunnel'][level - 1]]);
  else if (level === 1) maleNische(ctx, z.welt.ankunft, a, NISCHEN[z.welt.ankunft]);
  else if (level === 2) { maleNische(ctx, 'spalt', a, NISCHEN.spalt); schutt(ctx, a, 175, 235, 1); } else maleNische(ctx, 'tunnel', a, NISCHEN.tunnel);
}

const LICHT = { lampeRot: ['rot', 0.5], lampeAus: ['gelb', 0.35], lampeAn: ['gruen', 0.6] };
function oben(ctx, z, a, { zu, lampen }) {
  const level = z.welt.bauplan?.level ?? 3;
  for (const l of lampen) {
    const [farbe, hell] = LICHT[l.art];
    maleSchein(ctx, l.x, l.y, 18, farbe, hell);
    maleFigur(ctx, figur(`biom1/licht/${farbe}/${level > 1}`, 16, 16, () => [kreis(0, 0, 5.5, level > 1 ? 'knochen' : 'metall', 2), kreis(0, 0, 4, farbe, 3, RUND), kreis(-1, -1, 1.4, farbe, 5, FLACH)]), l.x, l.y, 2);
  }
  if (level === 1) schutt(ctx, a, -10, 60, zu * 1.3);
  else if (level === 2) maleHaut(ctx, { ...a.tuer, seite: a.seite }, zu, 30, true);
  else maleHaut(ctx, { ...a.tuer, seite: a.seite }, Math.max(zu, z.welt.bauplan ? hautZu(z) : 0), 34, true);
}
export const uebergang = { boden, oben };

// Durch das Loch nach dem Kerkermeister sieht man draußen den Wüstenplaneten, von oben, in Bildpunkten.
export function ausblick(px, breite, hoehe) {
  for (let y = 0; y < hoehe; y++) {
    for (let x = 0; x < breite; x++) {
      const fels = 20 - y * 0.7 + Math.abs(x - breite * 0.6) * 0.35 + (rauschen(x / 9, y / 9, 75) - 0.5) * 20;
      if (fels > 0) px(x, y, 1, 1, REIHE.fels[stufe(fels < 2 ? 4.5 : 2.6 + Math.sin(fels * 0.8 + rauschen(x / 5, y / 5, 76) * 3) * 0.9 + zittern(x, y))]);
      else px(x, y, 1, 1, sandfarbe(x, y, fels > -7));
    }
  }
}
