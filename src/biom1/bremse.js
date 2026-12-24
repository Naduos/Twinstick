// Spieler im Schleim fahren langsamer. Zielen, Schießen und Tools bleiben normal.
// Vor allen anderen Bereichen wird die Eingabe zum Fahren für diesen einen Schritt gekürzt und danach zurückgegeben,
// denn dieselbe Eingabe kann für mehrere Schritte gelten.
import { system } from '../kern/systeme.js';
import { imSchleim } from './gefahren/schleim.js';
import { LANGSAMER, hier } from './zustand.js';

export const istLangsam = (z, s) => !s.tot && (Boolean(s.verschleimt) || imSchleim(z, s));

let echte = null;
system({
  name: 'biom1-bremse',
  reihenfolge: 4,
  schritt(z, eingaben) {
    echte = null;
    if (!hier(z) || !z.spieler.some((s) => istLangsam(z, s))) return;
    echte = [...eingaben];
    for (const s of z.spieler) {
      const e = eingaben[s.platz];
      if (e && istLangsam(z, s)) eingaben[s.platz] = { ...e, bewegen: { x: e.bewegen.x * (1 - LANGSAMER), y: e.bewegen.y * (1 - LANGSAMER) } };
    }
  },
});
system({
  name: 'biom1-bremse-ende',
  reihenfolge: 5001,
  schritt(z, eingaben) {
    echte?.forEach((e, i) => { eingaben[i] = e; });
    echte = null;
  },
});
