import { TAKT } from '../kern/werte.js';
import { bewegeKreis } from '../kern/kollision.js';

const TEMPO = 380;                    // Pixel pro Sekunde bei vollem Ausschlag

function richtung(v, bisher) {
  const l = Math.sqrt(v.x * v.x + v.y * v.y);
  return l === 0 ? bisher : { x: v.x / l, y: v.y / l };
}

// Direkt und flink: Der Stick bestimmt sofort Richtung und Tempo, stufenlos in 360 Grad.
export function fahre(z, s, eingabe) {
  if (!eingabe) return;
  const { bewegen, zielen } = eingabe;
  s.ziel = richtung(zielen, s.ziel);  // Stick losgelassen: Blickrichtung bleibt
  if (s.turm) return;                 // als Geschützturm steht er fest, siehe waffen/tools/turretmode.js
  s.fahrt = richtung(bewegen, s.fahrt);
  bewegeKreis(z, s, bewegen.x * TEMPO * TAKT, bewegen.y * TEMPO * TAKT);
}
