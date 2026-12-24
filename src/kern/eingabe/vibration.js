// Lässt den Controller kurz vibrieren, wenn sein Spieler Schaden bekommt: je mehr Schaden, desto stärker.
// Das liest z nur und ändert nichts, gehört also nicht zu den Spielregeln.
import { system } from '../systeme.js';
import { vibration } from '../einstellungen.js';
import { controllerVonPlatz } from './plaetze.js';

const LEICHT = 0.2;                   // Grundstärke, damit man auch schwache Treffer spürt
const VOLL_AB = 45;                   // ab so viel Schaden vibriert er mit voller Kraft
const DAUER = 180;                    // Millisekunden

export const staerke = (schaden) => Math.min(1, LEICHT + ((1 - LEICHT) * schaden) / VOLL_AB);

const offen = new Map();              // Platz -> Schaden in diesem Schritt

// menge ist der ganze Schaden des Treffers, auch wenn weniger Leben übrig war. Was ein Schild abfängt, zählt nicht.
system({
  name: 'vibration',
  bei: {
    getroffen(z, { ziel, menge }) {
      if (ziel.team === 'spieler') offen.set(ziel.platz, (offen.get(ziel.platz) ?? 0) + menge);
    },
  },
});

export function vibriereBeiTreffer() {
  for (const [platz, schaden] of vibration() ? offen : []) {
    const kraft = staerke(schaden);
    // Nicht jeder Browser und Controller kann das. Dann passiert einfach nichts.
    controllerVonPlatz(platz)?.vibrationActuator?.playEffect?.('dual-rumble', { duration: DAUER, strongMagnitude: kraft, weakMagnitude: kraft })?.catch?.(() => {});
  }
  offen.clear();
}
