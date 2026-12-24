// Nach einem Abbruch halten beide denselben Raum offen. Damit klar ist, wer zu wem kommt, sagt jeder seine Lage:
//   platz    welcher Spieler an diesem Computer sitzt
//   allein   er spielt schon allein weiter
//   start    er ist im Startmenü und wartet dort im Raum
// Wer zum anderen kommt, bekommt dessen Spielstand. Der andere behält seinen.

// Muss ich zum anderen? Wer noch wartet, kommt zu dem, der schon allein spielt oder im Raum ist. Warten beide, oder sind
// beide im Raum, kommt Spieler 2 zu Spieler 1. Wer allein spielt, bleibt bei seinem Run.
export function wirdGast(meine, andere) {
  if (!andere || meine.platz === andere.platz) return false;
  if (meine.start) return andere.start && meine.platz === 1;
  if (meine.allein) return false;
  return andere.start || andere.allein || meine.platz === 1;
}

// Welchen Platz bekommt, wer zu jemandem in dieser Lage kommt? Im Raum ist der, der ihn offen hält, immer Spieler 1.
export const platzBei = (lage) => (!lage || lage.start ? 1 : 1 - lage.platz);
