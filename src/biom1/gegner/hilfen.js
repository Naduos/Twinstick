// Was mehrere Gegner dieses Bioms brauchen. Kein sin und cos in den Regeln, sonst laufen online zwei Rechner auseinander.
import { explosionsschaden, wandDazwischen } from '../../kern/einrichtung.js';
import { verletze } from '../../kern/schaden.js';
import { aufBildschirm, fahre } from '../../kern/gegner/verhalten.js';
import { richtung, wegFrei } from '../../kern/gegner/wegsuche.js';

export const INNEN = 40;               // so weit bleiben Schützen vom Bildschirmrand weg, sonst verschwinden ihre Schüsse
const VORAUS = 50;
const SEITEN = [[1, 0], [0.7, 0.7], [0.7, -0.7], [0, 1], [0, -1]];

// Weicht vor dem Ziel zurück, notfalls zur Seite
export function weiche(z, g, ziel, tempo = g.tempo) {
  const r = richtung(ziel, g);
  for (const [vor, quer] of SEITEN) {
    const weg = { x: r.x * vor - r.y * quer, y: r.y * vor + r.x * quer }, dort = { x: g.x + weg.x * VORAUS, y: g.y + weg.y * VORAUS };
    if (!aufBildschirm(z, dort, INNEN) || !wegFrei(z, g, dort, g.radius)) continue;
    fahre(z, g, weg, tempo);
    return;
  }
}

export function normiert(x, y) {
  const l = Math.sqrt(x * x + y * y);
  return l ? { x: x / l, y: y / l } : { x: 1, y: 0 };
}

// Dreht eine Richtung ein Stück zu einer anderen hin, anteil 0 bis 1
export const lenke = (von, nach, anteil) => normiert(von.x + (nach.x - von.x) * anteil, von.y + (nach.y - von.y) * anteil);

// Dreht um einen kleinen Winkel, etwa so groß wie w im Bogenmaß
export const drehe = (r, w) => normiert(r.x - r.y * w, r.y + r.x * w);

// Wo ein Spieler in so vielen Schritten ist, wenn er weiterfährt wie jetzt
export const vorhalt = (s, schritte) => ({ x: s.x + (s.x - s.altX) * schritte, y: s.y + (s.y - s.altY) * schritte });

export function abstandZurStrecke(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2)) : 0;
  return Math.sqrt((p.x - a.x - t * dx) ** 2 + (p.y - a.y - t * dy) ** 2);
}

// Alle Spieler an einer Linie, zum Beispiel an einem Kabel. Hinter einer Wand ist man sicher.
export function trifftLinie(z, spieler, a, b, dick, schaden, von) {
  for (const s of spieler) if (abstandZurStrecke(s, a, b) < s.radius + dick && !wandDazwischen(z, a, s)) verletze(z, s, schaden, von);
}

// Wie eine Explosion, aber Gegner nehmen keinen Schaden. Zerstörbare Einrichtung geht kaputt.
export const wuchtschaden = (z, e) => explosionsschaden(z, { ...e, mal: (o) => (o.team === 'gegner' ? 0 : 1) });
