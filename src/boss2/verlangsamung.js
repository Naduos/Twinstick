// Solange ein Störbot stört, fahren alle Spieler langsamer. Zielen, Schießen und Tools bleiben normal.
// Vor allen anderen Bereichen wird die Eingabe zum Fahren für diesen einen Schritt gekürzt und danach zurückgegeben,
// denn dieselbe Eingabe kann für mehrere Schritte gelten.
import { system } from '../kern/systeme.js';
import { stoerende } from './stoerbot.js';

export const LANGSAMER = 0.35;         // 0.35 = 35 % langsamer

const gebremst = (e) => ({ ...e, bewegen: { x: e.bewegen.x * (1 - LANGSAMER), y: e.bewegen.y * (1 - LANGSAMER) } });

let echte = null;

system({
  name: 'boss2-stoerung',
  reihenfolge: 5,
  schritt(z, eingaben) {
    echte = null;
    if (!stoerende(z).length) return;
    echte = [...eingaben];
    echte.forEach((e, i) => { if (e) eingaben[i] = gebremst(e); });
  },
});
system({
  name: 'boss2-stoerung-ende',
  reihenfolge: 5000,
  schritt(z, eingaben) {
    echte?.forEach((e, i) => { eingaben[i] = e; });
    echte = null;
  },
});
