// Die Zeit anhalten: Alles steht, nur die Spieler nicht.
// haltZeitAn(z, s, dauer) beginnt, dauer in Schritten. Solange steht in z.zeitstopp { seit, dauer, von, x, y }, sonst null:
//   seit   so viele Schritte läuft er schon, x, y: wo der Roboter stand, der ihn ausgelöst hat
//
// z.schritt bleibt dabei stehen, so läuft kein Zeitpunkt in der Welt ab, egal in welchem Bereich. Gegner, Bosse, Geschosse,
// Feuer, Gefahren und Türen brauchen dafür nichts zu tun. Weiter rechnet nur ein system(...) mit imZeitstopp: true.
// Soll dort etwas trotzdem ablaufen, zum Beispiel ein Cooldown, holt rueckeVor() seine Zeitpunkte Schritt für Schritt näher.
// Wer in dieser Zeit Schaden macht, hebt ihn bis 'zeitLaeuft' auf, denn Schaden zählt erst danach.
//
// Meldet 'zeitSteht' und danach 'zeitLaeuft', beide mit { von, dauer }.
import { melde } from './systeme.js';

export const zeitSteht = (z) => z.zeitstopp !== null;

export function haltZeitAn(z, s, dauer) {
  if (z.zeitstopp) return;
  z.zeitstopp = { seit: 0, dauer, von: s.id, x: s.x, y: s.y };
  melde(z, 'zeitSteht', { von: s.id, dauer });
}

export function lasseZeitLaufen(z) {
  if (!z.zeitstopp) return;
  const { von, dauer } = z.zeitstopp;
  z.zeitstopp = null;
  melde(z, 'zeitLaeuft', { von, dauer });
}

// Für o vergeht ein Schritt, obwohl z.schritt steht. felder: Namen der Zeitpunkte darin, wie 'ab' oder 'bereitAb'
export function rueckeVor(o, ...felder) {
  if (o) for (const f of felder) if (typeof o[f] === 'number') o[f]--;
}
