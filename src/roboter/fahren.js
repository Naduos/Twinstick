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
  const tempo = TEMPO * (s.tank?.tempo ?? 1) * (1 + (s.mehrTempo ?? 0));       // im Tankmode langsamer, mit dem Infuser schneller, siehe waffen/tools/
  if (!tempo) return;
  s.fahrt = richtung(bewegen, s.fahrt);
  bewegeKreis(z, s, bewegen.x * tempo * TAKT, bewegen.y * tempo * TAKT);
}
