// Auswahl bewegen: mit Stick und Tasten oder mit der Maus. stelle -1 ist das Fenster selbst, ab 0 die Erweiterungen.
import { plaetzeVon } from '../../kern/gegenstaende.js';
import { PIXEL } from '../../kern/pixel/bilder.js';
import { BESCHRIFTUNG } from '../../kern/pixel/tasten.js';
import { fundVon, istErweiterung, passtDazu, passtDorthin, spielerVon, zeileninhalt, zuErsetzen } from './aktionen.js';
import { FENSTER, GEBEN_Y, PLATZ, SLOTREIHE, TASTEN_Y, fensterX, gebenfeld, linksVon, platzAbstand, tastenzeile } from './masse.js';

const AUSGESCHLAGEN = 0.5;
const ERSTE_PAUSE = 18, PAUSE = 8;     // Schritte, bis eine gehaltene Richtung weiterspringt

// Höchste wählbare Stelle: nur mit einer passenden Erweiterung in der Hand auch der erste freie
function letzteStelle(z, seite, slot) {
  const s = spielerVon(z, seite), g = s.slots[slot], fund = fundVon(z, seite);
  if (!g) return -1;
  const auchFreie = fund && istErweiterung(fund) && passtDorthin(s, fund, slot) && passtDazu(fund, g);
  return Math.min(plaetzeVon(g), g.erweiterungen.length + (auchFreie ? 1 : 0)) - 1;
}

// Nach jeder Änderung: Die Auswahl darf nicht auf etwas zeigen, das es nicht mehr gibt.
export function rueckeZurecht(z, seite) {
  seite.stelle = Math.max(-1, Math.min(seite.stelle, letzteStelle(z, seite, seite.slot)));
}

function waehle(z, seite, slot, stelle) {
  seite.slot = slot;
  seite.stelle = stelle;
  rueckeZurecht(z, seite);
}

// In einem anderen Fenster geht es gleich zu dem Platz, der zum Fund passt.
function gleichPassend(z, seite, slot) {
  const fund = fundVon(z, seite), s = spielerVon(z, seite);
  if (!fund) return seite.stelle;
  if (!istErweiterung(fund) || !passtDorthin(s, fund, slot)) return -1;
  const letzte = letzteStelle(z, seite, slot);
  return s.slots[slot].erweiterungen[letzte] ? zuErsetzen(fund, s.slots[slot]) : letzte;
}

export function bewegeAuswahl(z, seite, { x, y }) {
  const quer = Math.abs(x) > Math.abs(y), weit = quer ? x : y;
  const richtung = Math.abs(weit) < AUSGESCHLAGEN ? null : `${quer ? 'x' : 'y'}${Math.sign(weit)}`;
  if (!richtung) { seite.lauf = null; return; }
  if (seite.lauf?.richtung !== richtung) seite.lauf = { richtung, warte: ERSTE_PAUSE };
  else if (--seite.lauf.warte > 0) return;
  else seite.lauf.warte = PAUSE;
  if (quer) { waehle(z, seite, seite.slot, seite.stelle + Math.sign(weit)); return; }
  const i = SLOTREIHE.indexOf(seite.slot) + Math.sign(weit);
  if (SLOTREIHE[i]) waehle(z, seite, SLOTREIHE[i], gleichPassend(z, seite, SLOTREIHE[i]));
}

const tastenbreite = (taste) => BESCHRIFTUNG[taste].tastatur.length * 6 + 7;    // wer eine Maus hat, spielt mit der Tastatur
const trifft = (x, y, l, o, b, h) => x >= l && x < l + b && y >= o && y < o + h;

// Was liegt unter dem Mauszeiger? { aktion } für eine Taste, { slot, stelle } für ein Fenster, sonst null
export function unterZeiger(z, seite, zeiger) {
  const x = zeiger.x / PIXEL - linksVon(z, seite.platz), y = zeiger.y / PIXEL;
  for (const e of tastenzeile(zeileninhalt(z, seite, tastenbreite), tastenbreite)) if (trifft(x, y, e.x, TASTEN_Y - 8, e.b, 16)) return { aktion: e.aktion };
  if (seite.fertig) return null;
  const geben = gebenfeld(tastenbreite);
  if (trifft(x, y, geben.x, GEBEN_Y - 8, geben.b, 16)) return { aktion: 'geben' };
  const i = SLOTREIHE.findIndex((_, n) => trifft(x, y, fensterX(seite.platz), FENSTER.y + n * FENSTER.abstand, FENSTER.b, FENSTER.h));
  if (i < 0) return null;
  const slot = SLOTREIHE[i], g = spielerVon(z, seite).slots[slot];
  const dx = x - fensterX(seite.platz) - PLATZ.x, dy = y - FENSTER.y - i * FENSTER.abstand - PLATZ.y;
  const stelle = g && dy >= 0 && dy < PLATZ.g && dx >= 0 ? Math.floor(dx / platzAbstand(g)) : -1;
  return { slot, stelle: g && stelle < plaetzeVon(g) ? stelle : -1 };
}

// Die Maus wählt nur aus, wenn sie sich bewegt. Sonst könnte man daneben nicht mit Tasten wählen.
export function folgeZeiger(z, seite, zeiger) {
  const alt = seite.zeiger;
  seite.zeiger = zeiger ? { ...zeiger } : null;
  if (!zeiger || !alt || (alt.x === zeiger.x && alt.y === zeiger.y)) return;
  const da = unterZeiger(z, seite, zeiger);
  if (da?.slot) waehle(z, seite, da.slot, da.stelle);
}
export const waehleMitKlick = (z, seite, da) => waehle(z, seite, da.slot, da.stelle);
