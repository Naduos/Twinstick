// Der Streuschuss: Aus einem Schuss wird ein Fächer. Für die Standardwaffe und alle Tools mit Projektil.
import { schiesse } from '../kern/geschosse.js';
import { durch } from '../kern/herkunft.js';
import { neueId } from '../kern/schaden.js';

const GRAD = 0.017453;                // ein Grad als Bogenmaß
const HOECHSTENS = 90 * GRAD;

// Breite des ganzen Fächers: 3 Schüsse 32 Grad, 5 sind 40, 7 sind 48, 9 sind 56.
// Er wird also nur etwas breiter, und die Schüsse liegen immer enger zusammen.
export const faecherbreite = (anzahl) => Math.min(HOECHSTENS, (20 + 4 * anzahl) * GRAD);

// Seitliche Abweichung für einen Winkel bis 45 Grad: der Tangens als Reihe, denn Math.tan rundet je nach Browser anders.
const seitlich = (w) => w * (1 + w * w * (1 / 3 + w * w * (2 / 15 + (w * w * 17) / 315)));

// Schießt alles, was das Keyword Projektil hat. Mit der Erweiterung Strahl werden daraus von selbst Strahlen.
// angaben: wie bei schiesse(). w.faecher: so viele Schüsse kommen dazu, gleich viele auf jede Seite.
// vonSelbst: so viel zielt die Waffe ohne Zielsucher mit, das gilt nur für den mittleren Schuss.
// aussen(richtung, angaben) => Angaben, die für diesen äußeren Schuss anders sind, freiwillig.
// um: { x, y, ziel }, wer schießt und wohin er zielt. Darum spiegelt die Erweiterung Spiegeln.
// hinten: Angaben, die nur für den gespiegelten Schuss gelten, freiwillig.
export function schiesseFaecher(z, w, angaben, wie) {
  const a = w.strahl ? { ...angaben, strahl: w.strahlbreite, grundbreite: w.ohne?.strahlbreite ?? w.strahlbreite } : angaben;
  faechereAuf(z, w, a, wie);
  if (w.spiegeln > 0) faechereAuf(z, w, { ...schwaecher(a, w.spiegeln), ...spiegle(a, wie.um), ...wie.hinten, woher: durch(a.woher, 'spiegeln') }, wie);
}

// Vorn und hinten getauscht, die Seite bleibt: Ein Schuss aus der linken Schulter kommt auch hinten links heraus.
export function spiegle({ x, y, richtung }, { x: mx, y: my, ziel }) {
  const um = (vx, vy) => { const l = 2 * (vx * ziel.x + vy * ziel.y); return { x: vx - l * ziel.x, y: vy - l * ziel.y }; };
  const ab = um(x - mx, y - my);
  return { x: mx + ab.x, y: my + ab.y, richtung: um(richtung.x, richtung.y) };
}

const schwaecher = (a, anteil) => ({
  ...a, schaden: a.schaden * anteil,
  explosion: a.explosion && { ...a.explosion, schaden: a.explosion.schaden * anteil, dazu: a.explosion.dazu && { ...a.explosion.dazu, schaden: a.explosion.dazu.schaden * anteil } },
});

function faechereAuf(z, w, angaben, { vonSelbst = 0, aussen = () => ({}) }) {
  const jeSeite = Math.round(w.faecher / 2);
  if (!jeSeite) { schiesse(z, angaben); return; }
  const woher = durch(angaben.woher, 'streuschuss');
  const gruppe = neueId(z), anzahl = 2 * jeSeite + 1, schritt = faecherbreite(anzahl) / (anzahl - 1), { x, y } = angaben.richtung;
  schiesse(z, { ...angaben, gruppe });
  for (let i = 1; i <= jeSeite; i++) {
    const seite = seitlich(i * schritt);
    for (const ab of [seite, -seite]) {
      const a = x - y * ab, b = y + x * ab, l = Math.sqrt(a * a + b * b), richtung = { x: a / l, y: b / l };
      schiesse(z, { ...angaben, woher, gruppe, richtung, verfolgen: Math.max(0, angaben.verfolgen - vonSelbst), ...aussen(richtung, angaben) });
    }
  }
}
