// Der Insektenbau: fleischige Wülste am Rand, dahinter Dunkelheit, ein ruhiger Boden, Schleim, Adern und leuchtende Pilze.
import { PIXEL } from '../../kern/pixel/bilder.js';
import { REIHEN, streu, stufe } from '../../kern/pixel/farben.js';
import { baue } from '../../kern/pixel/figur.js';
import { FARBE, REIHE } from '../farben.js';
import { rauschen } from '../rauschen.js';
import { SAUM, zittern } from './stueck.js';

const GRENZE = 0.16;                                 // ab hier liegt Schleim

const pilzbild = (() => {
  const fertig = new Map();
  return (g) => {
    const r = Math.round(g * 2) / 2;
    if (!fertig.has(r)) {
      const kreis = (x, y, k, ton, z) => ({ form: 'kreis', x, y, r: k, farbe: FARBE.tuerkis, ton, ...z }), flach = { flach: true }, s = Math.ceil(r) * 2 + 4;
      const punkte = r > 5 ? Array.from({ length: 6 }, (_, i) => kreis(Math.cos(i * 1.047) * r * 0.68, Math.sin(i * 1.047) * r * 0.68, 1.1, 5, flach)) : [];
      fertig.set(r, baue(s, s, [kreis(0, 0, r, 2), kreis(0, 0, r - 1, 3, { rund: true }), kreis(-r * 0.25, -r * 0.25, r * 0.42, 5, flach), ...punkte]));
    }
    return fertig.get(r);
  };
})();

// Pilze wachsen in der Wand, gleich am Rand. Pro Kästchen höchstens einer, so ist es in jedem Stück derselbe.
function pilzeIn(st, d) {
  const K = 9, pilze = [], hier = (v) => Math.floor(v / K);
  for (let j = hier(st.y0 - SAUM + 3); j <= hier(st.y0 + st.g + SAUM - 4); j++) {
    for (let i = hier(st.x0 - SAUM + 3); i <= hier(st.x0 + st.g + SAUM - 4); i++) {
      if (streu(i, j, 221) > 0.62) continue;
      const x = i * K + Math.floor(streu(i, j, 224) * K), y = j * K + Math.floor(streu(i, j, 225) * K);
      if (x < st.x0 - SAUM + 3 || y < st.y0 - SAUM + 3 || x >= st.x0 + st.g + SAUM - 3 || y >= st.y0 + st.g + SAUM - 3) continue;
      const h = d[st.nr(x, y)];
      if (h > 1 && h < 7 && rauschen(x / 34, y / 34, 222) > 0.6) pilze.push([x, y, 2.5 + streu(i, j, 223) ** 2 * 5]);
    }
  }
  return pilze;
}

