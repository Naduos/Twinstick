// Beginnt ein neuer Abschnitt, steht kurz groß "Abschnitt 2" über der Levelnummer. Das Biom bleibt eine Überraschung.
import { PIXEL } from '../kern/pixel/bilder.js';
import { maleText } from '../kern/pixel/schrift.js';
import { station } from '../kern/run.js';
import { SICHT_B, SICHT_H } from '../kern/werte.js';

const DAUER = 120, WEG = 20;                               // Schritte, genauso lang wie die Levelnummer aus "level"
const Y = SICHT_H / 2 - 170 - 36 * PIXEL;                  // direkt über der Levelnummer

// Text oder null, wenn gerade nichts zu sehen ist
export function abschnittstext(z) {
  if (!['laeuft', 'offen'].includes(z.phase) || !z.level || !z.welt.aufzuege || z.schritt - z.level.seit >= DAUER) return null;
  const { art, level, abschnitt } = station(z);
  return art === 'level' && level === 1 ? `Abschnitt ${abschnitt}` : null;
}

export function maleAbschnitt(ctx, z) {
  const text = abschnittstext(z);
  if (!text) return;
  ctx.globalAlpha = Math.min(1, (DAUER - (z.schritt - z.level.seit)) / WEG);
  maleText(ctx, text, SICHT_B / 2, Y, 'gelb', 3);
}
