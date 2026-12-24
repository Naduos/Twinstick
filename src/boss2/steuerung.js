// Vertauschte Steuerung: Fahren und Zielen gehen in die Gegenrichtung, linke und rechte Schulter sind getauscht.
// Vor allen anderen Bereichen werden die Eingaben für diesen einen Schritt ersetzt und danach zurückgegeben,
// denn dieselbe Eingabe kann für mehrere Schritte gelten.
import { system } from '../kern/systeme.js';
import { stoerende } from './stoerbot.js';

const gegen = (v) => ({ x: 0 - v.x, y: 0 - v.y });
export const vertauscht = (e) => ({ ...e, bewegen: gegen(e.bewegen), zielen: gegen(e.zielen), schulterL: e.schulterR, schulterR: e.schulterL });

let echte = null;

system({
  name: 'boss2-stoerung',
  reihenfolge: 5,
  schritt(z, eingaben) {
    echte = null;
    if (!stoerende(z).length) return;
    echte = [...eingaben];
    echte.forEach((e, i) => { if (e) eingaben[i] = vertauscht(e); });
    for (const n of z.neu) [n.schulterL, n.schulterR] = [n.schulterR, n.schulterL];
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
