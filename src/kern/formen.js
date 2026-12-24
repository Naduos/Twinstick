// Schräge und runde Wände für Maps. Alles ohne sin/cos, damit es online auf jedem Rechner gleich ist.

// Wand mit beliebigen Ecken [{x, y}, ...], der Reihe nach am Rand entlang.
// Sie darf keine Einbuchtung haben. Eingebuchtete Formen aus mehreren Wänden zusammensetzen.
export function eckwand(ecken) {
  const kreuz = ecken.map((p, i) => {
    const q = ecken[(i + 1) % ecken.length], r = ecken[(i + 2) % ecken.length];
    return (q.x - p.x) * (r.y - q.y) - (q.y - p.y) * (r.x - q.x);
  });
  const flaeche = ecken.reduce((s, p, i) => {
    const q = ecken[(i + 1) % ecken.length];
    return s + p.x * q.y - q.x * p.y;
  }, 0);
  if (ecken.length < 3 || flaeche === 0) throw new Error('Eckwand braucht mindestens 3 Ecken und eine Fläche');
  if (kreuz.some((k) => k * flaeche < 0)) throw new Error('Eckwand darf keine Einbuchtung haben');
  const x = Math.min(...ecken.map((p) => p.x)), y = Math.min(...ecken.map((p) => p.y));
  return {
    x, y,                                                  // Rechteck drumherum, für die schnelle Suche
    b: Math.max(...ecken.map((p) => p.x)) - x,
    h: Math.max(...ecken.map((p) => p.y)) - y,
    // immer gleiche Drehrichtung, damit die Kollision weiß, wo außen ist
    ecken: (flaeche > 0 ? ecken : [...ecken].reverse()).map((p) => ({ x: p.x, y: p.y })),
  };
}

// Punkte auf einer Ellipse (rx = ry ergibt einen Kreis), im Kreis herum ab rechts über unten.
// proViertel: Punkte pro Viertel, mehr = runder.
export function ellipse(mx, my, rx, ry, proViertel = 8) {
  const viertel = [];
  for (let i = 0; i < proViertel; i++) {
    const u = i / proViertel, t = u * (0.7854 + 0.2146 * u * u);   // so sind alle Stücke fast gleich lang
    viertel.push([(1 - t * t) / (1 + t * t), (2 * t) / (1 + t * t)]);
  }
  const punkte = [];
  let drehe = ([a, b]) => [a, b];
  for (let v = 0; v < 4; v++) {
    for (const p of viertel) {
      const [a, b] = drehe(p);
      punkte.push({ x: mx + a * rx, y: my + b * ry });
    }
    const vorher = drehe;
    drehe = (p) => { const [a, b] = vorher(p); return [-b, a]; };
  }
  return punkte;
}
