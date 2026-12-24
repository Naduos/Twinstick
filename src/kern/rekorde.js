// Rekorde, im Browser gespeichert. Allein und zu zweit zählt getrennt.
//   zeit     schnellster Sieg in Schritten (60 pro Sekunde), Pausen zählen nicht mit. Gilt nur, solange ein Run gleich
//            viele Stationen hat: Wird er länger, fällt die alte Bestzeit weg
//   station  am weitesten gekommen, was das ist, sagt stationVon(...) aus run.js
//   besiegt  meiste besiegte Gegner in einem Run
// Ohne Rekord steht dort null.
import { endbosse } from './bosse.js';
import { stationenMit } from './run.js';
import { lies, schreibe } from './speicher.js';

const BESSER = { zeit: (a, b) => a < b, station: (a, b) => a > b, besiegt: (a, b) => a > b };
const LISTEN = ['allein', 'zuZweit'];
const zahl = (w) => (Number.isFinite(w) && w > 0 ? w : null);

const laenge = () => stationenMit(endbosse().length > 0);

// { allein: { zeit, station, besiegt }, zuZweit: { ... } }
export function rekorde() {
  const alt = lies('rekorde'), gleichLang = alt?.stationen === laenge();
  return Object.fromEntries(LISTEN.map((l) => [l, Object.fromEntries(Object.keys(BESSER).map((r) => [r, r === 'zeit' && !gleichLang ? null : zahl(alt?.[l]?.[r])]))]));
}

// Was in diesem Run geschafft wurde. zeit gibt es nur nach einem Sieg.
export const ergebnisVon = (z) => ({
  liste: z.spieler.length > 1 ? 'zuZweit' : 'allein',
  zeit: z.phase === 'gewonnen' ? z.run.siegAm : null, station: z.run.nummer, besiegt: z.run.besiegt,
});

let letztes = null;
// Der zuletzt beendete Run für den Endscreen: das Ergebnis und in neu die Namen der gebrochenen Rekorde. Sonst null
export const letztesErgebnis = () => letztes;

// Ruft der Kern einmal auf, wenn ein Run zu Ende ist.
export function werteAus(z, speichern = true) {
  const ergebnis = ergebnisVon(z), alle = rekorde(), bisher = alle[ergebnis.liste];
  const neu = !speichern || !z.run.gilt ? [] : Object.keys(BESSER).filter((r) => zahl(ergebnis[r]) && (bisher[r] === null || BESSER[r](ergebnis[r], bisher[r])));
  for (const r of neu) bisher[r] = ergebnis[r];
  if (neu.length) schreibe('rekorde', { ...alle, stationen: laenge() });
  letztes = { ...ergebnis, neu };
  return letztes;
}
