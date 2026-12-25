// Die große Karte: alles, was die Spieler schon kennen, halb durchsichtig über dem laufenden Spiel.
// Sie ist immer gleich groß. Passt nicht alles auf den Bildschirm, fährt sie mit dem Spieler mit.
import { SICHT_B, SICHT_H } from '../kern/werte.js';
import { lebende } from '../kern/schaden.js';
import { karteOffen } from '../kern/grossekarte.js';
import { onlineStand } from '../kern/netz/sitzung.js';
import { gebieteBei } from '../kern/gebiete.js';
import { beschreibung } from '../kern/gegenstaende.js';
import { PIXEL } from '../kern/pixel/bilder.js';
import { REIHEN, SPIELERREIHE, UMRISS } from '../kern/pixel/farben.js';
import { gegnerInSicht } from './erkundung.js';
import { reiheVon } from './gegenstandsbild.js';
import { MASS } from './karte.js';
import { kartenbild } from './kartenbild.js';
import { maleZeichen } from './kartenzeichen.js';
import { maleFlaeche } from './stift.js';

const PUNKT = PIXEL / 2;                             // so groß ist ein Kartenfeld auf der Minimap
const FELD = 2;                                      // und so viel größer ist es hier, immer gleich
const PLATZ = { b: 900, h: 472 };                    // so viele PUNKT der Karte sind gut zu sehen, unten steht die Tastenzeile
const LEGENDE = [['erweiterung', 'metall', 'Erweiterung'], ['tool', 'metall', 'Tool / Waffe'], ['reparatur', 'mint', 'Reparatur']];

// Wo die Ecke der ganzen Karte liegt, in PUNKT. Passt alles Bekannte hinein, steht es in der Mitte des Bildschirms.
// Sonst steht der Spieler in der Mitte, und die Karte fährt mit. spieler: seine Stelle in Kartenfeldern
export function kartenlage(teil, spieler) {
  const passt = teil.b * FELD <= PLATZ.b && teil.h * FELD <= PLATZ.h;
  const mitte = passt || !spieler ? { x: teil.x + teil.b / 2, y: teil.y + teil.h / 2 } : spieler;
  return { feld: FELD, x: Math.round(SICHT_B / PUNKT / 2 - mitte.x * FELD), y: Math.round(SICHT_H / PUNKT / 2 - mitte.y * FELD) };
}

// Online der eigene Roboter, an einem gemeinsamen Bildschirm die Mitte zwischen beiden. Wer tot ist, zählt nicht mit.
export function kartenmitte(z, pos, platz = onlineStand()?.platz) {
  const da = lebende(z.spieler), eigener = da.filter((s) => s.platz === platz), wer = (eigener.length ? eigener : da).map(pos);
  if (!wer.length) return null;
  const mittel = (achse) => wer.reduce((n, p) => n + p[achse], 0) / wer.length / MASS;
  return { x: mittel('x'), y: mittel('y') };
}

// Funde und Reparaturen, die in einem Raum oder Gang liegen, in dem schon jemand war
export function bekannteDinge(z, dinge) {
  const { raeume, gaenge } = z.minimap;
  return dinge.filter((d) => gebieteBei(z.welt, d).some((g) => (z.welt.raeume.includes(g) ? raeume.includes(g.id) : !!gaenge[g.id])));
}

function maleLegende(ctx) {
  const x = 13, y = 13;                              // in Bildpunkten
  maleFlaeche(ctx, 'karte/legende', x - 5, y - 5, 92, 46, (m) => {
    m.rahmen(1, 1, 90, 44, REIHEN.metall[2], '#080c10');
    LEGENDE.forEach(([, , text], i) => m.textAb(text, 16, 10 + i * 13));
  });
  LEGENDE.forEach(([art, reihe], i) => maleZeichen(ctx, art, reihe, (x + 4) * PIXEL, (y + 5 + i * 13) * PIXEL));
}

function maleTasten(ctx) {
  maleFlaeche(ctx, 'karte/tasten', 170, 250, 140, 20, (m) => {
    m.kasten(2, 0, 136, 20, UMRISS, 0.7);              // die Karte kann bis hierher reichen
    for (const [taste, x, b] of [['Select', 6, 42], ['Tab', 52, 24]]) {
      m.rahmen(x, 3, b, 14, REIHEN.metall[2], REIHEN.wand[3]);
      m.text(taste, x + b / 2, 10);
    }
    m.textAb('Karte zu', 81, 10);
  });
}

export function maleGrosseKarte(ctx, z, { pos }) {
  if (!karteOffen(z)) return;
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = UMRISS;
  ctx.fillRect(0, 0, SICHT_B, SICHT_H);
  const { bild, teil } = kartenbild(z);
  if (teil) {
    const { feld, x, y } = kartenlage(teil, kartenmitte(z, pos));
    ctx.globalAlpha = 0.65;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(bild, x * PUNKT, y * PUNKT, bild.width * feld * PUNKT, bild.height * feld * PUNKT);
    ctx.globalAlpha = 1;
    const zeichen = (art, reihe, o) => {
      const p = pos(o);
      maleZeichen(ctx, art, reihe, (x + (p.x / MASS) * feld) * PUNKT, (y + (p.y / MASS) * feld) * PUNKT);
    };
    for (const h of bekannteDinge(z, z.heilungen ?? [])) zeichen('reparatur', 'mint', h);
    for (const f of bekannteDinge(z, z.funde ?? [])) zeichen(beschreibung(f.gegenstand).art === 'erweiterung' ? 'erweiterung' : 'tool', reiheVon(f.gegenstand), f);
    for (const g of gegnerInSicht(z)) zeichen('gegner', 'rot', g);
    for (const s of lebende(z.spieler)) zeichen('spieler', SPIELERREIHE[s.platz], s);
  }
  ctx.globalAlpha = 1;
  maleLegende(ctx);
  maleTasten(ctx);
}
