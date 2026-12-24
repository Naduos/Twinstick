// Malt die Seiten aus onlineseiten.js.
import { raumstand } from '../../kern/netz/raum.js';
import { REIHEN } from '../../kern/pixel/farben.js';
import { DUNKEL, GELB, MITTE, WAEHLEN, ZURUECK, hinweis, malePunkte, malePunktrahmen, tafel, titel } from './bausteine.js';
import { CODELAENGE, alsGast, fehlertext, kopierstand, meinPlatz } from './raum.js';
import { maleSchild, seitBeitritt } from './startbild.js';
import { DRAUSSEN } from './szene/szene.js';

const SUCHZEIT = 30 * 60;             // Schritte, so lange sucht die Verbindung nach dem Raum
const LUECKE = 4;
const VERLASSEN = [['B', 'Esc'], 'Verlassen'], ABBRECHEN = [['B', 'Esc'], 'Abbrechen'];

// Ein Feld pro Buchstabe, das nächste freie ist gelb, wenn man gerade eingibt.
function maleCode(m, code, oben, gross, eingabe = false) {
  const b = gross * 6 + 8, h = gross * 7 + 10, links = MITTE - (CODELAENGE * b + (CODELAENGE - 1) * LUECKE) / 2;
  for (let i = 0; i < CODELAENGE; i++) {
    const x = links + i * (b + LUECKE), dran = eingabe && i === code.length;
    m.rahmen(x, oben, b, h, dran ? GELB[4] : code[i] ? REIHEN.mint[2] : REIHEN.wand[4], DUNKEL);
    if (code[i]) m.text(code[i], x + b / 2, oben + h / 2, 'mint', gross);
    if (dran) m.kasten(x + 6, oben + h - 6, b - 12, 2, GELB[4]);
  }
}

export function maleOnline(m, z, punkte, wahl) {
  titel(m);
  m.text('Online', MITTE, 92, 'mint', 2);
  malePunkte(m, punkte, wahl);
  m.text(wahl ? 'Mit einem Code' : 'Neuen Raum öffnen', MITTE, 176);
  hinweis(m, 257, WAEHLEN, ZURUECK);
}

const KOPIERT = { ja: ['Kopiert', 'mint'], nein: ['Bitte mit Enter oder Maus', 'gelb'] };

export function maleWarten(m, z, punkte, wahl) {
  const { code } = raumstand(), kopiert = KOPIERT[kopierstand()], t = (z.still - z.menue.seit) / 60, punktzahl = Math.floor(z.still / 30) % 4;
  titel(m);
  if (code) {
    m.text('Raumcode', MITTE, 80);
    maleCode(m, code, 90, 4);
    malePunkte(m, punkte, wahl);
    if (kopiert) m.text(kopiert[0], MITTE, 166, kopiert[1]);
  }
  m.text(code ? 'Warte auf' : 'Raum wird', MITTE, 180);
  const text = code ? 'Mitspieler' : 'geöffnet';
  m.textAb(text + '.'.repeat(punktzahl), MITTE - text.length * 3 - 9, 192);
  if (t >= DRAUSSEN) maleSchild(m, 0, 'Du', 'Dabei', true);
  maleSchild(m, 1, 'Mitspieler', 'Fehlt noch', false);
  hinweis(m, 257, ...(code ? [WAEHLEN] : []), VERLASSEN);
}

export function maleCodeeingabe(m, z, punkte, wahl) {
  const { code } = z.menue, voll = code.length === CODELAENGE;
  titel(m);
  m.text('Raumcode eingeben', MITTE, 73);
  maleCode(m, code, 82, 2, true);
  punkte.forEach((p, i) => {
    malePunktrahmen(m, p, i === wahl);
    const geht = p.text === 'Löschen' ? code.length > 0 : p.text === 'Verbinden' ? voll : !voll;
    m.text(p.text, p.x + p.b / 2, p.y + p.h / 2, i === wahl ? 'gelb' : geht ? 'metall' : 'rauch');
  });
  hinweis(m, 257, WAEHLEN, ZURUECK);
}

export function maleSuche(m, z, punkte, wahl) {
  const voll = Math.min(1, (z.still - z.menue.seit) / SUCHZEIT);
  titel(m);
  m.text('Suche Raum', MITTE, 88, 'metall', 2);
  maleCode(m, alsGast() ?? '', 102, 3);
  m.rahmen(MITTE - 60, 146, 120, 8, REIHEN.wand[4], DUNKEL);
  m.kasten(MITTE - 58, 148, Math.round(116 * voll), 4, REIHEN.mint[3]);
  malePunkte(m, punkte, wahl);
  hinweis(m, 257, ABBRECHEN);
}

export function maleRaumfehler(m, z, punkte, wahl) {
  const { grund, code } = raumstand(), [ueberschrift, ...zeilen] = fehlertext(grund, code);
  tafel(m, 80, 70, 320, 124, 'rot', 3);
  m.text(ueberschrift, MITTE, 90, 'rot', 2);
  zeilen.forEach((zeile, i) => m.text(zeile, MITTE, 130 + (i - (zeilen.length - 1) / 2) * 12));
  malePunkte(m, punkte, wahl);
  hinweis(m, 250, WAEHLEN, ZURUECK);
}

export function maleBereit(m, z, punkte) {
  const ich = meinPlatz(), bereit = z.menue?.bereit ?? [false, false];
  titel(m);
  m.text('Verbunden', MITTE, 90, 'mint', 2);
  m.text(`Raum ${raumstand().code ?? ''}`, MITTE, 108);
  malePunkte(m, punkte, bereit[ich] ? -1 : 0);
  m.text(bereit[ich] ? 'Warte auf deinen' : 'Los geht es, wenn', MITTE, 164);
  m.text(bereit[ich] ? 'Mitspieler' : 'beide bereit sind', MITTE, 176);
  seitBeitritt(z).forEach((t, platz) => {
    if (t >= 0 && t < DRAUSSEN) return;
    maleSchild(m, platz, platz === ich ? 'Du' : 'Mitspieler', bereit[platz] ? 'Bereit' : 'Nicht bereit', bereit[platz]);
  });
  hinweis(m, 257, WAEHLEN, VERLASSEN);
}
