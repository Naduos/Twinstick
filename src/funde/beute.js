// Was gefunden wird: Chancen für Gegner und Seltenheit. Alle Zahlen zum Anpassen stehen hier oben.
import { findbareSorten, neuerGegenstand } from '../kern/gegenstaende.js';
import { station } from '../kern/run.js';
import { waehle, zufall } from '../kern/zufall.js';
import { legeHin } from './boden.js';
import { vomBoss } from './einzigartig.js';

// Chance, dass ein Gegner etwas fallen lässt. Level 1 hat etwa 60 Gegner, zusammen sind das rund 15 Funde.
export const VOM_GEGNER = { schwach: 0.145, mittel: 0.236, zaeh: 0.38 };
// Hat ein Level mehr Gegner, sinkt die Chance pro Gegner. Es gibt dann trotzdem etwas mehr Funde:
// bei doppelt so vielen Gegnern ein Drittel mehr, also rund 20 von Gegnern und 5 aus Truhen.
export const NORMAL_VIELE = 60;
export const MEHR_BEI_DOPPELT = 1 / 3;

// Was ein besiegter Boss fallen lässt, außer dem letzten: nur Erweiterungen, mit jedem Abschnitt bessere
export const BOSS_FUNDE = 2;
export const VOM_BOSS = [               // Boss am Ende von Abschnitt 1, 2 und 3
  { selten: 0.7, meisterlich: 0.3 },
  { selten: 0.4, meisterlich: 0.5, legendaer: 0.1 },
  { selten: 0.1, meisterlich: 0.6, legendaer: 0.3 },
];

// Seltenheit in Prozent, in Level 1 und Level 6. Dazwischen steigt sie gleichmäßig und danach bis Level 9 genauso weiter.
// Reicht häufig dafür nicht mehr aus, wird selten weniger: Truhen in Level 9 haben 0, 34, 42 und 24 %.
export const STEIGT_BIS = 6;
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
  const bei = (s, ab) => {             // steigt ab Level "ab"
    const weg = Math.max(0, (level - ab) / (STEIGT_BIS - ab));
    return (anfang[s] + (ende[s] - anfang[s]) * weg) / 100;
  };
  const meisterlich = bei('meisterlich', 1), legendaer = bei('legendaer', LEGENDAER_AB - 1);
  const selten = Math.min(bei('selten', 1), 1 - meisterlich - legendaer);
  return { haeufig: Math.max(0, 1 - selten - meisterlich - legendaer), selten, meisterlich, legendaer };
}

function seltenheit(z, verteilung) {
  let rest = zufall(z.zufall), letzte;
  for (const [s, anteil] of Object.entries(verteilung)) {
    if (!anteil) continue;               // sonst käme sie durch Rundung doch vor
    letzte = s;
    if ((rest -= anteil) < 0) break;
  }
  return letzte;
}

// Ein zufälliger Fund, oder null, wenn noch kein Gegenstand angemeldet ist.
export function neueBeute(z, quelle) {
  const tools = [...findbareSorten(z, 'schulter'), ...findbareSorten(z, 'ruecken')], erweiterungen = findbareSorten(z, 'erweiterung');
  const [zuerst, sonst] = zufall(z.zufall) < ANTEIL_TOOLS ? [tools, erweiterungen] : [erweiterungen, tools];
  const sorten = zuerst.length ? zuerst : sonst;
  return sorten.length ? neuerGegenstand(z, waehle(z.zufall, sorten), seltenheit(z, anteile(quelle, station(z).levelImRun))) : null;
}

// Alle Gegner eines Levels, auch die, die in Türräumen erst noch auftauchen
const gegnerImLevel = ({ welt }) => welt.gegnerplaetze.length
  + (welt.tuerraeume ?? []).reduce((summe, t) => summe + t.wellen.flat().length, 0);

export function wenigerBeiVielen(anzahl) {
  const mal = anzahl / NORMAL_VIELE;
  return mal <= 1 ? 1 : (1 + (mal - 1) * MEHR_BEI_DOPPELT) / mal;
}

export function beuteVomGegner(z, { ziel }) {
  if (ziel.team !== 'gegner' || z.welt.boss) return;               // im Bosskampf gibt es von Gegnern nur Heilung
  if (zufall(z.zufall) >= (VOM_GEGNER[ziel.staerke] ?? 0) * wenigerBeiVielen(gegnerImLevel(z))) return;
  const gegenstand = neueBeute(z, 'gegner');
  if (gegenstand) legeHin(z, { gegenstand, x: ziel.x, y: ziel.y });
}

// Nach dem letzten Boss ist der Run gewonnen, da nützen Funde nichts mehr.
export function beuteVomBoss(z, { x, y, letzter }) {
  const sorten = findbareSorten(z, 'erweiterung');
  if (letzter) return;
  const besonders = vomBoss(z);
  if (besonders) legeHin(z, { gegenstand: besonders, x, y });
  if (!sorten.length) return;
  const verteilung = VOM_BOSS[station(z).abschnitt - 1];
  for (let i = 0; i < BOSS_FUNDE; i++) legeHin(z, { gegenstand: neuerGegenstand(z, waehle(z.zufall, sorten), seltenheit(z, verteilung)), x, y });
}
