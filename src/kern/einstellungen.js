// Was die Spieler einstellen können. Bleibt im Browser gespeichert.
import { lies, schreibe } from './speicher.js';

export const LAUTSTAERKE_MAX = 10;

// Online laufen die Menüs auf beiden Computern gleich. Ändern darf sich aber nur etwas an dem Computer,
// an dem gedrückt wurde. darf() sagt das, null erlaubt alles.
let darf = null;
export const erlaubeEinstellungen = (fn) => { darf = fn; };
const verboten = () => darf !== null && !darf();

// 0 ist stumm, 10 ist volle Lautstärke. Ohne Einstellung ist sie voll.
export function lautstaerke() {
  const wert = lies('lautstaerke');
  return Number.isInteger(wert) && wert >= 0 && wert <= LAUTSTAERKE_MAX ? wert : LAUTSTAERKE_MAX;
}

export function setzeLautstaerke(wert) {
  if (!verboten()) schreibe('lautstaerke', Math.max(0, Math.min(LAUTSTAERKE_MAX, Math.round(wert))));
}

// Ohne Einstellung vibriert der Controller.
export const vibration = () => lies('vibration') !== false;
export function setzeVibration(an) { if (!verboten()) schreibe('vibration', !!an); }

// Vollbild merkt sich der Browser nicht. Er erlaubt es nur kurz nach einer Taste oder einem Klick,
// ein Controller zählt dabei meistens nicht. Dann steht in vollbildAbgelehnt() für kurze Zeit true.
const HINWEIS = 4000;                 // Millisekunden
let abgelehntAm = -Infinity;
export const vollbild = () => !!globalThis.document?.fullscreenElement;
export const vollbildAbgelehnt = () => performance.now() - abgelehntAm < HINWEIS;
export async function schalteVollbild() {
  if (verboten()) return;
  abgelehntAm = -Infinity;
  try {
    if (vollbild()) await document.exitFullscreen(); else await document.documentElement.requestFullscreen();
  } catch { abgelehntAm = performance.now(); }
}
