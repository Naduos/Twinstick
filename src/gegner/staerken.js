// Leben, Schaden und Tempo der Nahkämpfer. Größere Gegner sind stärker.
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
