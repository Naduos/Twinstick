// Der Roboter als Geschützturm: Die Ketten fahren ein, vier Stützen fahren aus, vorn klappen Panzerplatten auf.
// Was in s.turm steht, erklärt waffen/tools/turretmode.js. Beim Anlaufen glüht das Rohr immer heller.
import { PIXEL, gedreht, maleFigur, maleSchein } from '../kern/pixel/bilder.js';
import { REIHEN } from '../kern/pixel/farben.js';

const GANZ = 630, ANLAUF = 36, STUFEN = 16;    // wie in turretmode.js. In so vielen Bildern baut er sich um
const PUNKTE = 7, MUENDUNG = 50, BOGEN = 72;

function fuss(farbe, p) {
  const teile = [], w = Math.SQRT1_2, l = 7 + 11 * p, ein = 8 - 2.6 * p, b = 21 - 5 * p;
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      teile.push(
        { form: 'linie', x: sx * 5, y: sy * 5, x2: sx * l * w, y2: sy * l * w, dick: 4, farbe: 'metall', ton: 2 },
        { form: 'linie', x: sx * 6, y: sy * 6, x2: sx * (l - 1) * w, y2: sy * (l - 1) * w, dick: 1.3, farbe: 'metall', ton: 4, flach: true },
        { form: 'kreis', x: sx * l * w, y: sy * l * w, r: 1.6 + 1.9 * p, farbe: 'metall', ton: 3 },
        { form: 'kreis', x: sx * l * w, y: sy * l * w, r: 1.3, farbe, ton: p === 1 ? 4 : 1, flach: true },
      );
    }
  }
  for (const s of [-1, 1]) {
    teile.push({ form: 'kasten', x: 0, y: s * ein, b, h: 6 - 2 * p, ecke: 1.5, farbe: 'kette', ton: 3 });
    for (let x = -b / 2 + 2; x < b / 2 - 1; x += 3) teile.push({ form: 'kasten', x, y: s * ein, b: 1.1, h: 5 - 2 * p, farbe: 'kette', ton: 5, flach: true });
  }
  teile.push({ form: 'kasten', b: 18 - 2 * p, h: 12, ecke: 2, farbe: 'metall', ton: 2, rost: 0.35 });
  if (p > 0.4) teile.push({ form: 'kreis', r: 7 + 4 * p, farbe: 'metall', ton: 2 }, { form: 'ring', r: 6 + 3.6 * p, dick: 1.4, farbe, ton: 2, flach: true });
  return teile;
}

function kopf(farbe, p, heiss) {
  const v = 4 + 5 * p, teile = [];
  for (const s of [-1, 1]) {
    teile.push(
      { form: 'vieleck', punkte: [[v - 2, s * 3.4], [v + 1.6, s * 3.4], [v - 0.5, s * (4 + 4.6 * p)], [v - 3.5, s * (4 + 4.6 * p)]], farbe: 'metall', ton: 4 },
      { form: 'kasten', x: v - 0.6, y: s * 4.8, b: 1.2, h: 1.6, farbe, ton: 4, flach: true },
    );
  }
  if (p > 0.3) {
    teile.push(
      { form: 'kasten', x: 14 + 4 * p, y: 0.5, b: 5, h: 6.4, ecke: 0.8, farbe: 'metall', ton: 3 },
      { form: 'kasten', x: 14 + 4 * p, y: 0.5, b: 1.6, h: 6.4, farbe: 'feuer', ton: heiss, flach: true },
    );
  }
  return teile;
}

const anteil = (s) => Math.round((s.turm.weit / GANZ) * STUFEN) / STUFEN;

export function maleTurmfuss(ctx, s, x, y, farbe) {
  const p = anteil(s);
  maleFigur(ctx, gedreht(`turmfuss/${farbe}/${p}`, 44, s.fahrt, () => fuss(farbe, p)), x, y, 3);
}

// takt: läuft auch im Zeitstopp weiter
export function maleTurmkopf(ctx, takt, s, x, y, farbe) {
  const p = anteil(s), a = s.turm.an / ANLAUF, heiss = Math.min(4, Math.floor(a * 4.9)), { ziel } = s;
  const zittern = a > 0 && a < 1 ? ((takt >> 1) % 2 ? 0.6 : -0.6) * a * PIXEL : 0;
  maleFigur(ctx, gedreht(`turmkopf/${farbe}/${p}/${heiss}`, 46, ziel, () => kopf(farbe, p, heiss)), x + ziel.y * zittern, y - ziel.x * zittern, 0);
  if (a > 0) maleSchein(ctx, x + ziel.x * MUENDUNG, y + ziel.y * MUENDUNG, 12, 'feuer', 0.6 * a);
  if (a === 0 || a === 1) return;
  for (let i = 0; i < PUNKTE; i++) {           // wie weit sie angelaufen ist: ein Bogen aus Punkten vor dem Rohr
    const w = Math.atan2(ziel.y, ziel.x) + (i - (PUNKTE - 1) / 2) * 0.16, an = i / PUNKTE < a;
    ctx.fillStyle = REIHEN[an ? 'feuer' : 'metall'][an ? 4 : 2];
    ctx.fillRect(Math.round((x + Math.cos(w) * BOGEN) / PIXEL) * PIXEL, Math.round((y + Math.sin(w) * BOGEN) / PIXEL) * PIXEL, PIXEL * 2, PIXEL * 2);
  }
}
