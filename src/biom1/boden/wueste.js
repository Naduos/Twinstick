// Blasser Sand mit Windrippeln und violetter Fels in Schichten. Grelle Sonne von links oben, also harte Schatten.
import { streu, stufe } from '../../kern/pixel/farben.js';
import { REIHE } from '../farben.js';
import { rauschen } from '../rauschen.js';
import { zittern } from './stueck.js';

export const SCHATTEN = 18;                          // so lang fallen die Schatten der Wände, in Bildpunkten

export function felsfarbe(st, x, y, i, d) {
  const h = d[i], tief = Math.min(1, h / 40);       // weit drin gibt es keine Kante mehr, dort machen Hügel die Schichten
  const huegel = (a, b) => (tief > 0.4 ? rauschen(a / 62, b / 44, 37) * 70 * (tief - 0.4) : 0);
  const licht = h < 30 ? st.licht(d, i) : Math.max(-1, Math.min(1, (huegel(x + 2, y + 3) - huegel(x - 2, y - 3)) * 0.45));
  const hoch = h + huegel(x, y) + rauschen(x / 11, y / 11, 31) * 9 + rauschen(x / 4, y / 4, 32) * 2.5, schicht = Math.floor(hoch / 9), rest = hoch - schicht * 9;
  let t = 2.3 + Math.min(schicht, 4) * 0.18 + (streu(schicht, 3, 33) - 0.5) * 0.5;
  if (rest < 2.2) t += licht * 1.7; else if (rest > 7.6) t -= 0.7;
  t += (rauschen(x / 3, y / 3, 34) - 0.5) * 0.8;
  if (Math.abs(rauschen(x / 17, y / 17, 35) - 0.5) < 0.022) t -= 1.3;                  // Risse
  if (h <= 1) t = licht > 0 ? 4.6 : 0.6;
  return REIHE.fels[stufe(t + zittern(x, y) * 0.8)];
}

function sandton(x, y) {
  const welle = (x * 0.45 + y) / 5.5 + rauschen(x / 26, y / 26, 41) * 6, duene = rauschen(x / 75, y / 55, 42);
  const t = 3.1 + (duene - 0.5) * 2 + Math.sin(welle * 2) * 0.42 * (0.4 + duene);
  return streu(x, y, 43) < 0.012 ? t - 1.3 : t;
}
export function sandfarbe(x, y, schatten, dazu = 0) {
  const t = sandton(x, y) + dazu;
  return REIHE.sand[schatten ? stufe(t - 2.2 + zittern(x, y) * 0.5) : stufe(Math.max(2.2, t + 0.75) + zittern(x, y) * 0.9)];
}
