// Ankunft und Ausgang: gerade Nischen in der Wand. kante ist, wo die Wand beginnt, mitte die Stelle quer dazu, beides durch 40 teilbar.
export const TIEF = 200;
const TUER = 40;
export const NACH = [[1, 0], [0, 1], [-1, 0], [0, -1]];                 // Richtung jeder seite: rechts, unten, links, oben

// hinein: so weit reicht der freie Platz davor in den Raum
export function nische({ zweck, raum, seite, kante, mitte, breit, hinein }) {
  const vor = seite < 2 ? 1 : -1, quer = seite % 2;
  const kasten = (von, bis) => {
    const a = Math.min(kante + vor * von, kante + vor * bis), l = bis - von;
    return quer ? { x: mitte - breit / 2, y: a, b: breit, h: l } : { x: a, y: mitte - breit / 2, b: l, h: breit };
  };
  return {
    aufzug: { zweck, raum, seite, ...kasten(TUER, TUER + TIEF), tuer: kasten(0, TUER) },
    formen: [{ art: 'kasten', ...kasten(0, TUER + TIEF), hart: true, vorrang: 1 }, { art: 'kasten', ...kasten(-hinein, 0), gebiet: raum, hart: true },
      { art: 'kasten', ...kasten(-hinein, TUER + TIEF), hart: true, naht: true }],
    vor: kasten(-hinein, 0),
  };
}
