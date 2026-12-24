// "#karten" hinter der Adresse zeigt kurz nach dem Start des Runs die Kartenwahl, ganz ohne Boss.
import { system } from '../kern/systeme.js';
import { KARTEN_NACH } from './nachboss.js';

export function schalteKartentestEin() {
  system({
    name: 'kartentest',
    reihenfolge: 890,
    schritt(z) { if (z.schritt === 1) z.nachBoss = z.schritt + 30 - KARTEN_NACH; },
  });
}
