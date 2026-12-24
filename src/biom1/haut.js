// Lebende Haut versperrt den großen Tunnel zum Boss, bis die letzte Beutekammer geschafft ist.
import { melde } from '../kern/systeme.js';

export const AUFGEHEN = 50;            // Schritte, bis sie ganz offen ist

const ausgang = (z) => z.welt.aufzuege.find((a) => a.zweck === 'ausgang');

export function spanneHaut(z) {
  if (z.welt.bauplan.level !== 3) return;
  const { x, y, b, h } = ausgang(z).tuer;
  z.welt.waende = [...z.welt.waende, { x, y, b, h, haut: true }];
}

export function pruefeHaut(z) {
  if (z.biom1.hautAuf !== null || !z.welt.waende.some((w) => w.haut)) return;
  const a = ausgang(z);
  if (z.tuerraeume.some((t) => t.raum === a.raum && t.zustand !== 'frei')) return;
  z.biom1.hautAuf = z.schritt;
  z.welt.waende = z.welt.waende.filter((w) => !w.haut);
  melde(z, 'geraeusch', { name: 'biom1-haut', x: a.tuer.x + a.tuer.b / 2, y: a.tuer.y + a.tuer.h / 2 });
}

// 1 = ganz zu, 0 = offen
export const hautZu = (z) => (z.biom1.hautAuf === null ? 1 : Math.max(0, 1 - (z.schritt - z.biom1.hautAuf) / AUFGEHEN));
