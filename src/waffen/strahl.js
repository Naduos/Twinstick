// Der Strahl: Mit der Erweiterung Strahl wird aus jedem Schuss ein kurzer Strahl, der sofort trifft.
// Er geht durch alle Gegner bis zur Wand. Was er unterwegs tut, rechnet strahl.js im Kern.
// Das gilt für alles, was mit schiesseFaecher() schießt, auch für neue Waffen und Tools.
const LUECKE = 5;                     // so viel Platz ist zwischen zwei Strahlen nebeneinander
const HOECHSTENS = 40;                // weiter liegen die äußeren nie auseinander, sonst starten sie in der Wand

// Alle Strahlen eines Schusses auf einmal, beim Doppelschuss nebeneinander. angaben: wie bei schiesse()
export function strahlen(w, angaben) {
  const n = w.schuesse, { x, y, richtung: r } = angaben;
  const abstand = n > 1 ? Math.min(2 * w.strahlbreite + LUECKE, HOECHSTENS / (n - 1)) : 0;
  return Array.from({ length: n }, (_, i) => {
    const quer = (i - (n - 1) / 2) * abstand;
    return { ...angaben, x: x - r.y * quer, y: y + r.x * quer, strahl: w.strahlbreite };
  });
}

// So viele Schüsse kommen nacheinander. Strahlen kommen alle auf einmal.
export const nacheinander = (w) => (w.strahl ? 1 : w.schuesse);
