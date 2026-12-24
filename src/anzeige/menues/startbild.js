// Startmenü und Beitritt, dahinter die beiden Zellen.
import { SPIELERREIHE } from '../../kern/pixel/farben.js';
import { textbreite } from '../../kern/pixel/schrift.js';
import { PLAETZE } from '../../kern/werte.js';
import { MITTE, WAEHLEN, ZURUECK, hinweis, malePunkte, tafel, titel } from './bausteine.js';
import { DRAUSSEN, maleSzene } from './szene/szene.js';
import { ZELLE, ZELLE_X } from './szene/wand.js';

// Sekunden, seit der Spieler auf diesem Platz mitmacht, sonst -1
const seitBeitritt = (z) => Array.from({ length: PLAETZE }, (_, platz) => {
  const s = z.spieler.find((p) => p.platz === platz);
  return s ? (z.still - s.dabeiSeit) / 60 : -1;
});

export const maleHintergrund = (m, z) => m.direkt((c) => maleSzene(c, seitBeitritt(z), z.still / 60));

export function maleHauptmenue(m, z, punkte, wahl) {
  titel(m);
  malePunkte(m, punkte, wahl);
  hinweis(m, 257, WAEHLEN);
}

function maleSchild(m, platz, dabei) {
  const name = `Spieler ${platz + 1}`, text = dabei ? 'Dabei' : 'A oder Leertaste', reihe = SPIELERREIHE[platz];
  const x = ZELLE_X[platz] + ZELLE.b / 2, y = ZELLE.unten + 42, b = Math.max(textbreite(name), textbreite(text)) + 14;
  tafel(m, Math.round(x - b / 2), y - 13, b, 28, reihe);
  m.text(name, x, y - 5, reihe);
  m.text(text, x, y + 7, dabei ? 'mint' : 'metall');
}

export function maleBeitritt(m, z, punkte, wahl) {
  titel(m);
  m.text('Wer spielt', MITTE, 96, 'metall', 2);
  m.text('mit?', MITTE, 116, 'metall', 2);
  seitBeitritt(z).forEach((t, platz) => { if (t < 0 || t >= DRAUSSEN) maleSchild(m, platz, t >= 0); });      // während des Ausbruchs stört es nur
  malePunkte(m, punkte, wahl);
  m.text('Start oder Enter', MITTE, 170);
  hinweis(m, 257, ZURUECK);
}
