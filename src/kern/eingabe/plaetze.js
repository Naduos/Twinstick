// Verteilt Geräte auf die beiden Spielerplätze. A oder Leertaste = mitspielen.
import { PLAETZE } from '../werte.js';
import { LEER } from './format.js';
import { alleController, leseController, mitspielenGedrueckt } from './controller.js';
import { leertaste, leseTastatur } from './tastatur.js';

const plaetze = Array(PLAETZE).fill(null);       // 'tastatur' oder Controller-Nummer

const verbunden = (geraet, pads) => geraet === 'tastatur' || pads.some((p) => p.index === geraet);

function nimmPlatz(geraet, pads) {
  if (plaetze.includes(geraet)) return;
  // Zuerst einen Platz übernehmen, dessen Controller weg ist, dann einen freien.
  let i = plaetze.findIndex((g) => g !== null && !verbunden(g, pads));
  if (i < 0) i = plaetze.indexOf(null);
  if (i >= 0) plaetze[i] = geraet;
}

export function leseEingaben(roboterAufBildschirm) {
  const pads = alleController();
  for (const p of pads) if (mitspielenGedrueckt(p)) nimmPlatz(p.index, pads);
  if (leertaste()) nimmPlatz('tastatur', pads);
  return plaetze.map((g, i) => {
    if (g === null) return null;
    if (g === 'tastatur') return leseTastatur(roboterAufBildschirm(i));
    const pad = pads.find((p) => p.index === g);
    return pad ? leseController(pad) : LEER;
  });
}

// 'frei', 'dabei' oder 'getrennt' für jeden Platz
export function platzStatus() {
  const pads = alleController();
  return plaetze.map((g) => (g === null ? 'frei' : verbunden(g, pads) ? 'dabei' : 'getrennt'));
}
