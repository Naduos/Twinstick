// Verteilt Plätze für Gegner: 2 bis 5 pro Raum, je nach Größe.
import { zufall } from '../kern/zufall.js';
import { inWand } from '../kern/kollision.js';

const PLATZ = 40;               // so viel Luft bis zur Wand
const UNTEREINANDER = 110;
const ZUM_AUFZUG = 420;         // direkt vor dem Startaufzug steht niemand

const weitGenug = (a, b, d) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 >= d * d;

export function verteileGegner(q, welt) {
  const plaetze = [];
  for (const r of welt.raeume) {
    const anzahl = 2 + Math.min(3, Math.floor((r.flaeche - 460000) / 350000));
    const hier = [];
    for (let versuch = 0; versuch < 200 && hier.length < anzahl; versuch++) {
      const p = { x: Math.round(r.x + zufall(q) * r.b), y: Math.round(r.y + zufall(q) * r.h) };
      if (inWand({ welt }, p.x, p.y, PLATZ) || !weitGenug(p, welt.start, ZUM_AUFZUG)) continue;
      if (hier.every((g) => weitGenug(g, p, UNTEREINANDER))) hier.push({ ...p, raum: r.id });
    }
    plaetze.push(...hier);
  }
  return plaetze;
}
