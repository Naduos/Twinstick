// Startmenü und Beitritt, dahinter die beiden Zellen.
import { raumstand } from '../../kern/netz/raum.js';
import { SPIELERREIHE } from '../../kern/pixel/farben.js';
import { textbreite } from '../../kern/pixel/schrift.js';
import { PLAETZE } from '../../kern/werte.js';
import { MITTE, WAEHLEN, ZURUECK, hinweis, malePunkte, tafel, titel } from './bausteine.js';
import { DRAUSSEN, maleSzene } from './szene/szene.js';
import { ZELLE, ZELLE_X } from './szene/wand.js';

// Sekunden, seit der Spieler auf diesem Platz mitmacht, sonst -1
export const seitBeitritt = (z) => Array.from({ length: PLAETZE }, (_, platz) => {
  const s = z.spieler.find((p) => p.platz === platz);
  return s ? (z.still - s.dabeiSeit) / 60 : -1;
});

// Beim Warten im Online-Raum ist nur Roboter 1 draußen, wenn der andere den Raum schließt nur noch der eigene.
function zeiten(z, menue) {
  if (menue?.seite === 'warten') return [(z.still - menue.seit) / 60, -1];
  if (menue?.seite === 'raumfehler' && ['raumZu', 'abgebrochen'].includes(raumstand().grund)) return [-1, 100];
  return seitBeitritt(z);
}

export const maleHintergrund = (m, z, menue) => m.direkt((c) => maleSzene(c, zeiten(z, menue), z.still / 60));

export function maleHauptmenue(m, z, punkte, wahl) {
  titel(m);
  malePunkte(m, punkte, wahl);
  hinweis(m, 257, WAEHLEN);
}

export function maleSchild(m, platz, name, text, gut) {
  const reihe = SPIELERREIHE[platz];
  const x = ZELLE_X[platz] + ZELLE.b / 2, y = ZELLE.unten + 42, b = Math.max(textbreite(name), textbreite(text)) + 14;
  tafel(m, Math.round(x - b / 2), y - 13, b, 28, reihe);
  m.text(name, x, y - 5, reihe);
  m.text(text, x, y + 7, gut ? 'mint' : 'metall');
}

export function maleBeitritt(m, z, punkte, wahl) {
  titel(m);
  m.text('Wer spielt', MITTE, 96, 'metall', 2);
  m.text('mit?', MITTE, 116, 'metall', 2);
  seitBeitritt(z).forEach((t, platz) => {
    if (t < 0 || t >= DRAUSSEN) maleSchild(m, platz, `Spieler ${platz + 1}`, t < 0 ? 'A oder Leertaste' : 'Dabei', t >= 0);      // während des Ausbruchs stört es nur
  });
  malePunkte(m, punkte, wahl);
  m.text('Start oder Enter', MITTE, 170);
  hinweis(m, 257, ZURUECK);
}
