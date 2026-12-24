// Was gefunden wird: Chancen für Gegner und Seltenheit. Alle Zahlen zum Anpassen stehen hier oben.
import { alleSorten, neuerGegenstand } from '../kern/gegenstaende.js';
import { waehle, zufall } from '../kern/zufall.js';
import { legeHin } from './boden.js';

// Chance, dass ein Gegner etwas fallen lässt. Ein Level hat etwa 86 Gegner, zusammen sind das rund 5 Funde.
export const VOM_GEGNER = { schwach: 0.033, mittel: 0.054, zaeh: 0.087 };

// Seltenheit im ersten Level, in Prozent. Vorläufig: Später sollen seltene Funde am Anfang noch seltener sein.
export const SELTEN = {
  gegner: { haeufig: 65, selten: 27, meisterlich: 7, legendaer: 1 },
  truhe: { haeufig: 35, selten: 42, meisterlich: 18, legendaer: 5 },
};
// So viel mal wahrscheinlicher wird eine Stufe mit jedem weiteren Level.
export const STEIGERUNG = { haeufig: 1, selten: 1.1, meisterlich: 1.2, legendaer: 1.25 };
export const ANTEIL_TOOLS = 1 / 3;     // der Rest sind Erweiterungen

// Anteile der Seltenheiten in einem Level, zusammen 1
export function anteile(quelle, level) {
  const gewicht = { ...SELTEN[quelle] };
  for (let n = 1; n < level; n++) for (const s in gewicht) gewicht[s] *= STEIGERUNG[s];
  const summe = Object.values(gewicht).reduce((a, b) => a + b);
  return Object.fromEntries(Object.entries(gewicht).map(([s, w]) => [s, w / summe]));
}

function seltenheit(z, quelle) {
  let rest = zufall(z.zufall), letzte;
  for (const [s, anteil] of Object.entries(anteile(quelle, z.level?.nummer ?? 1))) {
    letzte = s;
    if ((rest -= anteil) < 0) break;
  }
  return letzte;
}

// Ein zufälliger Fund, oder null, wenn noch kein Gegenstand angemeldet ist.
export function neueBeute(z, quelle) {
  const tools = [...alleSorten('schulter'), ...alleSorten('ruecken')], erweiterungen = alleSorten('erweiterung');
  const [zuerst, sonst] = zufall(z.zufall) < ANTEIL_TOOLS ? [tools, erweiterungen] : [erweiterungen, tools];
  const sorten = zuerst.length ? zuerst : sonst;
  return sorten.length ? neuerGegenstand(z, waehle(z.zufall, sorten), seltenheit(z, quelle)) : null;
}

export function beuteVomGegner(z, { ziel }) {
  if (ziel.team !== 'gegner' || zufall(z.zufall) >= (VOM_GEGNER[ziel.staerke] ?? 0)) return;
  const gegenstand = neueBeute(z, 'gegner');
  if (gegenstand) legeHin(z, { gegenstand, x: ziel.x, y: ziel.y });
}
