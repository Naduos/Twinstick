// Alle Zahlen zum Anpassen. Zeiten in Schritten, 60 sind eine Sekunde. Längen in Weltpixeln, der Bildschirm ist 1280 x 720.
export const LEBEN = 18500, LEBEN_ZU_ZWEIT = 1.6;
export const PHASE_2 = 0.5;                   // ab diesem Anteil der Leben sprengt der Pilz den Roboter auf

export const ANFANG = { liegt: 40, erwacht: 150 };
export const WANDEL = { dauer: 160, platzt: 110, stoss: 300 };
export const STERBEN = 120;

// Reihenfolge der Angriffe, pause: so lange fährt oder läuft er dazwischen nur herum
export const PHASEN = [
  { folge: ['raketen', 'ramm', 'minen', 'ramm'], pause: 75, tempo: 150, radius: 58, abstand: 330 },
  { folge: ['gift', 'arm', 'faeden', 'gift', 'faeden', 'arm'], pause: 60, tempo: 95, radius: 76, abstand: 240 },
];

export const RAKETEN = { salven: 2, takt: 85, anzahl: 3, warnung: 70, versatz: 9, radius: 100, schaden: 25, ende: 40 };
// fest: So lange steht die Bahn vor dem Losfahren still, das ist die Zeit zum Ausweichen.
export const RAMM = { zielen: 58, fest: 22, tempo: 21, halb: 66, schaden: 30, erholt: 45 };
export const MINEN = { dauer: 156, tempo: 330, takt: 26, zuendet: 100, radius: 95, schaden: 20 };

export const ARM = { laufen: 130, tempo: 170, nah: 200, hiebe: 2, zielen: 52, fest: 20, schlag: 14, pause: 18, radius: 270, schaden: 35 };
export const FAEDEN = { wellen: 3, takt: 62, waechst: 48, wartet: 12, heiss: 14, halb: 24, schaden: 25, ende: 85 };
// Die Wolken bleiben bis zum Kampfende liegen. schaden pro Sekunde, abstand: so weit liegen ihre Mitten mindestens auseinander
export const GIFT = { hoechstens: 14, allein: 2, zuZweit: 3, laden: 36, flug: 50, radius: 72, schaden: 5, abstand: 158, ende: 60 };

export const HELFER = {
  allein: 3, zuZweit: 5, takt: 330, warnung: 60, vomSpieler: 230, heilungsfund: 1 / 6,
  bot: { leben: 90, radius: 21, tempo: 185, schaden: 10, zurueck: 50 },
  pilzling: { leben: 65, radius: 18, tempo: 140, schaden: 12, springtAb: 180, duckt: 26, springt: 22, weit: 10, ruht: 45 },
};
