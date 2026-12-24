// Hier meldet sich jeder Bereich an. Felder (alle außer name freiwillig):
//   name          Name des Bereichs
//   reihenfolge   kleinere Zahlen rechnen zuerst
//   start(z)                       einmal beim Spielstart
//   neuerSpieler(z, spieler)       wenn jemand mitspielt
//   schritt(z, eingaben)           60 Mal pro Sekunde: Spielregeln
//   pause(z, eingaben)             statt schritt, solange das Spiel angehalten ist, siehe lauf.js
//   menue(z, eingaben)             im Startmenü und nach Sieg oder Niederlage, denn dann läuft kein schritt, siehe lauf.js
//   steht(z, eingabe, neu)         nur online und nur an diesem Computer, solange das Spiel wegen eines Abbruchs steht.
//                                  neu sind die gerade gedrückten Tasten. z hier nie ändern, siehe netz/abbruch.js
//   bei: { ereignis(z, daten) }    reagiert auf melde(z, 'ereignis', daten)
//   zeichnen: [{ ebene, fest, male(ctx, z, bild) }]   nur malen, z nie ändern
const systeme = [];

export function system(s) {
  if (systeme.some((a) => a.name === s.name)) throw new Error(`System "${s.name}" gibt es schon`);
  systeme.push(s);
  systeme.sort((a, b) => (a.reihenfolge ?? 100) - (b.reihenfolge ?? 100) || (a.name < b.name ? -1 : 1));
}

export const alleSysteme = () => systeme;

// So sprechen Bereiche miteinander, ohne sich gegenseitig zu importieren.
export function melde(z, ereignis, daten) {
  for (const s of systeme) s.bei?.[ereignis]?.(z, daten);
}
