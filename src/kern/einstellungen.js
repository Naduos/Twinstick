// Was die Spieler einstellen können. Bleibt im Browser gespeichert.
import { lies, schreibe } from './speicher.js';

export const LAUTSTAERKE_MAX = 10;

// 0 ist stumm, 10 ist volle Lautstärke. Ohne Einstellung ist sie voll.
export function lautstaerke() {
  const wert = lies('lautstaerke');
  return Number.isInteger(wert) && wert >= 0 && wert <= LAUTSTAERKE_MAX ? wert : LAUTSTAERKE_MAX;
}

export const setzeLautstaerke = (wert) => schreibe('lautstaerke', Math.max(0, Math.min(LAUTSTAERKE_MAX, Math.round(wert))));

// Ohne Einstellung vibriert der Controller.
export const vibration = () => lies('vibration') !== false;
export const setzeVibration = (an) => schreibe('vibration', !!an);

// Vollbild merkt sich der Browser nicht. Er erlaubt es nur kurz nach einer Taste oder einem Klick,
// ein Controller zählt dabei meistens nicht. Dann steht in vollbildAbgelehnt() für kurze Zeit true.
const HINWEIS = 4000;                 // Millisekunden
let abgelehntAm = -Infinity;
export const vollbild = () => !!globalThis.document?.fullscreenElement;
export const vollbildAbgelehnt = () => performance.now() - abgelehntAm < HINWEIS;
export async function schalteVollbild() {
  abgelehntAm = -Infinity;
  try {
    if (vollbild()) await document.exitFullscreen(); else await document.documentElement.requestFullscreen();
  } catch { abgelehntAm = performance.now(); }
}
