// Aussehen des Spieler-Roboters in Bildpunkten, nach rechts zeigend.
import { baue } from '../kern/pixel/figur.js';
import { LEISTEN, setzeLichter } from './lichter.js';
import { halterungen, toolteile } from './slotteile.js';

export const BILD = 36;                // so breit und hoch ist das Bild des Oberkörpers

const wrack = (teile) => teile.map((t) => ({ ...t, ton: Math.max(0, t.ton - 2), flach: false, farbe: t.flach ? 'kette' : t.farbe }));

// lauf: 0 bis 2, bewegt die Glieder der Ketten
export function fahrwerk(farbe, lauf, tot) {
  const teile = [];
  for (const s of [-1, 1]) {
    teile.push({ form: 'kasten', x: 0, y: s * 8, b: 21, h: 6, ecke: 1.5, farbe: 'kette', ton: 3 });
    for (let x = -9 + lauf; x < 10; x += 3) teile.push({ form: 'kasten', x, y: s * 8, b: 1.1, h: 5, farbe: 'kette', ton: 5, flach: true });
  }
  teile.push(
    { form: 'kasten', x: 0, y: 0, b: 18, h: 12, ecke: 2, farbe: 'metall', ton: 2, rost: 0.35 },
    { form: 'kasten', x: 8, y: 0, b: 2, h: 7, farbe, ton: 4, flach: true },
    { form: 'kasten', x: -7, y: 0, b: 2, h: 7, farbe: 'metall', ton: 0, flach: true },
  );
  return tot ? wrack(teile) : teile;
}

// slots: Ausrüstung des Spielers, ohne sie sind alle Halterungen leer
// bilder: Nummern der Animationen aus animationen(). Bei der Standardwaffe ist es der Rückstoß in Bildpunkten.
export function oberkoerper(farbe, tot, slots = null, bilder = {}) {
  const zurueck = bilder.standardwaffe ?? 0;
  const teile = [
    ...halterungen(farbe),
    ...toolteile(slots, bilder),
    { form: 'kasten', x: 10 - zurueck, y: 0.5, b: 11, h: 5, farbe: 'metall', ton: 3 },                     // Standardwaffe
    { form: 'kreis', r: 6.2, farbe: 'metall', ton: 3, rund: true },
    { form: 'kasten', x: 3, y: 0, b: 4, h: 4.6, ecke: 1, farbe: 'metall', ton: 1 },
    { form: 'kasten', x: 4.5 - zurueck, y: 0.5, b: 5, h: 5, farbe: 'metall', ton: 0, flach: true },          // Fassung für das große Licht
    { ...LEISTEN.standardwaffe, x: LEISTEN.standardwaffe.x - zurueck },
    { form: 'kreis', x: 0.4, r: 2.9, farbe, ton: 3, flach: true },
    { form: 'kreis', x: 0.4, r: 1.7, farbe, ton: 5, flach: true },
  ];
  return tot ? wrack(teile) : teile;
}

// Fertig gedrehter Oberkörper mit Lichtern. Am Wrack sind sie aus.
export function oberkoerperbild(farbe, tot, slots, winkel, bilder = {}) {
  const bild = baue(BILD, BILD, oberkoerper(farbe, tot, slots, bilder), winkel);
  return tot ? bild : setzeLichter(bild, slots, winkel, bilder.standardwaffe ?? 0);
}
