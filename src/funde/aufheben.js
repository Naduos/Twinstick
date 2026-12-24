// Aufheben: Der Fund geht an das Umbau-Menü in "anzeige", dort wird er eingebaut. Bleibt er übrig, kommt er mit
// "legeFund" an seine alte Stelle zurück.
import { melde } from '../kern/systeme.js';
import { abstand } from './boden.js';

export const REICHWEITE = 75;          // von Mitte zu Mitte, ein Roboter hat den Radius 26

// Der nächste Fund, den dieser Spieler aufheben kann, oder null
export function inReichweite(z, s) {
  let best = null;
  if (s.tot) return null;
  for (const f of z.funde) {
    const d = abstand(f, s);
    if (d <= REICHWEITE && (!best || d < best.d)) best = { d, f };
  }
  return best?.f ?? null;
}

// Einer pro Schritt, danach steht das Spiel still.
export function hebeAuf(z) {
  for (const s of z.spieler) {
    const f = z.neu[s.platz].aufheben && inReichweite(z, s);
    if (!f) continue;
    z.funde = z.funde.filter((a) => a !== f);      // zuerst weg, damit ein getauschtes Tool hier Platz hat
    melde(z, 'umbauen', { spieler: s, gegenstand: f.gegenstand, x: f.x, y: f.y });
    return;
  }
}
