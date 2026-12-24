// Lässt den Controller kurz vibrieren, wenn sein Spieler Leben verliert.
// Das liest z nur und ändert nichts, gehört also nicht zu den Spielregeln.
import { controllerVonPlatz } from './plaetze.js';

let vorher = [];

export function vibriereBeiTreffer(z) {
  const jetzt = [];
  for (const s of z.spieler) {
    jetzt[s.platz] = s.leben;
    if (s.leben >= (vorher[s.platz] ?? 0)) continue;
    const pad = controllerVonPlatz(s.platz);
    // Nicht jeder Browser und Controller kann das. Dann passiert einfach nichts.
    pad?.vibrationActuator?.playEffect?.('dual-rumble', { duration: 180, strongMagnitude: 0.7, weakMagnitude: 0.7 })?.catch?.(() => {});
  }
  vorher = jetzt;
}
