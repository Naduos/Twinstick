// Alle Zahlen zum Anpassen. Zeiten in Schritten, 60 sind eine Sekunde. Längen in Pixeln der Welt.
export const LEBEN = 13500, LEBEN_ZU_ZWEIT = 1.6;
export const PHASE_2 = 0.66, PHASE_3 = 0.33;

// Die Insektenmutter ist nur der Anfang: Bei frisstBei ihrer Leben kommt der Wurm. Ihre Leben zählen nicht zu seinen.
export const MUTTER = {
  leben: 7500, frisstBei: 0.8, radius: 62, tempo: 2.7,
  klinge: { schaden: 30, ausholen: 26, dauer: 46, weit: 165, pause: 40 },
  saeure: { schaden: 15, ausholen: 24, dauer: 44, anzahl: 3, tempo: 6.6, radius: 11, pause: 70, bremst: 0.35, klebt: 60 },
};
export const AUFTRITT = { bebt: 100, frisst: 75, bricht: 70, liegt: 110 };

export const KOPF = 86;                       // so groß ist der Kopf für Treffer
export const LOCH = { gross: 112, klein: 34, offen: 240, offenKlein: 120 };

// folgt: so lange läuft der Schatten dem Ziel nach, steht: so lange steht er vor dem Einschlag still
export const SPRUNG = { schaden: 40, folgt: 60, steht: 30, flug: 26, radius: 118, zieht: 36 };
export const HAELFTE = { schaden: 75, warnung: 72, lauf: 32, zieht: 28, radius: 122 };
export const SCHLAG = { schaden: 50, bebt: 40, warnung: 36, schlag: 7, liegt: 15, zurueck: 12, lang: 440, halb: 90, von: 3, bis: 5 };
export const SCHWANZ = { schaden: 30, warnung: 42, abstand: 28, radius: 50, bleibt: 34, von: 7, bis: 10 };
export const ZUNGE = {
  bebt: 48, zielt: 34, fest: 10, tempo: 22, lang: 640, radius: 20, zurueck: 18, bissNach: 360,
  leben: 200, lebenAllein: 120, danebenBleibt: 120, danachBleibt: 50,
};
export const PARASITEN = { alle: 480, schwillt: 45, von: 4, bis: 6, leben: 16, radius: 15, schaden: 20, tempo: 3.7, lenkt: 0.045, lebt: 480 };
export const TAUCHT = 22, KOMMT = 16;         // ganz im Boden verschwinden und wieder herauskommen
export const STERBEN = { baeumt: 34, flug: 24, liegt: 75 };
