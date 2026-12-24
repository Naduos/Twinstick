// Heilgegenstände: Sie liegen in Räumen oder fallen von Gegnern. Drüberfahren heilt sofort.
// z.heilungen = [{ id, x, y, radius }], s.geheilt = { am, menge } ist nur fürs Bild.
import { imWeg } from '../kern/kollision.js';
import { neueId } from '../kern/schaden.js';
import { waehle, zufall, zufallGanz } from '../kern/zufall.js';
import { RADIUS, abstand } from './boden.js';
import { freierPlatz } from './platz.js';

export const HEILT = 25;
export const PRO_LEVEL = 2;            // so viele liegen in Räumen, jede in einem anderen
export const VOM_GEGNER = 1 / 18;      // Chance pro Gegner, wenn er keine eigene heilungschance hat
const FELD = 40, ROBOTER = 26;

export const legeHeilung = (z, x, y) => z.heilungen.push({ id: neueId(z), x, y, altX: x, altY: y, radius: RADIUS });

// Im Spiel fallen gelassen: Sie rutscht dorthin, wo ein Roboter hinkommt.
export function lasseHeilungFallen(z, x, y) {
  const p = freierPlatz(z, x, y);
  legeHeilung(z, p.x, p.y);
}

// Alle Stellen eines Raums, die ein Roboter von einer Tür aus erreicht. So liegt nichts hinter Regalen oder Gittern fest.
export function erreichbar(z, r) {
  const frei = (x, y) => x >= r.x && x <= r.x + r.b && y >= r.y && y <= r.y + r.h && !imWeg(z, x, y, ROBOTER);
  for (const t of r.tueren) {
    const [nx, ny] = [[-1, 0], [0, -1], [1, 0], [0, 1]][t.seite];         // von der Tür in den Raum hinein
    const start = { x: t.x + t.b / 2 + nx * (t.b / 2 + FELD), y: t.y + t.h / 2 + ny * (t.h / 2 + FELD) };
    if (!frei(start.x, start.y)) continue;
    const gesehen = new Set(['0,0']), stellen = [{ i: 0, j: 0, ...start }];
    for (const p of stellen) {
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const i = p.i + a, j = p.j + b, x = start.x + i * FELD, y = start.y + j * FELD;
        if (gesehen.has(`${i},${j}`) || !frei(x, y)) continue;
        gesehen.add(`${i},${j}`);
        stellen.push({ i, j, x, y });
      }
    }
    return stellen;
  }
  return [];
}

// Alle Räume außer dem, in dem die Spieler beginnen
export function raeumeOhneStart(z) {
  const { start, startplaetze } = z.welt;
  const amStart = (r) => [start, ...(startplaetze ?? [])].some((p) => p.x >= r.x && p.x <= r.x + r.b && p.y >= r.y && p.y <= r.y + r.h);
  return (z.welt.raeume ?? []).filter((r) => !amStart(r));
}

export function verteileHeilungen(z) {
  const raeume = raeumeOhneStart(z);
  for (let n = 0; n < PRO_LEVEL && raeume.length;) {
    const [r] = raeume.splice(zufallGanz(z.zufall, 0, raeume.length - 1), 1), stellen = erreichbar(z, r);
    if (!stellen.length) continue;
    const { x, y } = waehle(z.zufall, stellen);
    legeHeilung(z, x, y);
    n++;
  }
}

export function vielleichtVomGegner(z, { ziel }) {
  if (ziel.team === 'gegner' && zufall(z.zufall) < (ziel.heilungschance ?? VOM_GEGNER)) lasseHeilungFallen(z, ziel.x, ziel.y);
}

// Wer volle Leben hat, lässt sie liegen. Stehen beide darauf, bekommt sie, wer näher dran ist.
export function sammleHeilung(z) {
  z.heilungen = z.heilungen.filter((h) => {
    const s = z.spieler.filter((p) => !p.tot && p.leben < p.maxLeben && abstand(p, h) < p.radius + h.radius)
      .sort((a, b) => abstand(a, h) - abstand(b, h))[0];
    if (!s) return true;
    const menge = Math.ceil(Math.min(HEILT, s.maxLeben - s.leben));     // Leben können krumm sein, die Anzeige nicht
    s.leben = Math.min(s.maxLeben, s.leben + HEILT);
    s.geheilt = { am: z.schritt, menge };
    return false;
  });
}
