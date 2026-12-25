// Säure bremst, und wen die Zunge hält, der kann gar nicht fahren. Zielen und Schießen bleiben normal.
// Vor allen anderen Bereichen wird die Eingabe zum Fahren für diesen einen Schritt gekürzt und danach zurückgegeben,
// denn dieselbe Eingabe kann für mehrere Schritte gelten.
import { system } from '../kern/systeme.js';
import { MUTTER } from './zahlen.js';
import { kampf } from './zustand.js';
import { gefangener } from './zunge.js';

export const klebt = (z, s) => !!kampf(z) && z.schritt < kampf(z).klebt[s.platz];

let echte = null;
system({
  name: 'boss3-bremse',
  reihenfolge: 5,
  schritt(z, eingaben) {
    echte = null;
    if (!kampf(z)) return;
    const faktor = (s) => (gefangener(z) === s.id ? 0 : klebt(z, s) ? 1 - MUTTER.saeure.bremst : 1);
    if (z.spieler.every((s) => faktor(s) === 1)) return;
    echte = [...eingaben];
    for (const s of z.spieler) {
      const e = eingaben[s.platz], f = faktor(s);
      if (e && f < 1) eingaben[s.platz] = { ...e, bewegen: { x: e.bewegen.x * f, y: e.bewegen.y * f } };
    }
  },
});
system({
  name: 'boss3-bremse-ende',
  reihenfolge: 5000,
  schritt(z, eingaben) {
    echte?.forEach((e, i) => { eingaben[i] = e; });
    echte = null;
  },
});
