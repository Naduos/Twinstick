// Alle Zahlen zum Anpassen. Zeiten in Schritten, 60 sind eine Sekunde.
export const LEBEN = 6000, LEBEN_ZU_ZWEIT = 1.6;
export const PHASE_2 = 0.5;                   // ab diesem Anteil der Leben beginnt der Ragemodus

// fest: So lange steht die Bahn vor dem Schuss still, das ist die Zeit zum Ausweichen. Beim Sprung ist es luft.
export const LASER = { schaden: 60, laden: 75, fest: 21, feuer: 30, halb: 45, drehen: 24, pause: 20, inWut: 3 };      // inWut: so viele Strahlen direkt nacheinander
export const SPRUNG = { schaden: 40, ducken: 20, duckenWut: 12, luft: 30, umriss: 120, stoss: 190 };
export const STEHT = 240;                     // so lange bleibt er nach der Landung mindestens stehen
// brocken: so viele Trümmer fallen mindestens und höchstens
export const DECKE = { laden: 50, warnung: 70, aufprall: 130, dauer: 150, schaden: 20, brocken: [4, 6], radius: 50, sprungrunden: 2 };

// Die schmalen Strahlen der Drohnen. zugleich: so viele laden oder feuern höchstens auf einmal
export const DROHNENLASER = { schaden: 20, laden: 75, fest: 21, feuer: 20, halb: 14, zugleich: 2 };

export const DROHNEN = {
  allein: 4, zuZweit: 7, leben: 40, radius: 24, wiederNach: 900, wiederNachWut: 675, heilungsfund: 1 / 8,
  takt: 180, schiessen: 360, heilen: 180, zugleich: 2,
  // Jede Drohne heilt einen Teil des Schadens, den der Boss gerade abbekommt, mindestens heiltWenig Leben pro Sekunde.
  // zusammen: Mehr als diesen Anteil heilen alle zusammen nie. Muss unter 1 bleiben, sonst ist er nicht mehr zu besiegen.
  heilt: 0.55, zusammen: 0.9, heiltWenig: 6, gemessenUeber: 240,
};
