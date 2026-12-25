// Die Insektenmutter kämpft, bis ein Fünftel ihrer Leben weg ist: von nahem mit den Klingenarmen, aus der Ferne mit Säure.
import { bewegeKreis, inWand } from '../kern/kollision.js';
import { lebende, neueId, verletze } from '../kern/schaden.js';
import { hinein } from './arena.js';
import { naechster, ton } from './hilfen.js';
import { MUTTER } from './zahlen.js';
import { abstand, drehe, richtung } from './zustand.js';

const { klinge, saeure } = MUTTER;

export const neueMutter = (z) => ({ tut: 'geht', seit: z.schritt, bereitAb: z.schritt + 50, saeureAb: z.schritt + 70 });

function tu(z, m, tut) { m.tut = tut; m.seit = z.schritt; }

function schlage(z, b, g) {
  ton(z, 'klinge', g);
  for (const s of lebende(z.spieler)) {
    const r = richtung(g, s);
    if (abstand(g, s) < klinge.weit + s.radius && r.x * b.blick.x + r.y * b.blick.y > 0.35) verletze(z, s, klinge.schaden, g.id);
  }
}
function spucke(z, b, g) {
  ton(z, 'spucken', g);
  for (let i = 0; i < saeure.anzahl; i++) {
    const ab = (i - (saeure.anzahl - 1) / 2) * 0.24, x = b.blick.x - b.blick.y * ab, y = b.blick.y + b.blick.x * ab, l = Math.sqrt(x * x + y * y);
    b.saeure.push({ id: neueId(z), x: g.x + b.blick.x * 80, y: g.y + b.blick.y * 80, altX: g.x + b.blick.x * 80, altY: g.y + b.blick.y * 80, r: { x: x / l, y: y / l } });
  }
}

export function rechneMutter(z, b, g) {
  const m = b.mutter, ziel = naechster(z, g), seit = z.schritt - m.seit;
  if (!ziel) return;
  const weit = abstand(g, ziel);
  b.blick = drehe(b.blick, richtung(g, ziel, b.blick), m.tut === 'geht' ? 0.09 : 0.03);
  if (m.tut === 'schlaegt') {
    if (seit === klinge.ausholen) schlage(z, b, g);
    if (seit >= klinge.dauer) { tu(z, m, 'geht'); m.bereitAb = z.schritt + klinge.pause; }
  } else if (m.tut === 'spuckt') {
    if (seit === saeure.ausholen) spucke(z, b, g);
    if (seit >= saeure.dauer) { tu(z, m, 'geht'); m.saeureAb = z.schritt + saeure.pause; }
  } else {
    if (weit > 120) bewegeKreis(z, g, b.blick.x * MUTTER.tempo, b.blick.y * MUTTER.tempo);
    if (weit < klinge.weit && z.schritt >= m.bereitAb) tu(z, m, 'schlaegt');
    else if (weit > 220 && z.schritt >= m.saeureAb) tu(z, m, 'spuckt');
  }
  const p = hinein(g, 70);
  g.x = p.x; g.y = p.y;
  for (const s of lebende(z.spieler)) {                // durch sie fährt niemand hindurch
    const zuNah = MUTTER.radius + s.radius - 6 - abstand(s, g), r = richtung(g, s);
    if (zuNah > 0) bewegeKreis(z, s, r.x * Math.min(6, zuNah), r.y * Math.min(6, zuNah));
  }
}

export function rechneSaeure(z, b, g) {
  if (!b.saeure.length) return;
  b.saeure = b.saeure.filter((k) => {
    k.altX = k.x; k.altY = k.y;
    k.x += k.r.x * saeure.tempo; k.y += k.r.y * saeure.tempo;
    const s = lebende(z.spieler).find((o) => abstand(o, k) < o.radius + saeure.radius);
    if (!s && !inWand(z, k.x, k.y, 6)) return true;
    if (s && verletze(z, s, saeure.schaden, g.id)) b.klebt[s.platz] = z.schritt + saeure.klebt;
    ton(z, 'klatsch', k);
    b.spritzer.push({ x: k.x, y: k.y, ab: z.schritt });
    return false;
  });
}
