// Förderbänder schieben jeden, der darauf steht, langsam mit. Man kann dagegen anfahren.
// Ein Stück in welt.foerderbaender ist { x, y, viertel }: Mitte und Laufrichtung (0 rechts, 1 unten, 2 links, 3 oben).
import { bewegeKreis } from '../kern/kollision.js';
import { PIXEL, figur, maleFigur } from '../kern/pixel/bilder.js';
import { lebende } from '../kern/schaden.js';
import { SICHT_B, SICHT_H, TAKT } from '../kern/werte.js';
import { masse } from './dinge.js';
import { EINRICHTUNG } from './bilder/index.js';

export const SCHUB = 90;             // Pixel pro Sekunde, ein Spieler fährt 380
const RIPPEN = 8;                    // Abstand der Rippen in Bildpunkten, so viele Bilder hat die Bewegung
const RICHTUNG = [[1, 0], [0, 1], [-1, 0], [0, -1]];

export function bandUnter(z, o) {
  return z.welt.foerderbaender?.find((f) => {
    const { b, h } = masse('foerderband', f.viertel);
    return Math.abs(o.x - f.x) <= b / 2 && Math.abs(o.y - f.y) <= h / 2;
  });
}

export function schiebeAufBaendern(z) {
  if (!z.welt.foerderbaender?.length) return;
  for (const o of [...lebende(z.spieler), ...lebende(z.gegner)]) {
    const f = bandUnter(z, o);
    if (f) bewegeKreis(z, o, RICHTUNG[f.viertel][0] * SCHUB * TAKT, RICHTUNG[f.viertel][1] * SCHUB * TAKT);
  }
}

export function maleBaender(ctx, z, bild) {
  const { b, h, teile } = EINRICHTUNG.foerderband;
  const lauf = Math.floor((z.schritt * TAKT * SCHUB) / PIXEL) % RIPPEN;
  for (const { x, y, viertel } of z.welt.foerderbaender ?? []) {
    if (x < bild.links - 80 || x > bild.links + SICHT_B + 80 || y < bild.oben - 80 || y > bild.oben + SICHT_H + 80) continue;
    const quer = viertel % 2;
    maleFigur(ctx, figur(`band/${viertel}/${lauf}`, quer ? h : b, quer ? b : h, () => teile(lauf), viertel * (Math.PI / 2)), x, y);
  }
}
