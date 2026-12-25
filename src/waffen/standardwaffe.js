// Die Standardwaffe: ein Gegenstand im Slot "standardwaffe", schießt in Zielrichtung, solange der Stick ausgelenkt ist.
import { FARBEN, TAKT } from '../kern/werte.js';
import { beschreibung, gegenstand, neuerGegenstand, werteVon } from '../kern/gegenstaende.js';
import { naechsteStation, station } from '../kern/run.js';
import { zufall } from '../kern/zufall.js';
import { schiesseFaecher } from './faecher.js';
import { herkunftVon } from './herkunft.js';
import { aussehenVon } from './schussbild.js';
import { laeuftAn, mitTank } from './tools/tankmode.js';
import { PROJEKTIL, SCHADEN, explosionVon, trefferWerte } from './treffer.js';

export const MUENDUNG = 38;           // Abstand vom Mittelpunkt des Roboters bis zum Rohrende
const PLAETZE_AM_ANFANG = 3;          // mit jedem besiegten Boss kommt einer dazu, vor dem Endboss nicht mehr
const SALVENABSTAND = 4;              // Schritte zwischen den Schüssen eines Doppelschusses
const SPARTEMPO = 3;                  // angesparte Schüsse kommen so viel schneller
const STRAHLABSTAND = 7;              // bei Strahlen mehr, sonst sehen zwei auf derselben Linie wie einer aus

