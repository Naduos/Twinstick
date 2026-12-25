// Alle Tools. Jedes hat eine eigene Datei und meldet sich dort selbst an.
import './raketenwerfer.js';
import './schildgenerator.js';
import { rechneNachschub, rechneSchultern } from './schulter.js';
import { rechneZielen } from './granatwerfer.js';
import { rechneSprint } from './sprint.js';
import { rechneSchockwellen } from './schockwelle.js';
import { rechneImpulse } from './stoerimpuls.js';
import { rechneFlammen } from './flammenwerfer.js';
import { neuerPanzer, rechnePanzerung } from './panzerung.js';

export { maleZielkreise } from './granatwerfer.js';
export { maleSprint } from './sprint.js';
export { maleSpuren } from './sprintspur.js';
export { maleSchockwellen } from './schockwellenbild.js';
export { maleImpulse } from './stoerimpulsbild.js';
export { maleFlammen } from './flammenbild.js';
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
  s.flammen = {};                     // Schulter: Feuer des Flammenwerfers, das gerade brennt
}

export function neueTools(s) {
  beendeTools(s);
  s.panzer = neuerPanzer();
  s.repariert = null;                   // letzte Heilung durch die Reparatur
}

export function rechneTools(z, s, eingabe) {
  rechnePanzerung(z, s);
  if (s.tot) { beendeTools(s); return; }
  rechneZielen(z, s, eingabe);
  rechneSchultern(z, s);
  rechneSprint(z, s);
  rechneSchockwellen(z, s);
  rechneImpulse(z, s);
  rechneFlammen(z, s);
  rechneNachschub(z, s);
}

// Auch während man umbaut, sollen die Leben schon stimmen. Ein angefangener Wurf ist danach abgebrochen.
export function pausiereTools(z, s) {
  rechnePanzerung(z, s);
  s.zielt = {};
}

export function merkePanzertreffer(z, { ziel }) {
  if (ziel.team === 'spieler' && ziel.panzer) ziel.panzer.getroffenAm = z.schritt;
}
