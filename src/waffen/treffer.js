// Was beim Treffer zusätzlich passiert, in dem Format, das schiesse() im Kern braucht. Gleich für Standardwaffe und Tools.
import { TAKT } from '../kern/werte.js';

const SPLITTERSCHADEN = 0.3;          // Anteil vom Schaden des Schusses, pro Splitter
const BLITZSCHADEN = 0.4;             // Anteil vom Schaden des Schusses, pro Sprung
const FROSTDAUER = 2;                 // Sekunden

export const trefferWerte = (w) => ({
  brennen: w.brennen > 0 ? { schaden: w.brennen, dauer: Math.round(w.brenndauer / TAKT) } : null,
  frost: w.frost > 0 ? { anteil: w.frost, dauer: Math.round(FROSTDAUER / TAKT) } : null,
  splitter: w.splitter > 0 ? { anzahl: w.splitter, anteil: SPLITTERSCHADEN } : null,
  blitz: w.blitz > 0 ? { anzahl: w.blitz, anteil: BLITZSCHADEN } : null,
});
