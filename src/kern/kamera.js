import { DRAUSSEN, RAND, SICHT_B, SICHT_H, TAKT } from './werte.js';
import { inWand } from './kollision.js';
import { lebende } from './schaden.js';

// Liegt o auf dem Bildschirm? Mit draussen = DRAUSSEN zählt auch der Streifen rundherum, in dem noch gekämpft wird.
export const imBild = (z, o, draussen = 0) =>
  Math.abs(o.x - z.kamera.x) <= SICHT_B / 2 + draussen && Math.abs(o.y - z.kamera.y) <= SICHT_H / 2 + draussen;
export const imKampfbereich = (z, o) => imBild(z, o, DRAUSSEN);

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

// Lässt das Bild kurz beben, zum Beispiel wenn etwas Schweres landet. stark in Pixeln, dauer in Schritten.
// Nur fürs Bild, die Kamera selbst bleibt stehen. Ein schwächeres Beben unterbricht kein stärkeres.
export function bebe(z, stark, dauer) {
  if (stark >= bebenJetzt(z, z.schritt)) z.beben = { ab: z.schritt, stark, dauer };
}
export const bebenJetzt = (z, schritt) => (z.beben ? z.beben.stark * Math.max(0, 1 - (schritt - z.beben.ab) / z.beben.dauer) : 0);

const klemme = (mitte, sicht, ab, lang) =>
  ab + (lang <= sicht ? lang / 2 : Math.max(sicht / 2, Math.min(lang - sicht / 2, mitte - ab)));

const GLEITEN = 20;   // höchstens so viele Pixel pro Schritt, schneller als jeder Roboter

const VORAUS = 0.175;     // so weit schwenkt die Kamera voraus, als Anteil der Bildschirmgröße
const AEHNLICH = 0.7;     // knapp unter dem Kosinus von 45 Grad, damit genau 45 Grad noch zählt
const SCHWUNG = 4.8;      // höher = schneller, so dauert ein Schwenk etwa 1 Sekunde

// Gemeinsame Zielrichtung, oder null, wenn jemand nicht zielt oder die Richtungen zu verschieden sind.
// Es zählt die Eingabe und nicht s.ziel, denn s.ziel bleibt auch bei losgelassenem Stick stehen.
function zielrichtung(da, eingaben) {
  const wege = da.map((s) => {
    const { x, y } = eingaben[s.platz]?.zielen ?? { x: 0, y: 0 }, l = Math.sqrt(x * x + y * y);
    return l === 0 ? null : { x: x / l, y: y / l };
  });
  if (!wege.length || wege.includes(null)) return null;
  const [a, b = a] = wege;
  if (a.x * b.x + a.y * b.y < AEHNLICH) return null;
  const x = a.x + b.x, y = a.y + b.y, l = Math.sqrt(x * x + y * y);
  return { x: x / l, y: y / l };
}

// So weit darf die Kamera von der Mitte weg, ohne dass jemand aus dem Bild gerät.
function spielraum(da, achse, sicht) {
  const werte = da.map((s) => s[achse]);
  return Math.max(0, sicht / 2 - RAND - (Math.max(...werte) - Math.min(...werte)) / 2);
}

// Weich anfahren und abbremsen. v = { x, y, vx, vy }: Abstand zur Mitte und sein Tempo.
function schwenke(v, da, eingaben) {
  const r = zielrichtung(da, eingaben) ?? { x: 0, y: 0 };
  for (const [achse, tempo, sicht] of [['x', 'vx', SICHT_B], ['y', 'vy', SICHT_H]]) {
    const ziel = r[achse] * VORAUS * sicht, max = spielraum(da, achse, sicht);
    v[tempo] += (SCHWUNG * SCHWUNG * (ziel - v[achse]) - 2 * SCHWUNG * v[tempo]) * TAKT;
    v[achse] += v[tempo] * TAKT;
    if (Math.abs(v[achse]) > max) { v[achse] = Math.sign(v[achse]) * max; v[tempo] = 0; }
  }
}

// Mittelpunkt zwischen allen lebenden Spielern, aber nie über welt.bildrand oder den Rand der Welt hinaus.
// Zielen alle in eine ähnliche Richtung, schwenkt die Kamera dorthin voraus.
// Stirbt jemand, gleitet die Kamera zum anderen, statt zu springen.
export function richteKamera(z, eingaben, sofort = false) {
  const lebt = lebende(z.spieler);
  if (!lebt.length && z.spieler.length && !sofort) return;     // beide tot: stehen bleiben
  if (sofort) z.kamera.voraus = { x: 0, y: 0, vx: 0, vy: 0 };
  else if (lebt.length) schwenke(z.kamera.voraus, lebt, eingaben);
  const { voraus } = z.kamera, rand = z.welt.bildrand ?? { x: 0, y: 0, b: z.welt.breite, h: z.welt.hoehe };
  const ziele = lebt.length ? lebt : [z.welt.start];
  const x = klemme(ziele.reduce((s, p) => s + p.x, 0) / ziele.length + voraus.x, SICHT_B, rand.x, rand.b);
  const y = klemme(ziele.reduce((s, p) => s + p.y, 0) / ziele.length + voraus.y, SICHT_H, rand.y, rand.h);
  const dx = x - z.kamera.x, dy = y - z.kamera.y;
  const d = Math.sqrt(dx * dx + dy * dy);
  if (sofort || d <= GLEITEN) { z.kamera.x = x; z.kamera.y = y; }
  else { z.kamera.x += (dx / d) * GLEITEN; z.kamera.y += (dy / d) * GLEITEN; }
}
