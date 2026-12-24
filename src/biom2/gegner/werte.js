// Leben, Schaden, Tempo und Größe aller Gegner des Bioms in Level 1, allein gespielt. Was im Lauf des Runs dazukommt,
// rechnet gegner/steigerung.js. Zeiten stehen in den Dateien der Arten.
const STUFEN = ['schwach', 'mittel', 'zaeh'];
const stufen = (leben, schaden, tempo, radius = [18, 24, 31]) =>
  Object.fromEntries(STUFEN.map((s, i) => [s, { leben: leben[i], schaden: schaden[i], tempo: tempo[i], radius: radius[i] }]));

export const WERTE = {
  pilzkrieger: stufen([30, 50, 100], [10, 15, 25], [270, 235, 170]),
  sporenwerfer: stufen([22, 38, 75], [8, 12, 18], [215, 185, 140]),          // Schaden der Giftwolke pro Sekunde
  pilzschamane: stufen([22, 38, 75], [0, 0, 0], [220, 190, 150]),
  pilzmutter: stufen([55, 90, 170], [0, 0, 0], [90, 80, 65], [23, 27, 31]),
  teilpilz: stufen([28, 45, 85], [9, 13, 21], [260, 225, 165]),
  dornenschleuder: stufen([35, 55, 105], [7, 10, 16], [115, 100, 80]),        // Schaden pro Dorn
  rankenpeitscher: stufen([32, 52, 100], [9, 13, 22], [200, 175, 135]),
  wurzler: stufen([32, 52, 100], [12, 18, 28], [230, 200, 150]),
  bluetenauge: stufen([40, 65, 125], [9, 13, 21], [0, 0, 0]),
  blattwaechter: stufen([40, 65, 125], [9, 13, 21], [230, 205, 160]),
  leuchtmotte: stufen([16, 28, 55], [7, 11, 18], [290, 260, 220], [15, 19, 25]),
  giftschlange: stufen([25, 42, 85], [9, 13, 22], [320, 290, 235], [14, 18, 23]),
};

// Die Kleinen haben weniger. Sie lassen nichts fallen.
const kleiner = (von, leben, schaden, tempo, radius) => Object.fromEntries(STUFEN.map((s, i) => [s, { leben: Math.round(von[s].leben * leben), schaden: Math.round(von[s].schaden * schaden), tempo: von[s].tempo * tempo, radius: radius[i] }]));
WERTE.teilpilzKlein = kleiner(WERTE.teilpilz, 0.4, 0.6, 1.25, [12, 16, 20]);
WERTE.pilzling = stufen([7, 11, 19], [3, 5, 8], [430, 405, 370], [11, 13, 15]);         // sehr schnell, aber schwach (Wunsch von Nadu)
