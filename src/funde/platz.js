// Wo etwas am Boden liegen darf: nur wo ein Roboter stehen kann und wo er vom nächsten Spieler aus auch hinkommt.
// So steckt Loot nie in der Wand, in einer engen Ecke oder hinter Regalen fest.
import { bewegeKreis, imWeg } from '../kern/kollision.js';

export const ROBOTER = 26;             // Radius eines Roboters
const FELD = 20;                       // Abstand der geprüften Stellen
const RAND = 300;                      // so weit rund um Spieler und Fund wird zuerst gesucht
const PRUEFEN = 30;                    // Schritte zwischen zwei Prüfungen, ob noch alles frei liegt

export const abstand = (a, b) => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
export const passt = (z, x, y) => !imWeg(z, x, y, ROBOTER);

function naechsterSpieler(z, p) {
  const lebend = z.spieler.filter((s) => !s.tot);
  return (lebend.length ? lebend : z.spieler).reduce((a, s) => (!a || abstand(s, p) < abstand(a, p) ? s : a), null);
}

// Alle Stellen, die ein Roboter von s aus erreicht, ohne den Bereich um s und p zu verlassen
function stellenVon(z, s, p, rand) {
  const links = Math.max(0, Math.min(s.x, p.x) - rand), rechts = Math.min(z.welt.breite, Math.max(s.x, p.x) + rand);
  const oben = Math.max(0, Math.min(s.y, p.y) - rand), unten = Math.min(z.welt.hoehe, Math.max(s.y, p.y) + rand);
  const i0 = Math.ceil((links - s.x) / FELD), i1 = Math.floor((rechts - s.x) / FELD), breite = i1 - i0 + 1;
  const j0 = Math.ceil((oben - s.y) / FELD), j1 = Math.floor((unten - s.y) / FELD);
  const gesehen = new Uint8Array(Math.max(0, breite * (j1 - j0 + 1))), stellen = [{ i: 0, j: 0, x: s.x, y: s.y }];
  gesehen[-j0 * breite - i0] = 1;
  for (const q of stellen) {
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const i = q.i + a, j = q.j + b, n = (j - j0) * breite + i - i0;
      if (i < i0 || i > i1 || j < j0 || j > j1 || gesehen[n]) continue;
      gesehen[n] = 1;
      const x = s.x + i * FELD, y = s.y + j * FELD;
      if (passt(z, x, y)) stellen.push({ i, j, x, y });
    }
  }
  return stellen;
}

// Die nächste Stelle bei (x, y), die ein Roboter erreicht. frei(p) schließt Stellen aus, zum Beispiel wo schon etwas liegt.
export function freierPlatz(z, x, y, frei = () => true) {
  const ziel = { x, y }, hier = { x, y, radius: ROBOTER }, s = naechsterSpieler(z, ziel);
  bewegeKreis(z, hier, 0, 0);          // an der Wand nur so weit weg wie nötig
  if (!s) return hier;
  for (const rand of [RAND, Infinity]) {
    const stellen = stellenVon(z, s, ziel, rand);
    if (passt(z, hier.x, hier.y) && frei(hier) && stellen.some((p) => abstand(p, hier) < FELD)) return { x: hier.x, y: hier.y };
    let best = null;
    for (const p of stellen) {
      const weit = abstand(p, ziel);
      if ((!best || weit < best.weit) && frei(p)) best = { weit, p };
    }
    // Weit weg heißt: Der Weg dorthin führt außen herum, also noch einmal auf der ganzen Map suchen.
    if (best && (best.weit <= RAND || rand === Infinity)) return { x: best.p.x, y: best.p.y };
  }
  return { x: hier.x, y: hier.y };     // alles voll: lieber übereinander als verloren
}

// Geht eine Tür zu oder fällt etwas darauf, rutscht es an die nächste freie Stelle.
export function haltePlatzFrei(z, dinge, freiFuer) {
  if (z.schritt % PRUEFEN) return;
  for (const d of dinge) {
    if (!imWeg(z, d.x, d.y, ROBOTER - 1)) continue;
    const p = freierPlatz(z, d.x, d.y, freiFuer(d));
    d.x = d.altX = p.x; d.y = d.altY = p.y;
  }
}
