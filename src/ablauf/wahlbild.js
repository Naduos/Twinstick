// Malt die Kartenwahl. Alle Maße stehen in masse.js.
import { PIXEL, figur, leinwand, maleGross, maleSchein } from '../kern/pixel/bilder.js';
import { REIHEN, SPIELERREIHE, UMRISS } from '../kern/pixel/farben.js';
import { maleText, textbreite } from '../kern/pixel/schrift.js';
import { maleTaste, tastenbreite } from '../kern/pixel/tasten.js';
import { karte } from '../kern/verbesserungen.js';
import { SICHT_B, SICHT_H } from '../kern/werte.js';
import { KARTE, SEITE, TASTE_Y, TEXT_Y, karteX, linksVon } from './masse.js';
import { SPERRE, dabei } from './wahl.js';

const EINBLENDEN = 16, ZEILE = 36;     // Schritte; Zeichen, die in eine Zeile passen
const BILD = 26;                       // Größe der Kartenbilder, sie werden doppelt so groß gemalt

export function umbrechen(text, breit = ZEILE) {
  const zeilen = [''];
  for (const wort of text.split(' ')) {
    const letzte = zeilen.at(-1), neu = letzte ? `${letzte} ${wort}` : wort;
    if (neu.length <= breit) zeilen[zeilen.length - 1] = neu;
    else zeilen.push(wort);
  }
  return zeilen;
}

let flaeche = null;                    // nur Zwischenspeicher, gehört nicht zum Spielstand

// Malt auf eine kleine Fläche in Bildpunkten, die danach scharf vergrößert wird. So liegt alles genau im Pixelraster.
function kasten(c, x, y, b, h, farbe, deckt = 1) {
  c.globalAlpha = deckt;
  c.fillStyle = farbe;
  c.fillRect(Math.round(x), Math.round(y), b, h);
  c.globalAlpha = 1;
}

// Was aus dem Kern kommt, rechnet in Bildschirmpunkten.
function kern(c, male) {
  c.save();
  c.setTransform(1 / PIXEL, 0, 0, 1 / PIXEL, 0.01, 0.01);
  male(c);
  c.restore();
}
const text = (c, t, x, y, reihe = 'metall', gross = 1) => kern(c, (k) => maleText(k, t, x * PIXEL, y * PIXEL, reihe, gross));

function maleKarte(c, sorte, x, gewaehlt, genommen, weg) {
  const k = karte(sorte), { y, b, h } = KARTE, hoch = gewaehlt ? y - 3 : y, reihe = REIHEN[k.farbe];
  if (gewaehlt) kasten(c, x - 2, hoch - 2, b + 4, h + 4, genommen ? REIHEN.mint[4] : REIHEN.gelb[4]);
  kasten(c, x - 1, hoch - 1, b + 2, h + 2, UMRISS);
  kasten(c, x, hoch, b, h, reihe[gewaehlt ? 3 : 2]);
  kasten(c, x + 2, hoch + 2, b - 4, h - 4, REIHEN.wand[0]);
  kasten(c, x + 4, hoch + 4, b - 8, 62, reihe[0]);
  kern(c, (m) => {
    const mx = (x + b / 2) * PIXEL, my = (hoch + 35) * PIXEL;
    maleSchein(m, mx, my, 28, k.farbe, gewaehlt ? 0.55 : 0.3);
    maleGross(m, figur(`karte/${sorte}`, BILD, BILD, k.bild), mx, my, 2);
  });
  text(c, k.name, x + b / 2, hoch + 77, gewaehlt ? k.farbe : 'metall');
  if (weg) kasten(c, x - 1, hoch - 1, b + 2, h + 2, UMRISS, 0.72);
}

function maleSeite(c, z, seite) {
  const { platz, karten, stelle, genommen } = seite, x = linksVon(z, platz), mitte = x + SEITE.b / 2, farbe = SPIELERREIHE[platz];
  kasten(c, x - 1, SEITE.y - 1, SEITE.b + 2, SEITE.h + 2, UMRISS);
  kasten(c, x, SEITE.y, SEITE.b, SEITE.h, REIHEN[farbe][2]);
  kasten(c, x + 1, SEITE.y + 1, SEITE.b - 2, SEITE.h - 2, '#0a0f13');
  text(c, `Spieler ${platz + 1}`, mitte, SEITE.y + 11, farbe);
  karten.forEach((sorte, i) => maleKarte(c, sorte, x + karteX(karten.length, i), i === stelle, genommen, genommen && i !== stelle));
  umbrechen(karte(karten[stelle]).text).forEach((t, i) => text(c, t, mitte, TEXT_Y + i * 12));
  if (genommen) {
    const warten = dabei(z).some((s) => !s.genommen);
    text(c, warten ? `Wartet auf Spieler ${platz ? 1 : 2}` : 'Gewählt', mitte, TASTE_Y, 'mint');
    return;
  }
  const t = 'Nehmen', b = tastenbreite('aufheben', platz), links = mitte - (b + 3 + textbreite(t)) / 2;
  c.globalAlpha = 1;
  kern(c, (k) => {
    if (z.kartenwahl.ab <= SPERRE) k.globalAlpha = 0.35;
    maleTaste(k, 'aufheben', platz, (links + b / 2) * PIXEL, TASTE_Y * PIXEL);
    maleText(k, t, (links + b + 3 + textbreite(t) / 2) * PIXEL, TASTE_Y * PIXEL);
  });
}

export function maleWahl(ctx, z) {
  const w = z.kartenwahl;
  if (!w) return;
  const da = Math.min(1, w.ab / EINBLENDEN), b = Math.round(SICHT_B / PIXEL), h = Math.round(SICHT_H / PIXEL);
  flaeche ??= leinwand(b, h);
  const c = flaeche.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, b, h);
  kasten(c, 0, 0, b, h, UMRISS, 0.6);
  text(c, 'Wähle eine Verbesserung', b / 2, 17, 'gelb', 2);
  for (const seite of dabei(z)) maleSeite(c, z, seite);
  ctx.globalAlpha = da;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(flaeche, 0, 0, SICHT_B, SICHT_H);
  ctx.globalAlpha = 1;
}
