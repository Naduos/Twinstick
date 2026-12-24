// Wo im Umbau-Menü was steht, in Bildpunkten. Das Malen und die Maus benutzen dieselben Zahlen.
import { SLOTS, plaetzeVon } from '../../kern/gegenstaende.js';
import { PIXEL } from '../../kern/pixel/bilder.js';
import { SICHT_B } from '../../kern/werte.js';
import { textbreite } from '../../kern/pixel/schrift.js';

export const SEITE = { b: 236, y: 4, h: 262 };
export const FUND = { x: 6, y: 20, b: 224, h: 25 };
export const FENSTER = { y: 51, b: 140, h: 33, abstand: 36 };
export const WERTE = { x: 6, y: 198, b: 224, h: 46 };
export const PLATZ = { x: 30, y: 13, g: 18, abstand: 20 };       // ein Platz für eine Erweiterung, im Fenster gemessen
export const TASTEN_Y = 254;
export const GEBEN_Y = 29;
export const SLOTREIHE = Object.keys(SLOTS);

// Wer mit umbaut. Allein steht die Hälfte in der Bildmitte.
export const dabei = (z) => z.umbau.seiten.filter(Boolean);
export function linksVon(z, platz) {
  if (dabei(z).length === 1) return (SICHT_B / PIXEL - SEITE.b) / 2;
  return platz ? 241 : 3;
}

// Die Fenster stehen zur Bildmitte hin, der Roboter am Rand.
export const fensterX = (platz) => (platz ? 6 : 90);
export const roboterX = (platz) => (platz ? 194 : 42);
export const ROBOTER_Y = 122;

// Viele Plätze rücken enger zusammen, damit sie ins Fenster passen.
export const platzAbstand = (g) => Math.min(PLATZ.abstand, Math.floor((FENSTER.b - PLATZ.x - 2) / plaetzeVon(g)));

// Tastenzeile: [{ taste, text, x, b, mitte, textX }], breite(taste) ist die Breite der gemalten Taste
const LUECKE = 5, HINTER_TASTE = 3;
const eintragsbreite = (e, breite) => breite(e.taste) + HINTER_TASTE + textbreite(e.text);
export function tastenzeile(eintraege, breite) {
  const ganz = eintraege.reduce((l, e) => l + eintragsbreite(e, breite) + LUECKE, -LUECKE);
  let x = (SEITE.b - ganz) / 2;
  return eintraege.map((e) => {
    const b = eintragsbreite(e, breite), hier = { ...e, x, b, mitte: x + breite(e.taste) / 2, textX: x + breite(e.taste) + HINTER_TASTE };
    x += b + LUECKE;
    return hier;
  });
}
export const passtInZeile = (eintraege, breite) => eintraege.reduce((l, e) => l + eintragsbreite(e, breite) + LUECKE, -LUECKE) <= FUND.b;

export function gebenfeld(breite) {
  const text = 'Geben', b = eintragsbreite({ taste: 'geben', text }, breite), x = SEITE.b - 9 - b;
  return { taste: 'geben', text, x, b, mitte: x + breite('geben') / 2, textX: x + breite('geben') + HINTER_TASTE };
}
