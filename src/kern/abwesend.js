// Online-Abbruch: Einer spielt allein weiter, der andere kommt vielleicht zurück und steigt dann im nächsten Level ein.
//
// z.abwesend = null oder {
//   platz     wer fehlt
//   spieler   sein Roboter, genau so wie beim Abbruch. null, wenn er in diesem Run nicht mehr einsteigt:
//             Der andere hat allein neu angefangen, oder der Run ist schon zu Ende
//   da        true, wenn er wieder verbunden ist und zuschaut
// }
// z.countdown: so viele Schritte steht das Spiel noch, nachdem beide wieder da sind.
import { melde } from './systeme.js';

export const COUNTDOWN = 180;          // 3 Sekunden

// Mitten im Run geht sein Roboter samt Ausrüstung weg, und der Run zählt für keinen Rekord mehr.
export function nimmHeraus(z, platz) {
  const spieler = z.phase === 'laeuft' ? z.spieler.find((s) => s.platz === platz) ?? null : null;
  z.abwesend = { platz, spieler, da: false };
  z.countdown = 0;
  if (!spieler) return;
  z.run.gilt = false;
  z.spieler = z.spieler.filter((s) => s !== spieler);
  melde(z, 'spielerWeg', { spieler });
}

// Er ist wieder verbunden: Fehlt er im Run, schaut er erst zu. Stand das Spiel solange, geht es nach dem Countdown weiter.
export function empfange(z, platz) {
  if (!z.abwesend && !z.spieler.some((s) => s.platz === platz)) z.abwesend = { platz, spieler: null, da: false };
  if (z.abwesend) z.abwesend.da = true;
  else if (z.phase === 'laeuft' && !z.pause) z.countdown = COUNTDOWN;
}

// Kurz bevor die neue Map gilt, damit Gegner, Startplätze und Leben schon mit ihm rechnen.
export function holeZurueck(z) {
  const { spieler, da } = z.abwesend ?? {};
  if (!spieler || !da) return false;
  z.abwesend = null;
  z.spieler = [...z.spieler, spieler].sort((a, b) => a.platz - b.platz);
  melde(z, 'spielerZurueck', { spieler });
  return true;
}