export function maleBau(st, welt, adern) {
  const { wand, seite } = st, d = st.abstand(wand, 0), zurWand = st.abstand(wand, 1), pilze = pilzeIn(st, d);
  const licht = (x, y) => {
    let s = 0;
    for (const [a, c, g] of pilze) { const r = 12 + g * 4, q = Math.abs(x - a) < r && Math.abs(y - c) < r ? Math.sqrt((x - a) ** 2 + (y - c) ** 2) : r; if (q < r) s += (1 - q / r) ** 1.6; }
    return Math.min(1, s);
  };

  // Schleim: die Lachen der Map, dazu etwas Zierde ganz am Rand
  const lachen = welt.schleim.map((l) => [l.x / PIXEL, l.y / PIXEL, l.rx / PIXEL, l.ry / PIXEL]).filter(([a, c, p, q]) => a + p > st.x0 - 8 && a - p < st.x0 + st.g + 8 && c + q > st.y0 - 8 && c - q < st.y0 + st.g + 8);
  const schleim = new Float32Array(seite * seite);
  for (let y = st.y0 - 3; y < st.y0 + st.g + 3; y++) {
    for (let x = st.x0 - 3; x < st.x0 + st.g + 3; x++) {
      const i = st.nr(x, y), rand = wand[i] ? d[i] * 1.6 : zurWand[i];
      let v = rauschen(x / 30, y / 30, 233) * 1.1 - 0.62 - rand * 0.03 + (rauschen(x / 9, y / 16, 234) - 0.5) * 0.25;
      if (lachen.length) {
        const n = (rauschen(x / 9, y / 9, 232) - 0.5) * 0.3;
        for (const [a, c, p, q] of lachen) v = Math.max(v, GRENZE + 0.6 * (1 - Math.sqrt(((x - a) / p) ** 2 + ((y - c) / q) ** 2)) + n);
      }
      schleim[i] = v;
    }
  }
  const schleimfarbe = (x, y, i) => {
    const v = schleim[i];
    if (v < GRENZE + 0.03) return REIHE.schleim[0];
    const blase = (k, a, c) => Math.min(0.5, schleim[k]) + rauschen(a / 11, c / 11, 235) * 0.45;
    const hell = (blase(i + 1 + 2 * seite, x + 1, y + 2) - blase(i - 1 - 2 * seite, x - 1, y - 2)) * 9, t = 1.7 + Math.min(1, (v - GRENZE) * 5) * 0.7 + hell * 0.95;
    return REIHE.schleim[stufe(hell > 1.9 ? 5 : Math.min(3.9, t) + zittern(x, y) * 0.6)];
  };

  const naheAdern = new Float32Array(st.g * st.g).fill(99);
  for (const ader of adern) for (const [a, c, r] of ader) {
    const w = 3 * r;
    if (a + w < st.x0 || c + w < st.y0 || a - w > st.x0 + st.g || c - w > st.y0 + st.g) continue;
    for (let y = Math.max(st.y0, Math.floor(c - w)); y < Math.min(st.y0 + st.g, c + w); y++) {
      for (let x = Math.max(st.x0, Math.floor(a - w)); x < Math.min(st.x0 + st.g, a + w); x++) {
        const n = (y - st.y0) * st.g + x - st.x0;
        naheAdern[n] = Math.min(naheAdern[n], Math.sqrt((x - a) ** 2 + (y - c) ** 2) / r);
      }
    }
  }

  const wandfarbe = (x, y, i, s) => {
    const h = d[i], z = zittern(x, y), wulst = 7 + (rauschen(x / 14, y / 14, 241) - 0.5) * 5;
    if (schleim[i] > GRENZE + h * 0.045) return schleimfarbe(x, y, i);
    let t;
    if (h < wulst) { const u = (h / wulst) * 2 - 1; t = h <= 1 ? 1.2 : 3 - u * st.licht(d, i) * 1.6 + (1 - u * u) * 1.1; }
    else {
      const nah = Math.max(0, 1 - (h - wulst) / 15), falte = Math.abs(rauschen(x / 12, y / 12, 251) - 0.5);
      t = 0.75 + nah * 0.5 + (falte < 0.035 ? 1.3 * nah : 0);
    }
    if (h > 1.5 && h < 16 && Math.abs(rauschen(x / 17, y / 17, 261) - 0.5) < 0.012 && rauschen(x / 50, y / 50, 262) > 0.5) return REIHE.tuerkis[stufe(4.4 - h * 0.14 + z)];   // leuchtende Fäden
    if (s > 0.4 + z * 0.35) return REIHE.tuerkis[stufe(t * 0.5 + s * 1.1 - 0.3 + z * 0.7)];
    return REIHE.fleisch[stufe(t + (h > 1.5 && h < Math.min(5, wulst) && rauschen(x / 4, y / 6, 243) > 0.74 ? 2 : 0) + z * 0.5)];
  };
  const bodenfarbe = (x, y, i, s) => {
    if (schleim[i] > GRENZE) return schleimfarbe(x, y, i);
    const q = naheAdern[(y - st.y0) * st.g + x - st.x0], z = zittern(x, y);
    if (q < 1) return REIHEN.violett[stufe(q < 0.45 ? 3 : 2)];
    if (q < 2.9 && 1 - (q - 1) / 1.9 > 0.35 + z * 0.5) return REIHEN.violett[stufe(1.4 + z * 0.5)];
    const t = 2.75 + (rauschen(x / 55, y / 55, 272) - 0.5) * 1.1 - Math.max(0, 7 - zurWand[i]) * 0.2 - (st.schatten(i, 6) ? 0.9 : 0);
    if (s > 0.3 + z * 0.4) return REIHE.tuerkis[stufe(t * 0.35 + s * 1.6 + z * 0.7)];
    return REIHE.chitin[stufe(t + z * 0.45)];
  };
  st.male((x, y, i) => { const s = pilze.length ? licht(x, y) : 0; return wand[i] ? wandfarbe(x, y, i, s) : bodenfarbe(x, y, i, s); });
  for (const [x, y, g] of pilze) st.lege(pilzbild(g), x, y);
}
