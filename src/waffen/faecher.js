// Der Streuschuss: Aus einem Schuss wird ein Fächer. Für die Standardwaffe und alle Tools mit Projektil.
import { schiesse } from '../kern/geschosse.js';
import { neueId } from '../kern/schaden.js';

const GRAD = 0.0175;                  // ein Grad als seitliche Abweichung
const HOECHSTENS = 90 * GRAD;

// Breite des ganzen Fächers: 3 Schüsse 16 Grad, 5 sind 20, 7 sind 24, 9 sind 28.
// Er wird also nur wenig breiter, und die Schüsse liegen immer enger zusammen.
export const faecherbreite = (anzahl) => Math.min(HOECHSTENS, (10 + 2 * anzahl) * GRAD);

// angaben: wie bei schiesse(). w.faecher: so viele Schüsse kommen dazu, gleich viele auf jede Seite.
// vonSelbst: so viel zielt die Waffe ohne Zielsucher mit, das gilt nur für den mittleren Schuss.
// aussen(richtung) => Angaben, die für diesen äußeren Schuss anders sind, freiwillig.
export function schiesseFaecher(z, w, angaben, { vonSelbst = 0, aussen = () => ({}) } = {}) {
  const jeSeite = Math.round(w.faecher / 2);
  if (!jeSeite) { schiesse(z, angaben); return; }
  const gruppe = neueId(z), anzahl = 2 * jeSeite + 1, schritt = faecherbreite(anzahl) / (anzahl - 1), { x, y } = angaben.richtung;
  schiesse(z, { ...angaben, gruppe });
  for (let i = 1; i <= jeSeite; i++) {
    for (const ab of [i * schritt, -i * schritt]) {
      const a = x - y * ab, b = y + x * ab, l = Math.sqrt(a * a + b * b), richtung = { x: a / l, y: b / l };
      schiesse(z, { ...angaben, gruppe, richtung, verfolgen: Math.max(0, angaben.verfolgen - vonSelbst), ...aussen(richtung) });
    }
  }
}
