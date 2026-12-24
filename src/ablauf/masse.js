// Wo bei der Kartenwahl was steht, in Bildpunkten. Das Malen und die Maus benutzen dieselben Zahlen.
import { PIXEL } from '../kern/pixel/bilder.js';
import { SICHT_B } from '../kern/werte.js';

export const SEITE = { b: 236, y: 34, h: 202 };
export const KARTE = { y: 60, b: 72, h: 92, abstand: 76 };
export const TEXT_Y = 170;
export const TASTE_Y = 222;

// Wer allein wählt, hat seine Karten in der Bildmitte.
export function linksVon(z, platz) {
  if (z.kartenwahl.seiten.filter(Boolean).length === 1) return (SICHT_B / PIXEL - SEITE.b) / 2;
  return platz ? 241 : 3;
}

export const karteX = (anzahl, i) => (SEITE.b - (anzahl * KARTE.abstand - (KARTE.abstand - KARTE.b))) / 2 + i * KARTE.abstand;

// Nummer der Karte unter dem Mauszeiger, sonst -1
export function karteUnter(z, seite, zeiger) {
  const x = zeiger.x / PIXEL - linksVon(z, seite.platz), y = zeiger.y / PIXEL;
  if (y < KARTE.y || y >= KARTE.y + KARTE.h) return -1;
  return seite.karten.findIndex((_, i) => x >= karteX(seite.karten.length, i) && x < karteX(seite.karten.length, i) + KARTE.b);
}
