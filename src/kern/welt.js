// Eine Welt ist: { breite, hoehe, start: {x, y}, waende: [{x, y, b, h}] }
const DICKE = 40;

// Leerer Raum zum Testen, bis der Bereich "level" echte Maps erzeugt.
export function leererRaum(breite = 2560, hoehe = 1440) {
  return {
    breite, hoehe,
    start: { x: breite / 2, y: hoehe / 2 },
    waende: [
      { x: 0, y: 0, b: breite, h: DICKE },
      { x: 0, y: hoehe - DICKE, b: breite, h: DICKE },
      { x: 0, y: DICKE, b: DICKE, h: hoehe - 2 * DICKE },
      { x: breite - DICKE, y: DICKE, b: DICKE, h: hoehe - 2 * DICKE },
    ],
  };
}

const startplatz = (z, platz) => ({ x: z.welt.start.x + (platz ? 45 : -45), y: z.welt.start.y });

// Setzt eine neue Map ein und stellt alle Spieler an den Start.
export function setzeWelt(z, welt) {
  z.welt = welt;
  for (const s of z.spieler) {
    const p = startplatz(z, s.platz);
    s.x = s.altX = p.x; s.y = s.altY = p.y;
  }
}

// Neue Spieler erscheinen beim Mitspieler, sonst am Start.
export function platzFuerNeuen(z, platz) {
  const anderer = z.spieler[0];
  return anderer ? { x: anderer.x, y: anderer.y } : startplatz(z, platz);
}