gegenstand('standardwaffe', {
  name: 'Standardwaffe',
  art: 'standardwaffe',
  keywords: ['projektil', 'schaden', 'cooldown'],
  werte: {
    schaden: 10,
    schussrate: 3,                    // Schüsse (oder Salven) pro Sekunde
    tempo: 900,                       // Pixel pro Sekunde
    streuung: 0.04,                   // seitliche Abweichung, etwa 2 Grad nach links oder rechts
    ...SCHADEN,
    ...PROJEKTIL,
    strahlbreite: 9,
    vorrat: 0,                        // Ladung: so viele Schüsse spart sie in Feuerpausen an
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

const plaetzeBei = ({ abschnitt }) => PLAETZE_AM_ANFANG + abschnitt - 1;
const plaetzeJetzt = (z) => plaetzeBei(station(z));

export const neueStandardwaffe = (z) => ({ ...neuerGegenstand(z, 'standardwaffe'), plaetze: plaetzeJetzt(z) });

// Bei jeder neuen Map: So viele Plätze, wie zum Abschnitt gehören. Was drinsteckt, bleibt.
export function erweiterePlaetze(z) {
  for (const { slots: { standardwaffe } } of z.spieler) if (standardwaffe) standardwaffe.plaetze = plaetzeJetzt(z);
}

// Ist ein Boss besiegt, gibt es den Platz des nächsten Abschnitts sofort, damit seine Funde gleich hineinpassen.
// Mehr Plätze aus dem Entwicklermenü bleiben.
export function gibPlatzNachBoss(z) {
  const naechste = naechsteStation(z);
  if (!naechste) return;
  for (const { slots: { standardwaffe: w } } of z.spieler) if (w) w.plaetze = Math.max(w.plaetze, plaetzeBei(naechste));
}

// Was die Waffe gerade tut. Steht beim Spieler, nicht am Gegenstand.
// gespart: angesparte Schüsse, spartAb: dann kommt der nächste dazu
// bereitAb: nächste Salve, zuletzt: letzter Schuss, rest: so viele Schüsse der Salve fehlen noch
// woher, ohne, uhr: für die Statistik, siehe herkunft.js
export const neuesFeuer = () => ({ bereitAb: null, zuletzt: null, rest: 0, naechster: 0, abstand: 0, richtung: null, gespart: 0, spartAb: null });

// Fertige Werte in dem Format, das schiesse() im Kern braucht.
export function geschossWerte(w) {
  const schaden = (w.schaden * w.salvenschaden) / w.schuesse;
  return {
    schaden, tempo: w.tempo, explosion: explosionVon(w, schaden), gedraenge: w.gedraenge,
    durchschlag: w.durchschlag, verfolgen: w.verfolgen, ...trefferWerte(w),
  };
}

// Alles, was mit der Standardwaffe schießt, ist ein Schütze: der Roboter oder seine Drohne.
// als, rate: nur bei der Drohne, siehe herkunft.js
// { f: Feuer wie bei neuesFeuer(), waffe, w: fertige Werte, x, y, ziel: Richtung, rohr: Abstand bis zum Rohrende }
function gibSchussAb(z, s, { f, waffe, w: werte, x, y, rohr }) {
  const { richtung, woher, ohne } = f, w = { ...werte, ohne };
  schiesseFaecher(z, w, {
    ...geschossWerte(w),
    x: x + richtung.x * rohr, y: y + richtung.y * rohr, richtung,
    team: 'spieler', farbe: FARBEN[s.platz], von: s.id, aussehen: aussehenVon(waffe), woher,
  }, { vonSelbst: beschreibung(waffe).werte.verfolgen, um: { x, y, ziel: richtung } });
  f.zuletzt = z.schritt;
}

function beginneSalve(z, { f, w, ziel, waffe, als, rate }) {
  Object.assign(f, herkunftVon(z, waffe, w, f, { als, rate }));
  const schnell = f.gespart > 0, pause = 1 / (w.schussrate * TAKT * (schnell ? SPARTEMPO : 1));
  if (schnell) f.gespart--;
  // Bruchteile bleiben erhalten, damit jede Schussrate genau stimmt.
  const start = f.bereitAb !== null && z.schritt - f.bereitAb < 1 ? f.bereitAb : z.schritt;
  f.bereitAb = start + pause;
  f.rest = w.schuesse;
  f.naechster = start;
  f.abstand = Math.min(w.strahl ? STRAHLABSTAND : SALVENABSTAND, pause / w.schuesse);
  const ab = (zufall(z.zufall) * 2 - 1) * w.streuung;
  const x = ziel.x - ziel.y * ab, y = ziel.y + ziel.x * ab, l = Math.sqrt(x * x + y * y);
  f.richtung = { x: x / l, y: y / l };        // gilt für die ganze Salve, so liegt sie auf einer Linie
}

// In einer Feuerpause kommt im normalen Schusstakt je ein Schuss in den Vorrat. Doppelschuss und Fächer zählen als einer.
function spare(z, { f, w }, feuern) {
  f.gespart = Math.min(f.gespart, w.vorrat);
  if (feuern || f.rest || f.gespart >= w.vorrat) { f.spartAb = null; return; }
  const pause = 1 / (w.schussrate * TAKT);
  f.spartAb ??= Math.max(z.schritt, f.bereitAb ?? 0) + pause;
  if (z.schritt < f.spartAb) return;
  f.gespart++;
  f.spartAb += pause;
}

// Schießt automatisch weiter, solange "feuern" an ist. Eine angefangene Salve wird noch fertig geschossen.
function feuere(z, s, schuetze, feuern) {
  const { f } = schuetze, neu = feuern && (f.bereitAb === null || z.schritt >= f.bereitAb);
  spare(z, schuetze, feuern);
  if (!neu && !f.rest) return;
  const schiesseFaellige = () => {
    while (f.rest > 0 && z.schritt >= f.naechster) {
      gibSchussAb(z, s, schuetze);
      f.rest--;
      f.naechster += f.abstand;
    }
  };
  schiesseFaellige();
  if (neu) { beginneSalve(z, schuetze); schiesseFaellige(); }
}

// feuern: rechter Stick ausgelenkt oder linke Maustaste
export function feuereStandardwaffe(z, s, feuern) {
  const f = s.feuer, waffe = s.slots.standardwaffe;
  if (!waffe) { f.rest = 0; return; }
  feuere(z, s, { f, waffe, w: mitTank(s, werteVon(waffe), { rate: true }), x: s.x, y: s.y, ziel: s.ziel, rohr: MUENDUNG }, laeuftAn(z, s, feuern));
}

// Die Drohne schießt mit der Standardwaffe ihres Spielers, samt allen Erweiterungen. s.drohne schreibt die Karte in ablauf:
// { x, y, ziel: Richtung zum Gegner oder null, rohr, schaden, schussrate }, die letzten beiden als Anteil, 0.5 = halb so viel
export function feuereDrohne(z, s) {
  const d = s.drohne, f = s.drohnenfeuer, waffe = s.slots.standardwaffe;
  if (!d || !waffe) { f.rest = 0; return; }
  const w = werteVon(waffe);
  feuere(z, s, { ...d, als: 'drohne', rate: d.schussrate, f, waffe, w: { ...w, schaden: w.schaden * d.schaden, schussrate: w.schussrate * d.schussrate } }, !!d.ziel);
}
