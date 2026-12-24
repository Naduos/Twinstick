// Lichter auf den Modulen: ein größeres für die Seltenheit, daneben eine Reihe kleiner für die Erweiterungen.
// Sie werden erst nach dem Drehen gesetzt. So ist jedes Licht in jeder Richtung gleich groß und scharf.
import { SELTENHEITEN } from '../kern/gegenstaende.js';
import { REIHEN } from '../kern/pixel/farben.js';

const PLAETZE = [0, 1, 2, 3, 4];       // mehr als 5 Erweiterungen passen nirgends hinein
const reihe = (von, schritt) => PLAETZE.map((i) => [von[0] + schritt[0] * i, von[1] + schritt[1] * i]);

// Feste Plätze in Bildpunkten, unbewegt nach rechts zeigend. gross: Seltenheit, klein: Erweiterungen
export const LICHTER = {
  standardwaffe: { gross: [4.5, 0.5], klein: reihe([7.5, 0.5], [2, 0]) },
  schulterL: { gross: [-4.5, -9.5], klein: reihe([-1.5, -9.5], [2, 0]) },
  schulterR: { gross: [-4.5, 9.5], klein: reihe([-1.5, 9.5], [2, 0]) },
  ruecken: { gross: [-10.5, -5], klein: reihe([-10.5, -2], [0, 2]) },
};

// Dunkle Leiste unter den Lichtern, damit sie auf jedem Tool gut zu sehen sind
const leiste = (x, y, b, h) => ({ form: 'kasten', x, y, b, h, ecke: 0.8, farbe: 'metall', ton: 1, flach: true });
export const LEISTEN = {
  standardwaffe: leiste(9.5, 0.5, 13, 3),
  schulterL: leiste(0.6, -9.5, 13.4, 3),
  schulterR: leiste(0.6, 9.5, 13.4, 3),
  ruecken: leiste(-10.5, 0.1, 3, 13.4),
};

// Setzt die Lichter in ein fertiges Bild { b, h, farben }, das um winkel gedreht ist.
// zurueck: Rückstoß der Standardwaffe, ihre Lichter gehen mit.
export function setzeLichter(bild, slots, winkel, zurueck = 0) {
  const { b, h, farben } = bild, cos = Math.cos(winkel), sin = Math.sin(winkel);
  const punkt = ([x, y], stufe, gross) => {
    const { farbe: name } = SELTENHEITEN[stufe], farbe = REIHEN[name], hell = name === 'metall' ? 5 : 4;   // Grau geht sonst im Metall unter
    const px = Math.floor(x * cos - y * sin + b / 2), py = Math.floor(x * sin + y * cos + h / 2);
    if (!gross) { farben[py * b + px] = farbe[hell]; return; }
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) farben[(py + dy) * b + px + dx] = farbe[dx || dy ? 4 : 5];
  };
  for (const [slot, { gross, klein }] of Object.entries(LICHTER)) {
    const g = slots[slot];
    if (!g) continue;
    const mit = ([x, y]) => [slot === 'standardwaffe' ? x - zurueck : x, y];
    punkt(mit(gross), g.seltenheit, true);
    g.erweiterungen.slice(0, klein.length).forEach((e, i) => punkt(mit(klein[i]), e.seltenheit, false));
  }
  return bild;
}
