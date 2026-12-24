// Wie viel stärker die Gegner im Lauf des Runs werden. Alle Zahlen zum Anpassen stehen hier oben.
import { station } from '../kern/run.js';
import { artVon } from '../kern/gegner/arten.js';

export const STEIGT_BIS = 6;           // in diesem Level gelten LEBEN_AM_ENDE und SCHADEN_AM_ENDE, danach steigt es genauso weiter
export const LEBEN_AM_ENDE = 2;        // so viel Mal so viel Leben wie im ersten Level
export const SCHADEN_AM_ENDE = 1.2;
export const LEBEN_ZU_ZWEIT = 1.3;     // zählt, wer den Run mitspielt, auch wenn er gerade tot ist

// Farbreihe des Panzers in Abschnitt 1, 2, ...
const PANZER = ['gegner', 'violett'];

// Von Level zu Level steigt alles gleichmäßig.
const steigt = (z, amEnde) => 1 + ((amEnde - 1) * (station(z).levelImRun - 1)) / (STEIGT_BIS - 1);

// Aus den Grundwerten einer Stärke werden die Werte für das jetzige Level.
export const werteJetzt = (z, werte) => ({
  ...werte,
  leben: werte.leben * steigt(z, LEBEN_AM_ENDE) * (z.spieler.length > 1 ? LEBEN_ZU_ZWEIT : 1),
  schaden: werte.schaden * steigt(z, SCHADEN_AM_ENDE),
  panzer: PANZER[Math.min(station(z).abschnitt, PANZER.length) - 1],
});

function malLeben(z, faktor) {
  for (const g of z.gegner) if (artVon(g)) { g.leben *= faktor; g.maxLeben *= faktor; }
}

// Die Gegner von Level 1 stehen schon da, bevor der zweite Spieler dazukommt.
export function zweiterDabei(z) {
  if (z.spieler.length === 2) malLeben(z, LEBEN_ZU_ZWEIT);
}

// Nach einem Online-Abbruch spielt einer allein weiter. Wer angeschlagen ist, behält denselben Anteil am Leben.
export const zweiterWeg = (z) => malLeben(z, 1 / LEBEN_ZU_ZWEIT);
