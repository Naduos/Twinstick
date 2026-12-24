// Feste Gruppen von Gegnern. Welche in welches Gebiet kommt, würfelt gegner.js.
//   fest    steht immer genau so da: [art, anzahl]
//   dazu    damit wird aufgefüllt, bis genug da sind, der Reihe nach
//   hinten  diese Arten stehen weiter weg vom Weg, auf dem man kommt
//   selten  kommt nicht zufällig, sondern nur an bestimmten Stellen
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
};

export const artenVon = (g) => new Set([...(g.fest ?? []).map(([art]) => art), ...g.dazu]);
