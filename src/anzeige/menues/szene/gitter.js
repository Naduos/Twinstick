// Das Zellengitter: zu, unter den Stößen verbogen und durchbrochen.
import { REIHEN, UMRISS, streu } from '../../../kern/pixel/farben.js';
import { kasten, teile } from './hilfen.js';
import { ZELLE } from './wand.js';

const STAEBE = [6, 18, 30, 42, 54, 68, 82, 94, 106, 118, 130], MITTE = 68;
const { b: B, oben: OBEN, unten: UNTEN } = ZELLE;

function stabzeile(c, x, y, h = 1) {
  kasten(c, x - 2, y, 5, h, UMRISS);
  kasten(c, x - 1, y, 1, h, REIHEN.metall[4]);
  kasten(c, x, y, 1, h, REIHEN.metall[3]);
  kasten(c, x + 1, y, 1, h, REIHEN.metall[1]);
}

function querstangen(c, x0, stuecke) {
  for (const y of [OBEN + 20, UNTEN - 24]) for (const [a, b] of stuecke) {
    kasten(c, x0 + a, y - 1, b, 6, UMRISS);
    kasten(c, x0 + a, y, b, 4, REIHEN.metall[2]);
    kasten(c, x0 + a, y, b, 1, REIHEN.metall[4]);
  }
}

// biegung in Bildpunkten: so weit wölben sich die Stäbe zur Seite. gelb: das Licht am Schloss blinkt gelb
export function maleGitter(c, x0, biegung, gelb) {
  for (const s of STAEBE) {
    const m = (s - MITTE) / 62, fest = Math.abs(m) > 0.85 ? 0.15 : 1, d = biegung * Math.sign(m || 1) * (1 - Math.abs(m) * 0.6) * fest;
    if (!biegung) { stabzeile(c, x0 + s, OBEN, UNTEN - OBEN); continue; }
    for (let y = OBEN; y < UNTEN; y++) stabzeile(c, x0 + s + Math.round(d * Math.sin((Math.PI * (y - OBEN)) / (UNTEN - OBEN))), y);
  }
  querstangen(c, x0, [[0, B]]);
  kasten(c, x0 + 99, 125, 17, 20, UMRISS);           // Schloss
  kasten(c, x0 + 100, 126, 15, 18, REIHEN.metall[3]);
  kasten(c, x0 + 101, 127, 13, 16, REIHEN.metall[1]);
  kasten(c, x0 + 104, 131, 7, 3, gelb ? REIHEN.gelb[5] : REIHEN.rot[4]);
  kasten(c, x0 + 106, 136, 3, 5, UMRISS);
}

// Abgerissene Stäbe: [Stelle, Biegung zur Seite, Länge], oben und unten
const RESTE_OBEN = [[30, -9, 40], [42, -7, 26], [54, -3, 17], [68, 2, 12], [82, 5, 19], [94, 7, 30], [106, 9, 42]];
const RESTE_UNTEN = [[30, -10, 34], [42, -9, 22], [94, 9, 20], [106, 10, 36]];
const REST = [...RESTE_OBEN.map((r) => [...r, OBEN, 1]), ...RESTE_UNTEN.map((r) => [...r, UNTEN, -1])];
const restpunkt = ([s, dx, l, y0, dy], i) => [s + (dx * (i / l) ** 2 * l) / 20, y0 + dy * i];

// Hier fallen die Funken herunter.
export const enden = (x0) => REST.map((r) => { const [x, y] = restpunkt(r, r[2]); return [x0 + x, y]; });

export function maleKaputtesGitter(c, x0) {
  for (const s of [STAEBE[0], STAEBE[1], STAEBE[9], STAEBE[10]]) stabzeile(c, x0 + s, OBEN, UNTEN - OBEN);
  querstangen(c, x0, [[0, 24], [B - 24, 24]]);
  for (const r of REST) {
    const p = Array.from({ length: r[2] + 1 }, (_, i) => restpunkt(r, i).map(Math.round));
    for (const [x, y] of p) kasten(c, x0 + x - 2, y - 1, 5, 3, UMRISS);
    p.forEach(([x, y], i) => {
      const heiss = i > r[2] - 7, reihe = REIHEN[heiss ? 'feuer' : 'metall'], [a, m, z] = heiss ? [4, 5, 3] : [4, 3, 1];
      kasten(c, x0 + x - 1, y, 1, 1, reihe[a]); kasten(c, x0 + x, y, 1, 1, reihe[m]); kasten(c, x0 + x + 1, y, 1, 1, reihe[z]);
    });
  }
}

export function maleSplitter(c, x0) {
  for (let i = 0; i < 16; i++) {
    teile(c, `splitter/${x0}/${i}`, 10, 8, x0 + 8 + streu(i, x0, 1) * (B - 6), 214 + streu(i, x0, 2) * 40, [
      { form: 'kasten', b: 2 + streu(i, 3, x0) * 4, h: 2 + streu(i, 4, x0) * 2, dreh: streu(i, 5, x0) * 3, farbe: i % 3 ? 'metall' : 'wand', ton: 3 },
    ]);
  }
}
