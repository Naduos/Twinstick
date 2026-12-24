// Der Streuschuss: Aus einem Schuss wird ein Fächer. Für die Standardwaffe und alle Tools mit Projektil.
import { schiesse } from '../kern/geschosse.js';
import { neueId } from '../kern/schaden.js';
import { strahlen } from './strahl.js';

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
// aussen(richtung) => Angaben, die für diesen äußeren Schuss anders sind, freiwillig.
export function schiesseFaecher(z, w, angaben, wie = {}) {
  for (const a of w.strahl ? strahlen(w, angaben) : [angaben]) faechereAuf(z, w, a, wie);
}

function faechereAuf(z, w, angaben, { vonSelbst = 0, aussen = () => ({}) }) {
  const jeSeite = Math.round(w.faecher / 2);
  if (!jeSeite) { schiesse(z, angaben); return; }
  const gruppe = neueId(z), anzahl = 2 * jeSeite + 1, schritt = faecherbreite(anzahl) / (anzahl - 1), { x, y } = angaben.richtung;
  schiesse(z, { ...angaben, gruppe });
  for (let i = 1; i <= jeSeite; i++) {
    const seite = seitlich(i * schritt);
    for (const ab of [seite, -seite]) {
      const a = x - y * ab, b = y + x * ab, l = Math.sqrt(a * a + b * b), richtung = { x: a / l, y: b / l };
      schiesse(z, { ...angaben, gruppe, richtung, verfolgen: Math.max(0, angaben.verfolgen - vonSelbst), ...aussen(richtung) });
    }
  }
}
