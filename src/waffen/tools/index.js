// Alle Tools. Jedes hat eine eigene Datei und meldet sich dort selbst an.
import './raketenwerfer.js';
import './schildgenerator.js';
import './zeitstopp.js';
import { holeNach, rueckeAllesVor } from './imzeitstopp.js';
import { rechneTank } from './tankmode.js';
import { zeitSteht } from '../../kern/zeitstopp.js';
import { rechneNachschub, rechneSchultern } from './schulter.js';
import { rechneZielen } from './granatwerfer.js';
import { rechneSprint } from './sprint.js';
import { rechneSchockwellen } from './schockwelle.js';
import { rechneImpulse } from './stoerimpuls.js';
import { rechneFlammen } from './flammenwerfer.js';
import { beendeInfuser, rechneInfuser } from './infuser.js';
import { neuerPanzer, rechnePanzerung } from './panzerung.js';

export { maleZielkreise } from './granatwerfer.js';
export { maleSprint } from './sprint.js';
export { maleSpuren } from './sprintspur.js';
export { maleSchockwellen } from './schockwellenbild.js';
export { maleImpulse } from './stoerimpulsbild.js';
export { maleFlammen } from './flammenbild.js';
export { maleDampf } from './dampf.js';
export { maleHeilung, zaehleTote } from './reparatur.js';

// Was die Tools gerade tun, steht beim Spieler. Nur Cooldown und Zähler stehen im Gegenstand.
export function beendeTools(s) {
  s.nachschub = [];                   // Schüsse, die noch kommen
  s.zielt = {};                       // Schulter: Zielkreis des Granatwerfers
  s.sprint = null;
  s.sprintspur = [];                  // Feuer und Eis, das er liegen lässt
  s.wellen = [];                      // laufende Schockwellen
  s.impulse = [];                     // laufende Störimpulse
  s.verpufft = [];                    // wo sie Schüsse gelöscht haben, nur fürs Bild
  s.tank = null;                      // Umbau zum Panzer, siehe tankmode.js
  s.nachher = [];                     // Treffer aus dem Zeitstopp, die erst danach zählen
  s.flammen = {};                     // Schulter: Feuer des Flammenwerfers, das gerade brennt
  beendeInfuser(s);
}

export function neueTools(s) {
  beendeTools(s);
  s.panzer = neuerPanzer();
  s.repariert = null;                   // letzte Heilung durch die Reparatur
}

export function rechneTools(z, s, eingabe) {
  rechnePanzerung(z, s);
  if (s.tot) { beendeTools(s); return; }
  rechneInfuser(z, s);
  holeNach(z, s);
  rechneTank(z, s);
  rechneZielen(z, s, eingabe);
  rechneSchultern(z, s, eingabe);
  rechneSprint(z, s);
  if (!zeitSteht(z)) {
    rechneSchockwellen(z, s);
    rechneImpulse(z, s);
  }
  rechneFlammen(z, s);
  rechneNachschub(z, s);
}

// Auch während man umbaut, sollen die Leben schon stimmen. Ein angefangener Wurf ist danach abgebrochen.
// Solange die Zeit steht, einmal pro Schritt vor allem anderen
export function laufeWeiter(z, s) {
  if (zeitSteht(z) && !s.tot) rueckeAllesVor(z, s);
}

export function pausiereTools(z, s) {
  rechnePanzerung(z, s);
  s.zielt = {};
}

export function merkePanzertreffer(z, { ziel }) {
  if (ziel.team === 'spieler' && ziel.panzer) ziel.panzer.getroffenAm = z.schritt;
}
