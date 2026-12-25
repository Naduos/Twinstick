import { system } from '../kern/systeme.js';
import { rueckeVor, zeitSteht } from '../kern/zeitstopp.js';
import { fahre } from './fahren.js';
import { maleRoboter, maleTodesexplosionen, maleWracks } from './bild.js';
import { beginneLevel, merkeTod, schuetzeAmStart, verkuerzeSchutz } from './leben.js';
import { maleLebensbalken } from './lebensbalken.js';
import { baueAus, baueEin, steckeUm } from './slots.js';
import { maleSlotblitze } from './slotblitz.js';

system({
  name: 'roboter',
  imZeitstopp: true,
  reihenfolge: 10,
  neuerSpieler(z, s) {
    s.fahrt = { x: 0, y: -1 };        // Richtung der Ketten
    s.ziel = { x: 0, y: -1 };         // Richtung der Waffe, Länge 1
    s.totSeit = null;                 // Schritt, in dem er gestorben ist
    s.slotBlitz = {};                 // Slot: Schritt, in dem dort zuletzt etwas eingebaut wurde
    schuetzeAmStart(z, s);
  },
  bei: {
    neueWelt: beginneLevel,
    getroffen: verkuerzeSchutz,
    gestorben: merkeTod,
    einbauen: baueEin,
    ausbauen: baueAus,
    umstecken: steckeUm,
  },
  schritt(z, eingaben) {
    if (zeitSteht(z)) for (const s of z.spieler) rueckeVor(s.slotBlitz, ...Object.keys(s.slotBlitz));
    for (const s of z.spieler) if (!s.tot) fahre(z, s, eingaben[s.platz]);
  },
  zeichnen: [
    { ebene: 20, male: maleWracks },
    { ebene: 40, male: maleRoboter },
    { ebene: 54, male: maleSlotblitze },
    { ebene: 55, male: maleTodesexplosionen },
    { ebene: 90, fest: true, male: maleLebensbalken },
  ],
});
