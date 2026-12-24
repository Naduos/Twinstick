// Leben und Schaden für alles, was getroffen werden kann.
// Ein Ziel braucht: { id, team: 'spieler' | 'gegner', leben, maxLeben, tot }
import { melde } from './systeme.js';
import { SCHONZEIT } from './werte.js';

export const neueId = (z) => z.naechsteId++;

// Zieht Leben ab. Gibt true zurück, wenn der Treffer gezählt hat.
// von: id des Angreifers (oder null)
// Meldet 'getroffen' und beim letzten Treffer zusätzlich 'gestorben'.
export function verletze(z, ziel, menge, von = null) {
  if (ziel.tot || menge <= 0 || z.schritt < (ziel.schonBis ?? 0)) return false;
  ziel.leben = Math.max(0, ziel.leben - menge);
  if (ziel.team === 'spieler') ziel.schonBis = z.schritt + SCHONZEIT;
  melde(z, 'getroffen', { ziel, menge, von });
  if (ziel.leben === 0) {
    ziel.tot = true;
    melde(z, 'gestorben', { ziel, von });
  }
  return true;
}

// Fügt einen Gegner in z.gegner ein. art sagt, welcher Bereich ihn steuert und malt.
// Tote Gegner nimmt der Kern am Ende des Schritts selbst heraus.
export function neuerGegner(z, { art, x, y, radius, leben, ...eigenes }) {
  const g = { ...eigenes, id: neueId(z), team: 'gegner', art, x, y, altX: x, altY: y, radius, leben, maxLeben: leben, tot: false };
  z.gegner.push(g);
  return g;
}

export const lebende = (liste) => liste.filter((o) => !o.tot);
