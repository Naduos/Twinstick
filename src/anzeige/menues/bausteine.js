// Was in mehreren Menüs vorkommt. m ist der Stift aus stift.js.
import { PIXEL, figur } from '../../kern/pixel/bilder.js';
import { REIHEN, UMRISS } from '../../kern/pixel/farben.js';
import { textbreite } from '../../kern/pixel/schrift.js';

export const B = 480, H = 270, MITTE = 240;
export const GELB = REIHEN.gelb, DUNKEL = '#080c10';
export const GEWAEHLT = '#1b1408', KNOPFFARBE = { A: 'gruen', B: 'rot' };

export const dunkel = (m, wieviel) => m.kasten(0, 0, B, H, UMRISS, wieviel);
export const titel = (m) => m.text('Twinstick', MITTE, 28, 'mint', 5);

export function tafel(m, x, y, b, h, reihe = 'mint', ton = 2) {
  m.rahmen(x, y, b, h, REIHEN[reihe][ton], '#0a0f13');
}

// Rahmen eines Menüpunkts, ausgewählt gelb und doppelt so dick
export function malePunktrahmen(m, p, gewaehlt, ruhe = 4) {
  m.rahmen(p.x, p.y, p.b, p.h, gewaehlt ? GELB[4] : REIHEN.wand[ruhe], gewaehlt ? GEWAEHLT : DUNKEL);
  if (gewaehlt) m.rand(p.x, p.y, p.b, p.h, GELB[4], 2);
}

export function malePunkte(m, punkte, wahl) {
  punkte.forEach((p, i) => {
    malePunktrahmen(m, p, i === wahl);
    m.text(p.text, p.x + p.b / 2, p.y + p.h / 2, i === wahl ? 'gelb' : 'metall', 2);
  });
}

const tastenbreite = (t) => t.length * 6 + 7;
function maleTaste(m, t, x, y) {
  const b = tastenbreite(t), farbe = KNOPFFARBE[t];
  m.bild(figur(`taste/${farbe ?? 'metall'}/${b}`, b + 2, 15, () => [
    farbe ? { form: 'kreis', r: 6.4, farbe, ton: 2 } : { form: 'kasten', b, h: 13, ecke: 2, farbe: 'metall', ton: 1 },
  ]), x + b / 2, y);
  m.text(t, x + b / 2, y);
}

export const WAEHLEN = [['A', 'Enter'], 'Wählen'], ZURUECK = [['B', 'Esc'], 'Zurück'];

// Tastenzeile in der Mitte: lauter [[Taste, Taste], Text], links Controller, rechts Tastatur
export function hinweis(m, y, ...teile) {
  const breite = ([tasten, text]) => tasten.reduce((b, t) => b + tastenbreite(t) + 3, 0) + textbreite(text) + 8;
  const ganz = teile.reduce((b, t) => b + breite(t), -8);
  let x = Math.floor(MITTE - ganz / 2);
  m.kasten(x - 5, y - 9, ganz + 10, 18, UMRISS, 0.8);
  for (const [tasten, text] of teile) {
    for (const t of tasten) { maleTaste(m, t, x, y); x += tastenbreite(t) + 3; }
    m.textAb(text, x, y);
    x += textbreite(text) + 8;
  }
}

// Aus Bildpunkten werden Bildschirmpunkte, für Bilder aus dem Kern
export const imKern = (v) => v * PIXEL;
