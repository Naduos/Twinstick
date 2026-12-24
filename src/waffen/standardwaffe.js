// Die Standardwaffe: ein Gegenstand im Slot "standardwaffe", schießt in Zielrichtung, solange der Stick ausgelenkt ist.
import { FARBEN, TAKT } from '../kern/werte.js';
import { beschreibung, gegenstand, neuerGegenstand, werteVon } from '../kern/gegenstaende.js';
import { station } from '../kern/run.js';
import { zufall } from '../kern/zufall.js';
import { schiesseFaecher } from './faecher.js';
import { aussehenVon } from './schussbild.js';
import { trefferWerte } from './treffer.js';

export const MUENDUNG = 38;           // Abstand vom Mittelpunkt des Roboters bis zum Rohrende
const PLAETZE_AM_ANFANG = 3;          // mit jedem neuen Abschnitt kommt einer dazu
const SALVENABSTAND = 4;              // Schritte zwischen den Schüssen eines Doppelschusses

gegenstand('standardwaffe', {
  name: 'Standardwaffe',
  art: 'standardwaffe',
  keywords: ['projektil', 'schaden', 'cooldown'],
  werte: {
    schaden: 10,
    schussrate: 3,                    // Schüsse (oder Salven) pro Sekunde
    tempo: 900,                       // Pixel pro Sekunde
    streuung: 0.04,                   // seitliche Abweichung, etwa 2 Grad nach links oder rechts
    schuesse: 1,                      // so viele kurz hintereinander
    salvenschaden: 1,                 // Schaden aller Schüsse einer Salve zusammen, 1.5 = 50 % mehr
    faecher: 0,                       // so viele Schüsse kommen als Fächer dazu
    durchschlag: 0,                   // durch so viele Gegner geht ein Schuss hindurch
    brennen: 0,                       // Schaden pro Sekunde
    brenndauer: 3,                    // Sekunden
    frost: 0,                         // 0.2 = Getroffene sind 20 % langsamer
    splitter: 0,                      // so viele fliegen beim Treffer weiter
    blitz: 0,                         // auf so viele Gegner springt ein Blitz über
    verfolgen: 2,                     // zielt von sich aus leicht mit, wie ein häufiger Zielsucher; 8 ist stark
  },
  // Rückstoß: So viele Bildpunkte steckt das Rohr gerade weiter hinten.
  animation(z, s) {
    const alter = s.feuer.zuletzt === null ? Infinity : z.schritt - s.feuer.zuletzt;
    return alter < 3 ? 2 : alter < 6 ? 1 : 0;
  },
  teile: () => [
    { form: 'kasten', x: -4, y: 0, b: 7, h: 8, ecke: 1, farbe: 'metall', ton: 2, rost: 0.2 },
    { form: 'kasten', x: 3, y: 0, b: 11, h: 3.4, farbe: 'metall', ton: 3 },
    { form: 'kasten', x: 8, y: 0, b: 2.6, h: 5, farbe: 'metall', ton: 2 },
    { form: 'kasten', x: -4, y: 0, b: 3, h: 2, farbe: 'gelb', ton: 4, flach: true },
  ],
});

const plaetzeJetzt = (z) => PLAETZE_AM_ANFANG + station(z).abschnitt - 1;

export const neueStandardwaffe = (z) => ({ ...neuerGegenstand(z, 'standardwaffe'), plaetze: plaetzeJetzt(z) });

// Bei jeder neuen Map: Im neuen Abschnitt hat die Waffe einen Platz mehr. Was drinsteckt, bleibt.
export function erweiterePlaetze(z) {
  for (const { slots: { standardwaffe } } of z.spieler) if (standardwaffe) standardwaffe.plaetze = plaetzeJetzt(z);
}

// Was die Waffe gerade tut. Steht beim Spieler, nicht am Gegenstand.
// bereitAb: nächste Salve, zuletzt: letzter Schuss, rest: so viele Schüsse der Salve fehlen noch
export const neuesFeuer = () => ({ bereitAb: null, zuletzt: null, rest: 0, naechster: 0, abstand: 0, richtung: null });

// Fertige Werte in dem Format, das schiesse() im Kern braucht.
export function geschossWerte(w) {
  return {
    schaden: (w.schaden * w.salvenschaden) / w.schuesse, tempo: w.tempo,
    durchschlag: w.durchschlag, verfolgen: w.verfolgen, ...trefferWerte(w),
  };
}

function gibSchussAb(z, s, w, waffe) {
  const { richtung } = s.feuer;
  schiesseFaecher(z, w, {
    ...geschossWerte(w),
    x: s.x + richtung.x * MUENDUNG, y: s.y + richtung.y * MUENDUNG, richtung,
    team: 'spieler', farbe: FARBEN[s.platz], von: s.id, aussehen: aussehenVon(waffe),
  }, { vonSelbst: beschreibung(waffe).werte.verfolgen });
  s.feuer.zuletzt = z.schritt;
}

function beginneSalve(z, s, w) {
  const f = s.feuer, pause = 1 / (w.schussrate * TAKT);
  // Bruchteile bleiben erhalten, damit jede Schussrate genau stimmt.
  const start = f.bereitAb !== null && z.schritt - f.bereitAb < 1 ? f.bereitAb : z.schritt;
  f.bereitAb = start + pause;
  f.rest = w.schuesse;
  f.naechster = start;
  f.abstand = Math.min(SALVENABSTAND, pause / w.schuesse);
  const ab = (zufall(z.zufall) * 2 - 1) * w.streuung;
  const x = s.ziel.x - s.ziel.y * ab, y = s.ziel.y + s.ziel.x * ab, l = Math.sqrt(x * x + y * y);
  f.richtung = { x: x / l, y: y / l };        // gilt für die ganze Salve, so liegt sie auf einer Linie
}

// Schießt automatisch weiter, solange "feuern" an ist (rechter Stick ausgelenkt oder linke Maustaste).
// Eine angefangene Salve wird noch fertig geschossen.
export function feuereStandardwaffe(z, s, feuern) {
  const f = s.feuer, waffe = s.slots.standardwaffe;
  if (!waffe) { f.rest = 0; return; }
  const neu = feuern && (f.bereitAb === null || z.schritt >= f.bereitAb);
  if (!neu && !f.rest) return;
  const w = werteVon(waffe);
  const schiesseFaellige = () => {
    while (f.rest > 0 && z.schritt >= f.naechster) {
      gibSchussAb(z, s, w, waffe);
      f.rest--;
      f.naechster += f.abstand;
    }
  };
  schiesseFaellige();
  if (neu) { beginneSalve(z, s, w); schiesseFaellige(); }
}
