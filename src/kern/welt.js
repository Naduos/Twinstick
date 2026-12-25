// Eine Welt (Map) ist reines JSON:
//   breite, hoehe
//   start           {x, y}: hier erscheinen die Spieler nebeneinander
//   startplaetze    [{x, y}, {x, y}] oder null: eigener Platz für Spieler 1 und 2, beide müssen auf einen Bildschirm passen
//   waende          [{x, y, b, h}], x/y = linke obere Ecke, oder eckwand([...]) aus formen.js
//   ausgang         {x, y, radius} oder null
//   gegnerplaetze   [{x, y}]: hier darf ein Gegner erscheinen
//   boss            Name des Bosses, setzt neueArena(...) aus bosse.js selbst
//   bildrand        {x, y, b, h}: weiter fährt die Kamera nicht. Ohne Angabe gilt die ganze Welt. Darf sich im Spiel ändern
//   einrichtung     [...]: feste, zerstörbare und explosive Dinge, siehe einrichtung.js
import { stelleEinrichtungAuf } from './einrichtung.js';
import { lebende } from './schaden.js';
import { melde } from './systeme.js';
import { stelleBossAuf } from './bosse.js';
import { geheWeiter } from './run.js';
import { richteKamera } from './kamera.js';
import { keineKarte } from './lauf.js';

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

export function startplatz(z, platz) {
  const { start, startplaetze } = z.welt;
  if (startplaetze) return { x: startplaetze[platz].x, y: startplaetze[platz].y };
  return { x: start.x + (platz ? 45 : -45), y: start.y };
}

// Bestellt eine neue Map. Sie gilt ab dem nächsten Schritt, damit nichts mittendrin wechselt.
export function setzeWelt(z, welt) {
  z.naechsteWelt = { ausgang: null, gegnerplaetze: [], startplaetze: null, einrichtung: [], ...welt };
}

// Macht der Kern selbst: Map wechseln, aufräumen, Spieler an den Start, 'neueWelt' melden.
export function wechsleWelt(z) {
  if (!z.naechsteWelt) return;
  z.welt = z.naechsteWelt;
  z.naechsteWelt = null;
  z.karte = keineKarte();
  geheWeiter(z);
  z.gegner = [];
  z.geschosse = [];
  z.treffgruppen = [];
  z.blitze = [];
  z.folgeknalle = [];
  z.flaechen = [];
  z.strahlen = [];
  stelleEinrichtungAuf(z);
  for (const s of z.spieler) {
    const p = startplatz(z, s.platz);
    s.x = s.altX = p.x; s.y = s.altY = p.y;
  }
  z.boss = null;
  melde(z, 'neueWelt', {});
  stelleBossAuf(z);
  richteKamera(z, [], true);
}

// Neue Spieler erscheinen beim lebenden Mitspieler, sonst am Start.
export function platzFuerNeuen(z, platz) {
  const anderer = lebende(z.spieler)[0];
  return anderer ? { x: anderer.x, y: anderer.y } : startplatz(z, platz);
}
