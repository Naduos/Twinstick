// Was am Boden liegt: z.funde = [{ id, x, y, radius, gegenstand }]. gegenstand ist derselbe wie in den Slots.
import { bewegeKreis } from '../kern/kollision.js';
import { neueId } from '../kern/schaden.js';

export const RADIUS = 16;
const ABSTAND = 60;                    // so weit liegen zwei Funde mindestens auseinander
const RINGE = 4;

// Plätze rundherum, die nächsten zuerst
const PLAETZE = [];
for (let i = -RINGE; i <= RINGE; i++) for (let j = -RINGE; j <= RINGE; j++) if (i || j) PLAETZE.push([i * ABSTAND, j * ABSTAND]);
PLAETZE.sort((a, b) => a[0] ** 2 + a[1] ** 2 - b[0] ** 2 - b[1] ** 2);

export const abstand = (a, b) => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);

// Ein freier Platz in der Nähe. Der Fund rutscht dorthin wie ein Roboter, so landet er nie hinter einer Wand.
function platzBei(z, x, y) {
  const frei = (p) => z.funde.every((f) => abstand(f, p) >= ABSTAND);
  const hier = { x, y, radius: RADIUS };
  bewegeKreis(z, hier, 0, 0);
  if (frei(hier)) return hier;
  for (const [dx, dy] of PLAETZE) {
    const p = { ...hier };
    bewegeKreis(z, p, dx, dy);
    if (frei(p)) return p;
  }
  return hier;                         // alles voll: lieber übereinander als verloren
}

export function legeHin(z, { gegenstand, x, y }) {
  const p = platzBei(z, x, y);
  z.funde.push({ id: neueId(z), x: p.x, y: p.y, altX: p.x, altY: p.y, radius: RADIUS, gegenstand });
}
