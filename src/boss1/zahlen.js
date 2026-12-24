// Alle Zahlen zum Anpassen. Zeiten in Schritten, 60 sind eine Sekunde.
export const LEBEN = 5500, LEBEN_ZU_ZWEIT = 1.6;
export const PHASE_2 = 0.5;                   // ab diesem Anteil der Leben beginnt der Ragemodus

export const LASER = { schaden: 70, laden: 90, fest: 30, feuer: 30, halb: 45, drehen: 24, pause: 20 };
export const SPRUNG = { schaden: 40, ducken: 20, duckenWut: 12, dauer: 72, dauerWut: 48, umriss: 120, stoss: 190 };
export const STEHT = 240;                     // so lange bleibt er nach der Landung mindestens stehen
export const DECKE = { laden: 50, warnung: 70, aufprall: 130, dauer: 150, schaden: 20, brocken: 3, radius: 50, sprungrunden: 2 };

export const DROHNEN = {
  allein: 4, zuZweit: 7, alleinWut: 2, zuZweitWut: 3, leben: 40, radius: 24, wiederNach: 900, heilungsfund: 1 / 8,
  schaden: 8, tempo: 380, takt: 120, schiessen: 360, heilen: 180, zugleich: 2,
  // Jede Drohne heilt einen Teil des Schadens, den der Boss gerade abbekommt, mindestens heiltWenig Leben pro Sekunde.
  // So spürt man sie mit jeder Ausrüstung, und kein Kampf wird dadurch unmöglich.
  heilt: 0.6, heiltWenig: 4, gemessenUeber: 240,
};
