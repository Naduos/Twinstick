// Der Störbot: Die Zentrale wirft ihn aus, er flieht vor den Spielern. Solange er stört, ist die Steuerung beider vertauscht.
//   ab       Schritt, in dem er ausgeworfen wurde
//   nach     dort landet er
//   blick    Fahrtrichtung
import { bewegeKreis, imWeg } from '../kern/kollision.js';
import { ellipse } from '../kern/formen.js';
import { lebende, neuerGegner } from '../kern/schaden.js';
import { TAKT } from '../kern/werte.js';
import { MITTE } from './halle.js';

export const STOERBOT_LEBEN = 150;
export const FLUG = 40, STOERT_AB = 60;       // Schritte bis zur Landung, und bis seine Strahlen die Roboter erreichen
const TEMPO = 230, WEIT = 300, RADIUS = 22;
const DENKT = 10;                             // alle so viele Schritte sucht er eine neue Richtung

const RICHTUNGEN = ellipse(0, 0, 1, 1, 4);
const abstand = (a, b) => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
const naechster = (da, p) => Math.min(700, ...da.map((s) => abstand(s, p)));

export function rufeStoerbot(z, da) {
  // Er landet möglichst weit weg von den Spielern
  const plaetze = RICHTUNGEN.map((r) => ({ x: MITTE.x + r.x * WEIT, y: MITTE.y + r.y * WEIT })).filter((p) => !imWeg(z, p.x, p.y, RADIUS + 10));
  const nach = plaetze.reduce((a, b) => (naechster(da, b) > naechster(da, a) ? b : a));
  const d = abstand(nach, MITTE);
  neuerGegner(z, {
    art: 'stoerbot', x: MITTE.x, y: MITTE.y, radius: RADIUS, leben: STOERBOT_LEBEN, ab: z.schritt, nach,
    blick: { x: (nach.x - MITTE.x) / d, y: (nach.y - MITTE.y) / d }, schonBis: z.schritt + FLUG,
  });
}

export const stoerbots = (z) => z.gegner.filter((g) => g.art === 'stoerbot' && !g.tot);
export const stoerende = (z) => stoerbots(z).filter((g) => z.schritt >= g.ab + STOERT_AB);

// Er fährt dorthin, wo die Spieler weit weg sind und er nicht in der Ecke landet.
function suche(z, g, da) {
  let best = null;
  for (const r of RICHTUNGEN) {
    const p = { x: g.x + r.x * 110, y: g.y + r.y * 110 };
    if (imWeg(z, p.x, p.y, g.radius) || imWeg(z, g.x + r.x * 45, g.y + r.y * 45, g.radius)) continue;
    const wert = naechster(da, p) - 0.12 * abstand(p, MITTE) + 40 * (r.x * g.blick.x + r.y * g.blick.y);
    if (!best || wert > best.wert) best = { wert, r };
  }
  if (best) g.blick = { x: best.r.x, y: best.r.y };
}

export function rechneStoerbots(z) {
  const da = lebende(z.spieler);
  for (const g of stoerbots(z)) {
    const seit = z.schritt - g.ab;
    if (seit <= FLUG) {
      const t = seit / FLUG;
      g.x = MITTE.x + (g.nach.x - MITTE.x) * t; g.y = MITTE.y + (g.nach.y - MITTE.y) * t;
      continue;
    }
    if (!da.length) continue;
    if ((z.schritt + g.id) % DENKT === 0) suche(z, g, da);
    bewegeKreis(z, g, g.blick.x * TEMPO * TAKT, g.blick.y * TEMPO * TAKT);
  }
  const b = z.zentrale;
  if (!b) return;
  const jetzt = stoerende(z).length > 0, lief = b.stoerungAb !== null && b.stoerungBis === null;
  if (jetzt && !lief) { b.stoerungAb = z.schritt; b.stoerungBis = null; }
  if (!jetzt && lief) b.stoerungBis = z.schritt;
}
