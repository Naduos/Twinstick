// Was in der Spur des Sprints zu sehen ist: Flammen bei Brennen, Eissplitter bei Frost, ein zuckender Funke bei Kettenblitz.
import { PIXEL } from '../../kern/pixel/bilder.js';
import { REIHEN, streu } from '../../kern/pixel/farben.js';

const AB = 24, LANG = 116;            // Pixel hinter dem Roboter
const BREIT = 22;                     // halbe Breite am Roboter, nach hinten läuft die Spur schmal zu
const FLAMMEN = 60, SPLITTER = 20, ZACKEN = 9;

export function maleSpur(ctx, z, s, { x, y }) {
  const { x: rx, y: ry, wirkung } = s.sprint, takt = z.schritt >> 1;
  // weit: 0 = am Roboter, 1 = Ende der Spur. quer: -1 bis 1
  const punkt = (weit, quer) => {
    const l = AB + weit * LANG, q = quer * BREIT * (1 - weit * 0.6);
    return [x - rx * l - ry * q, y - ry * l + rx * q];
  };
  const kasten = ([px, py], b, h = b) => ctx.fillRect(Math.round(px / PIXEL) * PIXEL, Math.round(py / PIXEL) * PIXEL, b * PIXEL, h * PIXEL);

  if (wirkung.brennen) {
    for (let i = 0; i < FLAMMEN; i++) {
      const weit = streu(i, s.id, takt), ort = punkt(weit, streu(i, s.id, takt + 50) * 2 - 1);
      ctx.fillStyle = REIHEN.feuer[weit < 0.3 ? 5 : weit < 0.65 ? 4 : 2];
      kasten(ort, weit < 0.5 ? 3 : 2);
    }
  }
  if (wirkung.frost) {
    for (let i = 0; i < SPLITTER; i++) {
      const [px, py] = punkt(streu(i, s.id + 7, takt), streu(i, s.id + 7, takt + 50) * 2.4 - 1.2);
      ctx.fillStyle = REIHEN.blau[4];   // kleiner Stern mit hellem Kern
      kasten([px - PIXEL, py], 3, 1);
      kasten([px, py - PIXEL], 1, 3);
      ctx.fillStyle = REIHEN.blau[5];
      kasten([px, py], 1);
    }
  }
  if (wirkung.blitz) {
    const ecken = Array.from({ length: ZACKEN + 1 }, (_, i) => punkt(i / ZACKEN, i ? (streu(i, s.id + 3, takt) * 0.6 + 0.4) * (i % 2 ? 1 : -1) : 0));
    for (const [farbe, dick] of [[REIHEN.violett[3], 2], [REIHEN.violett[5], 1]]) {
      ctx.fillStyle = farbe;
      for (let i = 0; i < ZACKEN; i++) {
        const [ax, ay] = ecken[i], [bx, by] = ecken[i + 1], n = Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay)) / PIXEL);
        for (let k = 0; k < n; k++) kasten([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n], dick);
      }
    }
  }
}
