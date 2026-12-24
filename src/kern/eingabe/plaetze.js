// Verteilt Geräte auf die beiden Spielerplätze. A oder Leertaste = mitspielen.
import { PLAETZE } from '../werte.js';
import { LEER } from './format.js';
import { alleController, leseController, mitspielenGedrueckt } from './controller.js';
import { eingabetaste, leertaste, leseTastatur, pausentaste } from './tastatur.js';

const plaetze = Array(PLAETZE).fill(null);       // 'tastatur' oder Controller-Nummer

const verbunden = (geraet, pads) => geraet === 'tastatur' || pads.some((p) => p.index === geraet);

function nimmPlatz(geraet, pads, offen) {
  if (plaetze.includes(geraet)) return;
  // Zuerst einen Platz übernehmen, dessen Controller weg ist, dann einen freien.
  let i = plaetze.findIndex((g) => g !== null && !verbunden(g, pads));
  if (i < 0 && offen) i = plaetze.indexOf(null);
  if (i >= 0) plaetze[i] = geraet;
}

// offen: false mitten im Run, dann kann niemand neu einsteigen
export function leseEingaben(roboterAufBildschirm, offen = true) {
  const pads = alleController();
  for (const p of pads) if (mitspielenGedrueckt(p)) nimmPlatz(p.index, pads, offen);
  if (leertaste()) nimmPlatz('tastatur', pads, offen);
  const eingaben = plaetze.map((g, i) => {
    if (g === null) return null;
    if (g === 'tastatur') return leseTastatur(roboterAufBildschirm(i));
    const pad = pads.find((p) => p.index === g);
    return pad ? leseController(pad) : LEER;
  });
  // Leertaste, Enter und Esc gelten auch, wenn beide mit Controller spielen.
  const erster = eingaben.findIndex((e) => e);
  if (erster >= 0 && !plaetze.includes('tastatur')) {
    const e = eingaben[erster];
    eingaben[erster] = { ...e, a: e.a || leertaste(), start: e.start || eingabetaste(), pause: e.pause || pausentaste() };
  }
  return eingaben;
}

// 'tastatur' oder 'controller': damit steht im Bild die richtige Taste
export const geraetVonPlatz = (platz) => (plaetze[platz] === 'tastatur' ? 'tastatur' : 'controller');

export const controllerVonPlatz = (platz) => alleController().find((p) => p.index === plaetze[platz]) ?? null;

// 'frei', 'dabei' oder 'getrennt' für jeden Platz
export function platzStatus() {
  const pads = alleController();
  return plaetze.map((g) => (g === null ? 'frei' : verbunden(g, pads) ? 'dabei' : 'getrennt'));
}
