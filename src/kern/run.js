// Der ganze Run: welche Station gerade dran ist, was besiegt wurde und wann er gewonnen ist.
//
// Ein Run besteht aus Stationen: In jedem Abschnitt kommen erst die Level, dann der Boss.
// Mit jeder neuen Map geht es von selbst eine Station weiter, niemand muss mitzählen.
//
// z.run = {
//   nummer    Station, ab 1. Was das ist, sagt station(z)
//   besiegt   so viele Gegner sind in diesem Run schon besiegt
//   siegAm    Schritt, in dem der letzte Boss starb, sonst null. Ab dann nimmt kein Spieler mehr Schaden
//   gilt      false, wenn an der Stelle eines Bosses eine normale Map kam. Dann zählt der Run nicht für Rekorde
// }
import { melde, system } from './systeme.js';

export const ABSCHNITTE = 2, LEVEL_PRO_ABSCHNITT = 3;
const PRO_ABSCHNITT = LEVEL_PRO_ABSCHNITT + 1;
export const STATIONEN = ABSCHNITTE * PRO_ABSCHNITT;
export const SIEG_NACH = 180;         // Schritte vom Tod des letzten Bosses bis zum Sieg: 3 Sekunden

export const neuerRunstand = () => ({ nummer: 0, besiegt: 0, siegAm: null, gilt: true });

// Was ein Spieler im Run geschafft hat, steht in spieler.bilanz: besiegte Gegner, gemachter und
// genommener Schaden in Leben und wie oft er gestorben ist.
export const leereBilanz = () => ({ besiegt: 0, gemacht: 0, genommen: 0, tode: 0 });
const werWar = (z, id) => z.spieler.find((s) => s.id === id);

// Beschreibt eine Station:
//   abschnitt     ab 1
//   art           'level' oder 'boss'
//   level         im Abschnitt, ab 1. Beim Boss das letzte davor
//   levelImRun    über alle Abschnitte gezählt, ab 1. Gut für alles, was im Lauf des Runs schwerer wird
//   letzte        true beim letzten Boss
export function stationVon(nummer) {
  const n = Math.max(1, Math.min(STATIONEN, nummer)) - 1, abschnitt = Math.floor(n / PRO_ABSCHNITT), stelle = n % PRO_ABSCHNITT;
  const level = Math.min(stelle + 1, LEVEL_PRO_ABSCHNITT);
  return {
    abschnitt: abschnitt + 1, art: stelle < LEVEL_PRO_ABSCHNITT ? 'level' : 'boss', level,
    levelImRun: abschnitt * LEVEL_PRO_ABSCHNITT + level, letzte: n === STATIONEN - 1,
  };
}

export const station = (z) => stationVon(z.run.nummer);
// Was nach der jetzigen Station kommt, oder null nach dem letzten Boss
export const naechsteStation = (z) => (z.run.nummer < STATIONEN ? stationVon(z.run.nummer + 1) : null);

// Nummer der Boss-Station eines Abschnitts
export const bossStation = (abschnitt) => abschnitt * PRO_ABSCHNITT;

// Ruft der Kern bei jeder neuen Map auf.
export function geheWeiter(z) {
  z.run.nummer++;
  if ((station(z).art === 'boss') !== !!z.welt.boss) z.run.gilt = false;
}

export const gewonnen = (z) => z.run.siegAm !== null && z.schritt >= z.run.siegAm + SIEG_NACH;

// z.boss = null oder { sorte, ids, weg }: ids sind alle Teile des Bosses, die noch leben, weg die vollen Leben der besiegten.
system({
  name: 'run',
  reihenfolge: 0,
  bei: {
    getroffen(z, { ziel, weg, von }) {
      if (ziel.team === 'spieler') { ziel.bilanz.genommen += weg; return; }
      const s = werWar(z, von);
      if (s) s.bilanz.gemacht += weg;
    },
    gestorben(z, { ziel, von }) {
      if (ziel.team === 'spieler') ziel.bilanz.tode++;
      if (ziel.team !== 'gegner') return;
      z.run.besiegt++;
      const s = werWar(z, von);
      if (s) s.bilanz.besiegt++;
      if (!z.boss?.ids.includes(ziel.id)) return;
      z.boss.ids = z.boss.ids.filter((id) => id !== ziel.id);
      z.boss.weg += ziel.maxLeben;
      if (z.boss.ids.length) return;
      const { letzte } = station(z);
      if (letzte) z.run.siegAm = z.schritt;
      melde(z, 'bossBesiegt', { sorte: z.boss.sorte, x: ziel.x, y: ziel.y, von, letzter: letzte });
    },
  },
});
