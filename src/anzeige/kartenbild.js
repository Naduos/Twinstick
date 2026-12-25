// Die Karte als kleines Bild, ein Kartenfeld = ein Bildpunkt. Minimap und große Karte malen daraus.
import { leinwand } from '../kern/pixel/bilder.js';
import { kartenfarben, neueKarte } from './karte.js';

// Nur Zwischenspeicher, gehört nicht zum Spielstand
let welt = null, karte = null, stand = '', fertig = null;

// Das kleinste Rechteck um alles, was zu sehen ist, in Kartenfeldern. null, solange noch nichts zu sehen ist
export function bekannterTeil(farben, breite) {
  let links = Infinity, oben = Infinity, rechts = -1, unten = -1;
  farben.forEach((f, n) => {
    if (!f) return;
    const i = n % breite, j = Math.floor(n / breite);
    links = Math.min(links, i); rechts = Math.max(rechts, i);
    oben = Math.min(oben, j); unten = Math.max(unten, j);
  });
  return rechts < 0 ? null : { x: links, y: oben, b: rechts - links + 1, h: unten - oben + 1 };
}

// { bild, teil }
export function kartenbild(z) {
  if (welt !== z.welt) { welt = z.welt; karte = neueKarte(welt); stand = ''; }
  const neu = JSON.stringify(z.minimap);
  if (stand === neu) return fertig;
  stand = neu;
  const bild = leinwand(karte.b, karte.h), ctx = bild.getContext('2d'), farben = kartenfarben(karte, z.minimap);
  farben.forEach((f, n) => {
    if (!f) return;
    ctx.fillStyle = f;
    ctx.fillRect(n % karte.b, Math.floor(n / karte.b), 1, 1);
  });
  fertig = { bild, teil: bekannterTeil(farben, karte.b) };
  return fertig;
}
