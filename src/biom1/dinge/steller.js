// Sucht freie Plätze für Einrichtung, ohne irgendwo den Weg zu versperren.
// Die Regel dafür: Rund um ein neues Ding darf es höchstens ein zusammenhängendes Hindernis geben. Dann kommt man immer außen herum.
import { imGebiet } from '../../kern/gebiete.js';
import { imWeg, inWand } from '../../kern/kollision.js';
import { waehle, zufall, zufallGanz } from '../../kern/zufall.js';
import { ding } from './arten.js';

const DICK = 32;                       // der größte Gegner hat Radius 31
const LUFT = DICK + 4;

// Punkte rund um ein Ding, auf denen der größte Gegner gerade daran vorbeikommt
function ringUm(d) {
  const b = (d.b ?? 2 * d.radius) / 2 + LUFT, h = (d.h ?? 2 * d.radius) / 2 + LUFT, punkte = [];
  const nb = Math.ceil(b / 14), nh = Math.ceil(h / 14);
  for (let i = 0; i < nb; i++) punkte.push([-b + (2 * b * i) / nb, -h]);
  for (let i = 0; i < nh; i++) punkte.push([b, -h + (2 * h * i) / nh]);
  for (let i = 0; i < nb; i++) punkte.push([b - (2 * b * i) / nb, h]);
  for (let i = 0; i < nh; i++) punkte.push([-b, h - (2 * h * i) / nh]);
  return punkte;
}
export function laesstDurch(z, d) {
  const zu = ringUm(d).map(([x, y]) => imWeg(z, d.x + x, d.y + y, DICK));
  return zu.filter((v, i) => v !== zu[(i + 1) % zu.length]).length <= 2 && zu.includes(false);
}

export function neuerSteller(q, welt, frei) {
  const z = { welt, einrichtung: welt.einrichtung }, sperren = [...frei];
  const steht = (d) => {
    const b = (d.b ?? 2 * d.radius) / 2, h = (d.h ?? 2 * d.radius) / 2;
    if (d.radius ? imWeg(z, d.x, d.y, d.radius) : [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => imWeg(z, d.x + i * (b - 12), d.y + j * (h - 12), 12)))) return false;
    if (d.b && welt.einrichtung.some((e) => { const r = e.radius ?? 0; return Math.abs(e.x - d.x) < b + (e.b ? e.b / 2 : r) && Math.abs(e.y - d.y) < h + (e.h ? e.h / 2 : r); })) return false;
    return sperren.every((s) => { const x = Math.max(0, Math.abs(s.x - d.x) - b), y = Math.max(0, Math.abs(s.y - d.y) - h); return x * x + y * y >= s.radius * s.radius; });
  };
  // Neues Array, damit die Kollision es merkt
  const setze = (d) => { welt.einrichtung = [...welt.einrichtung, d]; z.einrichtung = welt.einrichtung; return d; };
  const passt = (d) => steht(d) && laesstDurch(z, d);

  const e = {
    q, sperre: (x, y, radius) => sperren.push({ x, y, radius }),
    // Eine zufällige Stelle in einem Gebiet
    stelle(r) {
      const s = r.stuecke[zufallGanz(q, 0, r.stuecke.length - 1)];
      return { x: s.x + zufall(q) * s.b, y: s.y + zufall(q) * s.h };
    },
    genau(art, x, y, viertel = 0) { const d = ding(art, x, y, viertel); return passt(d) ? setze(d) : null; },
    // wo: 'wand' (nah an einer Wand), 'frei' (weit weg davon) oder egal
    irgendwo(art, r, wo, versuche = 40) {
      for (let n = 0; n < versuche; n++) {
        const { x, y } = e.stelle(r), d = ding(art, x, y, zufallGanz(q, 0, 3)), gross = Math.max(d.b ?? 0, d.h ?? 0, 2 * (d.radius ?? 0)) / 2;
        const nah = inWand(z, x, y, gross + (wo === 'wand' ? 45 : 90));
        if ((wo === 'wand' && !nah) || (wo === 'frei' && nah) || !imGebiet(r, d) || !passt(d)) continue;
        return setze(d);
      }
      return null;
    },
    // Weitere Dinge dicht um ein erstes herum, so entstehen Haufen
    dazu(arten, r, um, anzahl, weit = 130) {
      for (let n = 0, v = 0; n < anzahl && v < anzahl * 14; v++) {
        const d = ding(waehle(q, arten), um.x + (zufall(q) - 0.5) * 2 * weit, um.y + (zufall(q) - 0.5) * 2 * weit, zufallGanz(q, 0, 3));
        if (imGebiet(r, d) && passt(d)) { setze(d); n++; }
      }
    },
  };
  return e;
}
