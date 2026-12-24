import { system } from '../kern/systeme.js';
import { fahre } from './fahren.js';
import { maleRoboter } from './bild.js';

system({
  name: 'roboter',
  reihenfolge: 10,
  neuerSpieler(z, s) {
    s.fahrt = { x: 0, y: -1 };        // Richtung der Ketten
    s.ziel = { x: 0, y: -1 };         // Richtung der Waffe, Länge 1
  },
  schritt(z, eingaben) {
    for (const s of z.spieler) fahre(z, s, eingaben[s.platz]);
  },
  zeichnen: [{ ebene: 40, male: maleRoboter }],
});
