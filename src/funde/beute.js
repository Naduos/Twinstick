// Was gefunden wird: Chancen für Gegner und Seltenheit. Alle Zahlen zum Anpassen stehen hier oben.
import { alleSorten, neuerGegenstand } from '../kern/gegenstaende.js';
import { waehle, zufall } from '../kern/zufall.js';
import { legeHin } from './boden.js';

// Chance, dass ein Gegner etwas fallen lässt. Ein Level hat etwa 86 Gegner, zusammen sind das rund 15 Funde.
export const VOM_GEGNER = { schwach: 0.1, mittel: 0.163, zaeh: 0.262 };

// Seltenheit in Prozent, im ersten und im letzten Level des Runs. Dazwischen steigt sie gleichmäßig, danach bleibt sie so.
export const LETZTES_LEVEL = 6;
export const LEGENDAER_AB = 4;         // erstes Level im zweiten Abschnitt, vorher gibt es nichts Legendäres
export const SELTEN = {
  gegner: {
    anfang: { haeufig: 88, selten: 11, meisterlich: 1, legendaer: 0 },
    ende: { haeufig: 45, selten: 35, meisterlich: 15, legendaer: 5 },
  },
  truhe: {
    anfang: { haeufig: 70, selten: 26, meisterlich: 4, legendaer: 0 },
    ende: { haeufig: 20, selten: 40, meisterlich: 28, legendaer: 12 },
  },
};
export const ANTEIL_TOOLS = 1 / 5;     // der Rest sind Erweiterungen

// Anteile der Seltenheiten in einem Level, zusammen 1
export function anteile(quelle, level) {
  const { anfang, ende } = SELTEN[quelle];
  const bei = (s, ab) => {             // steigt von Level "ab" bis zum letzten
    const weg = Math.max(0, Math.min(1, (level - ab) / (LETZTES_LEVEL - ab)));
    return (anfang[s] + (ende[s] - anfang[s]) * weg) / 100;
  };
  const selten = bei('selten', 1), meisterlich = bei('meisterlich', 1), legendaer = bei('legendaer', LEGENDAER_AB - 1);
  return { haeufig: 1 - selten - meisterlich - legendaer, selten, meisterlich, legendaer };
}

function seltenheit(z, quelle) {
  let rest = zufall(z.zufall), letzte;
  for (const [s, anteil] of Object.entries(anteile(quelle, z.level?.nummer ?? 1))) {
    if (!anteil) continue;               // sonst käme sie durch Rundung doch vor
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
