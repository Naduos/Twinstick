// Was für Waffen und Tools gilt, während die Zeit steht, siehe kern/zeitstopp.js.
// Sie laden und schießen weiter, die Schüsse hängen in der Luft. Ringe beginnen erst danach zu laufen.
// Treffer ohne Geschoss werden in s.nachher aufgehoben und zählen dann alle auf einmal:
//   { art: 'treffer', ziel, schaden, wirkung, woher }    ziel: id des Gegners
//   { art: 'sprung', ort, angaben }               Kettenblitz, wie bei springeUeber(), ohne ziele
//   { art: 'ding', ding, zaehltAls }              Einrichtung, ding: ihre id
//   { art: 'klang', name, x, y }
import { beschaedige } from '../../kern/einrichtung.js';
import { ladeImStopp } from '../../kern/ladungen.js';
import { melde } from '../../kern/systeme.js';
import { springeUeber } from '../../kern/wirkungen.js';
import { rueckeVor, zeitSteht } from '../../kern/zeitstopp.js';
import { triffGegner } from '../treffer.js';
import { SCHULTERN } from './schulter.js';

const MACH = {
  treffer(z, s, { ziel, schaden, wirkung, woher }) {
    const g = z.gegner.find((o) => o.id === ziel);
    if (g && !g.tot) triffGegner(z, g, schaden, wirkung, s.id, woher);
  },
  sprung(z, s, { ort, angaben }) { springeUeber(z, ort, { ...angaben, ziele: z.gegner, von: s.id }); },
  ding(z, s, { ding, zaehltAls }) {
    const d = z.einrichtung.find((o) => o.id === ding);
    if (d?.rest > 0) beschaedige(z, d, { team: 'spieler', zaehltAls, von: s.id });
  },
  klang(z, s, { name, x, y }) { melde(z, 'geraeusch', { name, x, y, wer: s.id }); },
};

// Sofort, oder sobald die Zeit wieder läuft
function mache(z, s, was) {
  if (zeitSteht(z)) s.nachher.push(was); else MACH[was.art](z, s, was);
}
export const triff = (z, s, g, schaden, wirkung, woher) => mache(z, s, { art: 'treffer', ziel: g.id, schaden, wirkung, woher });
export const blitze = (z, s, ort, angaben) => mache(z, s, { art: 'sprung', ort, angaben });
export const zerstoere = (z, s, d, zaehltAls) => mache(z, s, { art: 'ding', ding: d.id, zaehltAls });
export const klinge = (z, s, name) => mache(z, s, { art: 'klang', name, x: s.x, y: s.y });

export function holeNach(z, s) {
  if (zeitSteht(z) || !s.nachher.length) return;
  const alle = s.nachher;
  s.nachher = [];
  for (const was of alle) MACH[was.art](z, s, was);
}

// Einmal pro Schritt, vor allem anderen: Für Waffen und Tools vergeht die Zeit, obwohl z.schritt steht.
export function rueckeAllesVor(z, s) {
  for (const f of [s.feuer, s.drohnenfeuer]) rueckeVor(f, 'bereitAb', 'zuletzt', 'spartAb', 'naechster');
  for (const slot of SCHULTERN) {
    const g = s.slots[slot];
    if (g && g.sorte !== 'zeitstopp') ladeImStopp(g);
  }
  for (const n of s.nachschub) rueckeVor(n, 'ab');
  for (const f of s.sprintspur) rueckeVor(f, 'ab');
  for (const f of Object.values(s.flammen)) rueckeVor(f, 'ab', 'bis', 'laengstens');
  rueckeVor(s.panzer, 'getroffenAm');
}
