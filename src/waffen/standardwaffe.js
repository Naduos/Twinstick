import { FARBEN, SICHT_B } from '../kern/werte.js';
import { schiesse } from '../kern/geschosse.js';
import { zufall } from '../kern/zufall.js';

export const MUENDUNG = 38;           // Abstand vom Mittelpunkt des Roboters bis zum Rohrende

// Die Werte stehen beim Spieler, damit Erweiterungen sie später verändern können.
export const neueStandardwaffe = () => ({
  schaden: 10,
  pause: 20,                          // Schritte zwischen zwei Schüssen: 60 / 20 = 3 pro Sekunde
  tempo: 900,                         // Pixel pro Sekunde
  reichweite: SICHT_B / 2,
  streuung: 0.04,                     // seitliche Abweichung, etwa 2 Grad nach links oder rechts
  bereitAb: 0,
});

// Schießt dauerhaft in Zielrichtung, ganz ohne Taste.
export function feuereStandardwaffe(z, s) {
  const w = s.standardwaffe;
  if (z.schritt < w.bereitAb) return;
  w.bereitAb = z.schritt + w.pause;
  const ab = (zufall(z.zufall) * 2 - 1) * w.streuung;
  const x = s.ziel.x - s.ziel.y * ab, y = s.ziel.y + s.ziel.x * ab;
  const l = Math.sqrt(x * x + y * y);
  schiesse(z, {
    x: s.x + s.ziel.x * MUENDUNG, y: s.y + s.ziel.y * MUENDUNG,
    richtung: { x: x / l, y: y / l },
    team: 'spieler', schaden: w.schaden, tempo: w.tempo, reichweite: w.reichweite,
    farbe: FARBEN[s.platz], von: s.id,
  });
}
