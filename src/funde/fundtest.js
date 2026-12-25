// Nur zum Testen: hinter die Adresse "#funde" schreiben, z. B. dist/index.html#funde
// Ein leerer Raum mit Funden aller Seltenheiten, Heilung, Truhen und Werkzeugkisten. Die Spieler beginnen dort mit halben Leben.
// Tools und Erweiterungen kommen aus "waffen".
import { system } from '../kern/systeme.js';
import { neueId } from '../kern/schaden.js';
import { leererRaum, setzeWelt } from '../kern/welt.js';
import { SELTENHEITEN, alleSorten, einzigartigeSorten, neuerGegenstand } from '../kern/gegenstaende.js';
import { legeHin } from './boden.js';
import { legeHeilung } from './heilung.js';
import { werkzeugkiste } from './werkzeugkiste.js';

const STUFEN = Object.keys(SELTENHEITEN);

function legeAlles(z) {
  const { x, y } = z.welt.start, erweiterungen = alleSorten('erweiterung');
  const reihe = (sorten, dy) => STUFEN.forEach((stufe, i) => {
    if (sorten.length) legeHin(z, { gegenstand: neuerGegenstand(z, sorten[i % sorten.length], stufe), x: x + (i - 1.5) * 200, y: y + dy });
  });
  reihe(alleSorten('schulter'), -230);
  reihe(alleSorten('ruecken'), 200);
  reihe(erweiterungen, 300);
  einzigartigeSorten().forEach((sorte, i, alle) => legeHin(z, { gegenstand: neuerGegenstand(z, sorte), x: x + (i - (alle.length - 1) / 2) * 140, y: y - 330 }));
  z.einrichtung = [...z.einrichtung, ...[-300, 300].flatMap((dx) => [
    { art: 'truhe', x: x + dx, y: y - 80, b: 84, h: 57, hoch: true, id: neueId(z), schuesse: null, rest: null, getroffenAm: null, knalltAb: null },
    werkzeugkiste(z, x + dx, y + 70),
  ])];
  for (const dx of [-560, 560]) for (const dy of [-120, 0, 120]) legeHeilung(z, x + dx, y + dy);
}

export function schalteFundtestEin() {
  system({
    name: 'fundtest',
    reihenfolge: 500,                  // nach "level", damit der leere Raum gilt
    start(z) { setzeWelt(z, leererRaum()); },
    neuerSpieler(z, s) { s.leben = s.maxLeben / 2; },
    bei: { neueWelt: legeAlles },
  });
}
