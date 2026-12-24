// Feste Gruppen von Gegnern. Welche in welches Gebiet kommt, würfelt gegner.js.
//   fest    steht immer genau so da: [art, anzahl]
//   dazu    damit wird aufgefüllt, bis genug da sind, der Reihe nach
//   hinten  diese Arten stehen weiter weg vom Weg, auf dem man kommt
//   selten  kommt nicht zufällig, sondern nur an bestimmten Stellen
//   manchmal  diese Art steht ab und zu dabei, dafür fehlt der Letzte
//   mit     diese Gruppen passen dazu, sonst alle, mit denen sie eine Art gemeinsam hat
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
  3: {
    jagdtrupp: { fest: [['biom1-krieger', 1], ['biom1-spucker', 1]], dazu: ['biom1-krieger', 'biom1-krieger', 'biom1-spucker'], hinten: ['biom1-spucker'], manchmal: 'biom1-kultist', hoechstens: 5, wo: 0.6 },
    brutkammer: { fest: [['biom1-arbeiterin', 1], ['biom1-larven', 1]], dazu: ['biom1-larven'], hinten: ['biom1-arbeiterin'], hoechstens: 3, selten: true, mit: ['jagdtrupp', 'kaeferplage', 'drohnenrotte'] },
    kaeferplage: { dazu: ['biom1-rollkaefer', 'biom1-springkaefer'], wo: 0.2 },
    kaeferwerfer: { fest: [['biom1-kaeferwerfer', 1], ['biom1-krieger', 2]], dazu: ['biom1-krieger'], hinten: ['biom1-kaeferwerfer'], manchmal: 'biom1-kultist', hoechstens: 3, wo: 0.9 },
    drohnenrotte: { fest: [['biom1-drohne', 2], ['biom1-springkaefer', 1]], dazu: ['biom1-springkaefer', 'biom1-springkaefer', 'biom1-drohne'], hoechstens: 6, wo: 1 },
    bautrupp: { fest: [['biom1-arbeiterin', 1]], dazu: ['biom1-rollkaefer', 'biom1-rollkaefer', 'biom1-rollkaefer', 'biom1-arbeiterin'], hinten: ['biom1-arbeiterin'], hoechstens: 5, wo: 0 },
    diener: { dazu: ['biom1-springkaefer', 'biom1-rollkaefer'], hoechstens: 5, selten: true, mit: ['jagdtrupp', 'kaeferwerfer'] },
  },
};

// Wellen in den Beutekammern der Reihe nach. Ohne eigene Liste würfelt gegner.js.
export const WELLEN = {
  3: [
    { dazu: ['biom1-springkaefer', 'biom1-rollkaefer'] },
    { dazu: ['biom1-krieger', 'biom1-spucker', 'biom1-krieger'] },
    { fest: [['biom1-drohne', 1]], dazu: ['biom1-drohne', 'biom1-springkaefer', 'biom1-springkaefer'] },
  ],
};

export const artenVon = (g) => new Set([...(g.fest ?? []).map(([art]) => art), ...g.dazu]);
