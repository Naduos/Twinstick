// Eine Welt (Map) ist reines JSON:
//   breite, hoehe
//   start           {x, y}: hier erscheinen die Spieler
//   waende          [{x, y, b, h}], x/y = linke obere Ecke, oder eckwand([...]) aus formen.js
//   ausgang         {x, y, radius} oder null
//   gegnerplaetze   [{x, y}]: hier darf ein Gegner erscheinen
import { lebende } from './schaden.js';
import { melde } from './systeme.js';
import { richteKamera } from './kamera.js';

const DICKE = 40;

// Leerer Raum zum Testen, bis der Bereich "level" echte Maps erzeugt.
export function leererRaum(breite = 2560, hoehe = 1440) {
  return {
    breite, hoehe,
    start: { x: breite / 2, y: hoehe / 2 },
    waende: [
      { x: 0, y: 0, b: breite, h: DICKE },
      { x: 0, y: hoehe - DICKE, b: breite, h: DICKE },
      { x: 0, y: DICKE, b: DICKE, h: hoehe - 2 * DICKE },
      { x: breite - DICKE, y: DICKE, b: DICKE, h: hoehe - 2 * DICKE },
    ],
    ausgang: null,
    gegnerplaetze: [],
  };
}

export const startplatz = (z, platz) => ({ x: z.welt.start.x + (platz ? 45 : -45), y: z.welt.start.y });

// Bestellt eine neue Map. Sie gilt ab dem nächsten Schritt, damit nichts mittendrin wechselt.
export function setzeWelt(z, welt) {
  z.naechsteWelt = { ausgang: null, gegnerplaetze: [], ...welt };
}

// Macht der Kern selbst: Map wechseln, aufräumen, Spieler an den Start, 'neueWelt' melden.
export function wechsleWelt(z) {
  if (!z.naechsteWelt) return;
  z.welt = z.naechsteWelt;
  z.naechsteWelt = null;
  z.gegner = [];
  z.geschosse = [];
  for (const s of z.spieler) {
    const p = startplatz(z, s.platz);
    s.x = s.altX = p.x; s.y = s.altY = p.y;
  }
  melde(z, 'neueWelt', {});
  richteKamera(z, true);
}

// Neue Spieler erscheinen beim lebenden Mitspieler, sonst am Start.
export function platzFuerNeuen(z, platz) {
  const anderer = lebende(z.spieler)[0];
  return anderer ? { x: anderer.x, y: anderer.y } : startplatz(z, platz);
}
