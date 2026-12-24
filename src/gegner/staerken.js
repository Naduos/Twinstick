// Leben, Schaden und Tempo der Nahkämpfer in Level 1, allein gespielt. Größere Gegner sind stärker.
// Was im Lauf des Runs dazukommt, steht in steigerung.js.
export const STAERKEN = {
  schwach: { leben: 30, schaden: 10, tempo: 280, radius: 18 },
  mittel: { leben: 50, schaden: 15, tempo: 240, radius: 24 },
  zaeh: { leben: 100, schaden: 25, tempo: 170, radius: 31 },
};

// Fernkämpfer halten weniger aus und sind etwas langsamer.
export const FERNKAMPF = {
  schwach: { leben: 20, schaden: 8, tempo: 240, radius: 18 },
  mittel: { leben: 35, schaden: 12, tempo: 205, radius: 24 },
  zaeh: { leben: 70, schaden: 20, tempo: 145, radius: 31 },
};

// Explodierer: reichweite = so weit geht die Explosion von der Mitte aus. Ein Roboter ist 52 breit.
export const EXPLODIERER = {
  schwach: { leben: 20, schaden: 20, tempo: 300, radius: 18, reichweite: 104 },
  mittel: { leben: 35, schaden: 30, tempo: 260, radius: 24, reichweite: 130 },
  zaeh: { leben: 70, schaden: 45, tempo: 190, radius: 31, reichweite: 156 },
};
