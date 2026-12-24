// Werkzeugkisten: rot und leuchtend, damit man sie von normalen Kisten unterscheidet.
// Zerschießt man eine, liegt Heilung da. Normale Kisten sind leer.
import { HAELT } from '../kern/einrichtung.js';
import { einrichtungsbild } from '../kern/einrichtungsbild.js';
import { neueId } from '../kern/schaden.js';
import { waehle, zufallGanz } from '../kern/zufall.js';
import { abstand } from './boden.js';
import { erreichbar, raeumeOhneStart } from './heilung.js';

export const WERKZEUGKISTEN = 2;       // pro Level, jede in einem anderen Raum
const B = 60, H = 42, ABSEITS = 110;   // ABSEITS: Abstand zu Heilung und wartenden Gegnern

export const werkzeugkiste = (z, x, y) => ({
  art: 'werkzeugkiste', x, y, b: B, h: H, hoch: true, haelt: 'leicht',
  id: neueId(z), schuesse: HAELT.leicht, rest: HAELT.leicht, getroffenAm: null, knalltAb: null,
});

// Nur wo rundherum alles frei ist. So versperrt eine Kiste nie den Weg.
function stellenMitPlatz(z, r) {
  const stellen = erreichbar(z, r), da = new Set(stellen.map((p) => `${p.i},${p.j}`));
  const ringsum = (p) => { for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (!da.has(`${p.i + a},${p.j + b}`)) return false; return true; };
  const stoert = [...z.heilungen, ...z.gegner, ...(z.welt.foerderbaender ?? [])];
  return stellen.filter((p) => ringsum(p) && stoert.every((o) => abstand(o, p) >= ABSEITS));
}

export function verteileWerkzeugkisten(z) {
  const tuerraeume = new Set((z.tuerraeume ?? z.welt.tuerraeume ?? []).map((t) => t.raum));   // dort tauchen Gegner auf
  const raeume = raeumeOhneStart(z).filter((r) => !tuerraeume.has(r.id)), neu = [];
  while (neu.length < WERKZEUGKISTEN && raeume.length) {
    const [r] = raeume.splice(zufallGanz(z.zufall, 0, raeume.length - 1), 1), stellen = stellenMitPlatz(z, r);
    if (!stellen.length) continue;
    const { x, y } = waehle(z.zufall, stellen);
    neu.push(werkzeugkiste(z, x, y));
  }
  z.einrichtung = [...z.einrichtung, ...neu];
}

einrichtungsbild('werkzeugkiste', { b: 24, h: 20, teile: () => [
  { form: 'kasten', y: -7, b: 10, h: 3, ecke: 1, farbe: 'metall', ton: 4 },              // Griff
  { form: 'kasten', y: 1, b: 20, h: 13, ecke: 1.5, farbe: 'rot', ton: 3 },
  { form: 'kasten', y: -2.5, b: 20, h: 1, farbe: 'rot', ton: 1, flach: true },           // Deckelkante
  { form: 'kasten', x: -7, y: -2.5, b: 2, h: 3, farbe: 'metall', ton: 5, flach: true },  // Verschlüsse
  { form: 'kasten', x: 7, y: -2.5, b: 2, h: 3, farbe: 'metall', ton: 5, flach: true },
  { form: 'linie', x: -3, y: 3, x2: 3, y2: 3, dick: 2, farbe: 'metall', ton: 5, flach: true },     // Aufdruck: Schraubenschlüssel
  { form: 'kreis', x: -4, y: 3, r: 2.4, farbe: 'metall', ton: 5, flach: true },
  { form: 'kreis', x: 4, y: 3, r: 2.4, farbe: 'metall', ton: 5, flach: true },
  { form: 'kasten', x: -5.6, y: 3, b: 2.4, h: 1.6, farbe: 'rot', ton: 3, flach: true },
  { form: 'kasten', x: 5.6, y: 3, b: 2.4, h: 1.6, farbe: 'rot', ton: 3, flach: true },
], licht: { farbe: 'mint', radius: 26 } });
