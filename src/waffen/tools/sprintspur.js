// Was der Sprint hinterlässt: loderndes Feuer bei Brennen, Raureif bei Frost, ein zuckender Funke bei Kettenblitz.
// Feuer und Eis liegen auf dem gefahrenen Weg und vergehen von selbst. Sie sind nur zum Ansehen, Schaden macht das Rammen.
// s.sprintspur = [{ x, y, ab, feuer, eis }], eine Stelle pro Schritt des Sprints
import { PIXEL } from '../../kern/pixel/bilder.js';
import { REIHEN, streu } from '../../kern/pixel/farben.js';
import { maleFeuer } from '../../kern/pixel/feuer.js';
import { maleRaureif } from '../../kern/pixel/raureif.js';

const LIEGT = 40, VERGEHT = 30;       // Schritte, und so lange vor dem Ende wird sie schwächer
const FEUERBREITE = 24, EISBREITE = 30;   // halbe Breite. Eis schaut unter dem Feuer hervor, wenn beides da ist
const AB = 24, LANG = 116, BREIT = 22, ZACKEN = 9;   // Funke: Pixel hinter dem Roboter, Länge und halbe Breite

export function legeSpur(z, s, { brennen, frost }) {
  if (brennen || frost) s.sprintspur.push({ x: s.x, y: s.y, ab: z.schritt, feuer: !!brennen, eis: !!frost });
}

export function rechneSpur(z, s) {
  if (s.sprintspur.length) s.sprintspur = s.sprintspur.filter((f) => z.schritt < f.ab + LIEGT);
}

// Auch ohne Spur in jedem Bild aufrufen, damit Flammen und Splitter ausgehen können.
export function maleSpuren(ctx, z, bild) {
  const da = z.spieler.flatMap((s) => s.sprintspur), rest = (f) => Math.max(0, Math.min(1, (f.ab + LIEGT - z.schritt) / VERGEHT));
  maleRaureif(ctx, z, bild, 'sprint', da.filter((f) => f.eis).map((f) => ({ x: f.x, y: f.y, radius: EISBREITE, voll: rest(f) })));
  maleFeuer(ctx, z, bild, 'sprint', da.filter((f) => f.feuer).map((f) => ({ x: f.x, y: f.y, radius: FEUERBREITE, staerke: rest(f) })));
}

export function maleFunken(ctx, z, s, { x, y }) {
  const { x: rx, y: ry, wirkung } = s.sprint;
  if (!wirkung.blitz) return;
  // weit: 0 = am Roboter, 1 = Ende. quer: -1 bis 1, nach hinten läuft er schmal zu
  const ecken = Array.from({ length: ZACKEN + 1 }, (_, i) => {
    const weit = i / ZACKEN, quer = i ? (streu(i, s.id + 3, z.schritt >> 1) * 0.6 + 0.4) * (i % 2 ? 1 : -1) : 0;
    const l = AB + weit * LANG, q = quer * BREIT * (1 - weit * 0.6);
    return [x - rx * l - ry * q, y - ry * l + rx * q];
  });
  for (const [farbe, dick] of [[REIHEN.violett[3], 2], [REIHEN.violett[5], 1]]) {
    ctx.fillStyle = farbe;
    for (let i = 0; i < ZACKEN; i++) {
      const [ax, ay] = ecken[i], [bx, by] = ecken[i + 1], n = Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay)) / PIXEL);
      for (let k = 0; k < n; k++) {
        const px = Math.round((ax + ((bx - ax) * k) / n) / PIXEL) * PIXEL, py = Math.round((ay + ((by - ay) * k) / n) / PIXEL) * PIXEL;
        ctx.fillRect(px, py, dick * PIXEL, dick * PIXEL);
      }
    }
  }
}
