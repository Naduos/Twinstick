// Eine Eingabe sieht für jedes Gerät gleich aus:
//   bewegen, zielen   {x, y}, zusammen höchstens Länge 1, stufenlos in 360 Grad
//   feuern            rechter Stick ausgeschlagen oder linke Maustaste
//   schulterL/R       L1 und R1 (Tastatur: Q und E)
//   aufheben          Funde aufheben: A (Tastatur: F)
//   a, start          A und Start (Tastatur: Leertaste und Enter), für Menüs
//   fertig, ablegen, geben   B, X und Y (Tastatur: Enter, R und G), für das Umbau-Menü
//   pause             Start (Tastatur: Esc), hält das Spiel an
//   klick, rechtsklick       linke und rechte Maustaste
//   zeiger            Mauszeiger {x, y} auf dem Bildschirm wie in SICHT_B und SICHT_H, null ohne Maus
export const LEER = Object.freeze({
  bewegen: { x: 0, y: 0 }, zielen: { x: 0, y: 0 }, feuern: false, schulterL: false, schulterR: false, aufheben: false, a: false, start: false,
  fertig: false, ablegen: false, geben: false, pause: false, klick: false, rechtsklick: false, zeiger: null,
});

const TOTZONE = 0.18;
const runde = (v) => Math.round(v * 1000) / 1000;

// Runde Totzone: Die Richtung bleibt exakt erhalten, nichts rastet auf 8 Richtungen ein.
export function stick(x, y) {
  const l = Math.sqrt(x * x + y * y);
  if (l <= TOTZONE) return { x: 0, y: 0 };
  const staerke = Math.min(1, (l - TOTZONE) / (0.95 - TOTZONE));
  return { x: runde((x / l) * staerke), y: runde((y / l) * staerke) };
}

export function einheit(x, y) {
  const l = Math.sqrt(x * x + y * y);
  return l === 0 ? { x: 0, y: 0 } : { x: runde(x / l), y: runde(y / l) };
}
