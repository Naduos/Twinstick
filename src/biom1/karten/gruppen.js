// Feste Gruppen von Gegnern. Welche in welches Gebiet kommt, würfelt gegner.js.
//   fest    steht immer genau so da: [art, anzahl]
//   dazu    damit wird aufgefüllt, bis genug da sind, der Reihe nach
//   hinten  diese Arten stehen weiter weg vom Weg, auf dem man kommt
//   selten  kommt nicht zufällig, sondern nur an bestimmten Stellen
//   ab      nur, wenn für die Gruppe mindestens so viele Gegner da sind
//   hoechstens   mehr werden es in dieser Gruppe nicht, für den Rest kommt eine andere dazu
//   wo      0 = am Anfang des Levels, 1 = am Ausgang: Dort kommt sie am häufigsten vor
// Fünf Maden zählen wie ein Gegner, darum steht hier immer ein Fünferpack.
export const GRUPPEN = {
  1: {
    schrottfeld: { dazu: ['biom1-roller', 'biom1-schuetze'] },
    stromfalle: { fest: [['biom1-kabelpaar', 2]], dazu: ['biom1-kampfbot'] },
    sprengtrupp: { fest: [['biom1-werfer', 1]], dazu: ['biom1-tankbot', 'biom1-tankbot', 'biom1-werfer'], hinten: ['biom1-werfer'] },
    ersatzteillager: { dazu: ['biom1-zerleger', 'biom1-roller'] },
    schwarm: { fest: [['biom1-werfer', 1]], dazu: ['biom1-kampfbot'], hinten: ['biom1-werfer'] },
    doppelkabel: { fest: [['biom1-kabelpaar', 4], ['biom1-schuetze', 1]], dazu: ['biom1-schuetze'], ab: 5 },
    koloss: { fest: [['biom1-koloss', 1]], dazu: ['biom1-kampfbot'], selten: true },
    kolossSchatz: { fest: [['biom1-koloss', 1]], dazu: ['biom1-kampfbot', 'biom1-tankbot'], selten: true },
  },
  2: {
    rudel: { fest: [['biom1-loewe', 2]], dazu: ['biom1-loewe'], hoechstens: 3, wo: 0.6 },
    hinterhalt: { dazu: ['biom1-tausendfuesser', 'biom1-skorpion'], hoechstens: 8, wo: 0.9 },
    madenflut: { fest: [['biom1-befallener', 1], ['biom1-maden', 2]], dazu: ['biom1-maden'], hoechstens: 4, wo: 1 },
    trupp: { fest: [['biom1-befallener', 1]], dazu: ['biom1-kampfbot2', 'biom1-kampfbot2', 'biom1-befallener'], wo: 0 },
    treibjagd: { fest: [['biom1-kabelpaar2', 2], ['biom1-maden', 2]], dazu: ['biom1-maden'], hoechstens: 5, wo: 0.35 },
    jaeger: { fest: [['biom1-loewe', 1], ['biom1-skorpion', 2]], dazu: ['biom1-skorpion'], hoechstens: 3, wo: 0.7 },
    koloss: { fest: [['biom1-koloss2', 1]], dazu: ['biom1-kampfbot2'], selten: true },
  },
};

export const artenVon = (g) => new Set([...(g.fest ?? []).map(([art]) => art), ...g.dazu]);
