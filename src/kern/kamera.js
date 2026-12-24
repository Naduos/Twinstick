import { RAND, SICHT_B, SICHT_H } from './werte.js';
import { inWand } from './kollision.js';

// Niemand kann den Bildschirm verlassen: Wer sich zu weit vom anderen entfernt, wird gestoppt.
export function halteZusammen(z) {
  const [a, b] = z.spieler;
  if (!b) return;
  for (const [achse, alt, max] of [['x', 'altX', SICHT_B - 2 * RAND], ['y', 'altY', SICHT_H - 2 * RAND]]) {
    const abstand = b[achse] - a[achse];
    const zuviel = Math.abs(abstand) - max;
    if (zuviel <= 0) continue;
    const r = Math.sign(abstand);
    const wegA = Math.max(0, -(a[achse] - a[alt]) * r);   // wie weit ging jeder nach außen?
    const wegB = Math.max(0, (b[achse] - b[alt]) * r);
    const summe = wegA + wegB;
    if (summe === 0) continue;
    const f = Math.min(1, zuviel / summe);
    a[achse] += wegA * f * r;
    b[achse] -= wegB * f * r;
  }
  for (const s of z.spieler) {
    if (inWand(z, s.x, s.y, s.radius)) { s.x = s.altX; s.y = s.altY; }
  }
}

const klemme = (mitte, sicht, welt) =>
  welt <= sicht ? welt / 2 : Math.max(sicht / 2, Math.min(welt - sicht / 2, mitte));

// Mittelpunkt zwischen allen Spielern, aber nie über den Rand der Welt hinaus.
export function richteKamera(z) {
  const n = z.spieler.length;
  let x = z.welt.start.x, y = z.welt.start.y;
  if (n) {
    x = z.spieler.reduce((s, p) => s + p.x, 0) / n;
    y = z.spieler.reduce((s, p) => s + p.y, 0) / n;
  }
  z.kamera.x = klemme(x, SICHT_B, z.welt.breite);
  z.kamera.y = klemme(y, SICHT_H, z.welt.hoehe);
}
