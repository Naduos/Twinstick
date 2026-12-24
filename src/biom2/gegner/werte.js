// Leben, Schaden, Tempo und Größe aller Gegner des Bioms in Level 1, allein gespielt. Was im Lauf des Runs dazukommt,
// rechnet gegner/steigerung.js. Das Biom kommt immer in Level 7 bis 9. Die Leben passen zu dem Schaden, den Spieler dort machen,
// darum ist es doppelt so viel wie bei den Gegnern der Basis. Zeiten stehen in den Dateien der Arten.
const STUFEN = ['schwach', 'mittel', 'zaeh'];
const stufen = (leben, schaden, tempo, radius = [18, 24, 31]) =>
  Object.fromEntries(STUFEN.map((s, i) => [s, { leben: leben[i], schaden: schaden[i], tempo: tempo[i], radius: radius[i] }]));

export const WERTE = {
  pilzkrieger: stufen([60, 100, 200], [10, 15, 25], [270, 235, 170]),
  sporenwerfer: stufen([44, 76, 150], [8, 12, 18], [215, 185, 140]),          // Schaden der Giftwolke pro Sekunde
  pilzschamane: stufen([44, 76, 150], [0, 0, 0], [220, 190, 150]),
  pilzmutter: stufen([110, 180, 340], [0, 0, 0], [90, 80, 65], [23, 27, 31]),
  teilpilz: stufen([56, 90, 170], [9, 13, 21], [260, 225, 165]),
  dornenschleuder: stufen([70, 110, 210], [7, 10, 16], [115, 100, 80]),        // Schaden pro Dorn
  rankenpeitscher: stufen([64, 104, 200], [9, 13, 22], [200, 175, 135]),
  wurzler: stufen([64, 104, 200], [12, 18, 28], [230, 200, 150]),
  bluetenauge: stufen([80, 130, 250], [9, 13, 21], [0, 0, 0]),
  leuchtmotte: stufen([32, 56, 110], [7, 11, 18], [290, 260, 220], [15, 19, 25]),
  giftschlange: stufen([50, 84, 170], [9, 13, 22], [320, 290, 235], [14, 18, 23]),
};

// Die Kleinen haben weniger. Sie lassen nichts fallen.
const kleiner = (von, leben, schaden, tempo, radius) => Object.fromEntries(STUFEN.map((s, i) => [s, { leben: Math.round(von[s].leben * leben), schaden: Math.round(von[s].schaden * schaden), tempo: von[s].tempo * tempo, radius: radius[i] }]));
WERTE.teilpilzKlein = kleiner(WERTE.teilpilz, 0.4, 0.6, 1.25, [12, 16, 20]);
WERTE.pilzling = stufen([7, 11, 19], [3, 5, 8], [430, 405, 370], [11, 13, 15]);         // sehr schnell, aber schwach (Wunsch von Nadu)
