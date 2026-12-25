// Was beim Treffer zusätzlich passiert, in dem Format, das schiesse() im Kern braucht. Gleich für Standardwaffe und Tools.
import { TAKT } from '../kern/werte.js';

const SPLITTERSCHADEN = 0.3;          // Anteil vom Schaden des Schusses, pro Splitter
const BLITZSCHADEN = 0.4;             // Anteil vom Schaden des Schusses, pro Sprung
const FROSTDAUER = 2;                 // Sekunden

// Werte, an denen die Erweiterungen für das Keyword Projektil etwas ändern.
// Jede Waffe und jedes Tool mit Projektil nimmt sie mit ...PROJEKTIL in ihre werte auf, sonst wirken sie dort nicht.
export const PROJEKTIL = {
  schuesse: 1,                        // so viele kurz hintereinander
  salvenschaden: 1,                   // Schaden aller Schüsse einer Salve zusammen, 1.5 = 50 % mehr
  faecher: 0,                         // so viele Schüsse kommen als Fächer dazu
  durchschlag: 0,                     // durch so viele Gegner geht ein Schuss hindurch
  brennen: 0,                         // Schaden pro Sekunde und Stapel, jeder Treffer ist ein Stapel
  feuerkraft: 1,                      // damit wird brennen malgenommen. Was den Schaden erhöht, erhöht auch das hier
  brenndauer: 3,                      // Sekunden
  frost: 0,                           // 0.2 = Getroffene sind 20 % langsamer
  splitter: 0,                        // so viele fliegen beim Treffer weiter
  blitz: 0,                           // auf so viele Gegner springt ein Blitz über
  verfolgen: 0,                       // zielt mit, 2 ist leicht, 8 ist stark
  strahl: 0,                          // ab 1 werden aus den Schüssen Strahlen
  strahlbreite: 12,                   // halbe Breite eines Strahls in Pixeln
};

// Fertiger Feuerschaden pro Sekunde und Stapel
export const feuerschaden = (w) => w.brennen * w.feuerkraft;

export const trefferWerte = (w) => ({
  brennen: w.brennen > 0 ? { schaden: feuerschaden(w), dauer: Math.round(w.brenndauer / TAKT) } : null,
  frost: w.frost > 0 ? { anteil: w.frost, dauer: Math.round(FROSTDAUER / TAKT) } : null,
  splitter: w.splitter > 0 ? { anzahl: w.splitter, anteil: SPLITTERSCHADEN } : null,
  blitz: w.blitz > 0 ? { anzahl: w.blitz, anteil: BLITZSCHADEN } : null,
});
