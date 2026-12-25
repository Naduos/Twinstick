// Was beim Treffer zusätzlich passiert, in dem Format, das schiesse() im Kern braucht. Gleich für Standardwaffe und Tools.
import { TAKT } from '../kern/werte.js';
import { verletze } from '../kern/schaden.js';
import { friereEin, springeUeber, zuendeAn } from '../kern/wirkungen.js';

const SPLITTERSCHADEN = 0.4;          // Anteil vom Schaden des Schusses, pro Splitter
const BLITZSCHADEN = 0.4;             // Anteil vom Schaden des Treffers, pro Sprung
const FROSTDAUER = 2;                 // Sekunden
const BOMBENSCHADEN = 0.25;           // Anteil vom Schaden der Explosion, pro kleiner Bombe

// Werte, an denen die Erweiterungen für das Keyword Schaden etwas ändern, dazu der Wert schaden selbst.
// Jede Waffe und jedes Tool mit Schaden nimmt sie mit ...SCHADEN in ihre werte auf, sonst wirken sie dort nicht.
export const SCHADEN = {
  brennen: 0,                         // 0.6 = das Feuer macht zusammen 60 % vom Schaden des Treffers, jeder Treffer ist ein Stapel
  brenndauer: 3,                      // Sekunden, auf die sich das verteilt
  frost: 0,                           // 0.2 = Getroffene sind 20 % langsamer
  blitz: 0,                           // auf so viele Gegner springt ein Blitz über
};

// Dasselbe für das Keyword Fläche: ...FLAECHE
export const FLAECHE = {
  gedraenge: 0,                       // 0.15 = 15 % mehr Schaden für jeden weiteren, der gleichzeitig getroffen wird
};

// Dasselbe für das Keyword Explosion: ...EXPLOSION
export const EXPLOSION = {
  beben: [],                          // für jedes Nachbeben der Anteil vom Schaden
  bomben: 0,                          // so viele kleine Bomben fliegen beim Knall heraus
  implosion: 0,                       // 0.4 = zieht Getroffene 40 % des Wegs zur Mitte
  schmelze: 0,                        // Kernschmelze: ab 1 bleibt statt der Explosion eine Fläche liegen
  schmelzdauer: 3,                    // so viele Sekunden
  nachladen: 0,                       // so viele Sekunden länger für jeden besiegten Gegner
};

// Werte, an denen die Erweiterungen für das Keyword Projektil etwas ändern.
// Jede Waffe und jedes Tool mit Projektil nimmt sie mit ...PROJEKTIL in ihre werte auf, sonst wirken sie dort nicht.
// Explosion und Fläche sind gleich dabei, denn Explosiv und Strahl bringen diese Keywords mit.
export const PROJEKTIL = {
  schuesse: 1,                        // so viele kurz hintereinander
  salvenschaden: 1,                   // Schaden aller Schüsse einer Salve zusammen, 1.5 = 50 % mehr
  faecher: 0,                         // so viele Schüsse kommen als Fächer dazu
  durchschlag: 0,                     // durch so viele Gegner geht ein Schuss hindurch
  splitter: 0,                        // so viele fliegen beim Treffer weiter
  verfolgen: 0,                       // zielt mit, 2 ist leicht, 8 ist stark
  strahl: 0,                          // ab 1 werden aus den Schüssen Strahlen
  strahlbreite: 12,                   // halbe Breite eines Strahls in Pixeln
  knall: 0,                           // Explosiv: Anteil vom Schaden, den jeder Aufprall als Explosion macht
  knallradius: 80,
  spiegeln: 0,                        // 0.6 = alles fliegt auch nach hinten, mit 60 % Schaden
  ...FLAECHE, ...EXPLOSION,
};

export const trefferWerte = (w) => ({
  brennen: w.brennen > 0 ? { anteil: w.brennen, dauer: Math.round(w.brenndauer / TAKT) } : null,
  frost: w.frost > 0 ? { anteil: w.frost, dauer: Math.round(FROSTDAUER / TAKT) } : null,
  splitter: w.splitter > 0 ? { anzahl: w.splitter, anteil: SPLITTERSCHADEN } : null,
  blitz: w.blitz > 0 ? { anzahl: w.blitz, anteil: BLITZSCHADEN } : null,
});

const grundradius = (r) => (r ? { grundradius: r } : {});

// Die Explosion eines Geschosses, oder null. schaden: was der Schuss macht, radius: nur wenn er schon ohne Explosiv explodiert
// durch, grundradius und ohne sind nur für die Statistik, siehe kern/herkunft.js.
export function explosionVon(w, schaden, radius = null) {
  const knall = w.knall > 0 ? { radius: w.knallradius, schaden: schaden * w.knall, durch: 'explosiv', ...grundradius(w.ohne?.knallradius) } : null;
  const erste = radius ? { radius, schaden, ...grundradius(w.ohne?.explosionsradius) } : knall;
  return erste && {
    ...erste, dazu: radius ? knall : null, gedraenge: w.gedraenge, zieht: w.implosion, beben: w.beben,
    bomben: w.bomben > 0 ? { anzahl: w.bomben, anteil: BOMBENSCHADEN } : null,
    ...(w.schmelze > 0 && { flaeche: {
      dauer: Math.round(w.schmelzdauer / TAKT), nachladen: Math.round(w.nachladen / TAKT), ohne: Math.round((w.ohne?.schmelzdauer ?? w.schmelzdauer) / TAKT),
    } }),
  };
}

// Ein Treffer ohne Geschoss, zum Beispiel beim Rammen: Schaden, Feuer, Frost und Kettenblitz an einem Gegner.
// woher: Herkunft für die Statistik, w.woher nach verbrauche(...). wirkung: trefferWerte(...). Für Geschosse und Explosionen macht das der Kern.
export function triffGegner(z, ziel, schaden, { brennen, frost, blitz }, von, woher) {
  verletze(z, ziel, schaden, von, woher);
  if (frost) friereEin(z, ziel, frost);
  if (brennen) zuendeAn(z, ziel, brennen, von, 1, schaden, woher);
  if (blitz) springeUeber(z, { x: ziel.x, y: ziel.y }, { ziele: z.gegner, anzahl: blitz.anzahl, schaden: schaden * blitz.anteil, von, ohne: [ziel.id], brennen, frost, woher });
}
