// Meldet einen Gegner dieses Bioms an. Leben und Schaden stehen in den Dateien so, wie sie im jeweiligen Level gelten,
// allein gespielt. gegner/steigerung.js rechnet aber von Level 1 des Runs aus hoch, darum wird das hier zurückgerechnet.
import { gegnerArt } from '../../kern/gegner/arten.js';

const steigt = (level, amEnde) => 1 + ((amEnde - 1) * (level + 2)) / 5;      // Level 1 dieses Bioms ist Level 4 im Run

const eigene = new Map();

// Jeder Gegner hat nur eine Stärke, darum stehen dreimal dieselben Werte da.
// zaehlt: 'schwach', 'mittel' oder 'zaeh' sagt nur, wie oft er etwas fallen lässt und wie tief sein Ende klingt
export function eigenerGegner({ level, leben, schaden, tempo, radius, zaehlt = 'mittel', ...art }) {
  const werte = { leben: leben / steigt(level, 2), schaden: schaden / steigt(level, 1.2), tempo, radius };
  eigene.set(art.name, { zaehlt, level });
  gegnerArt({ biom: 'biom1', auftritt: ['kokon'], staerken: { schwach: werte, mittel: werte, zaeh: werte }, ...art });
}

export const staerkeVon = (art) => eigene.get(art)?.zaehlt;
export const levelVon = (art) => eigene.get(art)?.level;
