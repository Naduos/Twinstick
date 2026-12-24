import { RAND, SICHT_B, SICHT_H } from './werte.js';
import { inWand } from './kollision.js';
import { lebende } from './schaden.js';

// Niemand kann den Bildschirm verlassen: Wer sich zu weit vom anderen entfernt, wird gestoppt.
// Ist einer tot, kann sich der andere frei bewegen.
export function halteZusammen(z) {
  const da = lebende(z.spieler);
  const [a, b] = da;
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
  for (const s of da) {
    if (inWand(z, s.x, s.y, s.radius)) { s.x = s.altX; s.y = s.altY; }
  }
}

const klemme = (mitte, sicht, welt) =>
  welt <= sicht ? welt / 2 : Math.max(sicht / 2, Math.min(welt - sicht / 2, mitte));

const GLEITEN = 20;   // höchstens so viele Pixel pro Schritt, schneller als jeder Roboter

// Mittelpunkt zwischen allen lebenden Spielern, aber nie über den Rand der Welt hinaus.
// Stirbt jemand, gleitet die Kamera zum anderen, statt zu springen.
export function richteKamera(z, sofort = false) {
  const lebt = lebende(z.spieler);
  if (!lebt.length && z.spieler.length && !sofort) return;     // beide tot: stehen bleiben
  const ziele = lebt.length ? lebt : [z.welt.start];
  const x = klemme(ziele.reduce((s, p) => s + p.x, 0) / ziele.length, SICHT_B, z.welt.breite);
  const y = klemme(ziele.reduce((s, p) => s + p.y, 0) / ziele.length, SICHT_H, z.welt.hoehe);
  const dx = x - z.kamera.x, dy = y - z.kamera.y;
  const d = Math.sqrt(dx * dx + dy * dy);
  if (sofort || d <= GLEITEN) { z.kamera.x = x; z.kamera.y = y; }
  else { z.kamera.x += (dx / d) * GLEITEN; z.kamera.y += (dy / d) * GLEITEN; }
}
