// Was die Spieler einstellen können. Bleibt im Browser gespeichert.
import { lies, schreibe } from './speicher.js';

export const LAUTSTAERKE_MAX = 10;

// 0 ist stumm, 10 ist volle Lautstärke. Ohne Einstellung ist sie voll.
export function lautstaerke() {
  const wert = lies('lautstaerke');
  return Number.isInteger(wert) && wert >= 0 && wert <= LAUTSTAERKE_MAX ? wert : LAUTSTAERKE_MAX;
}

export const setzeLautstaerke = (wert) => schreibe('lautstaerke', Math.max(0, Math.min(LAUTSTAERKE_MAX, Math.round(wert))));
