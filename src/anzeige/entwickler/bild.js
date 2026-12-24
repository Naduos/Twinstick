// Malt die Seiten des Entwicklermenüs. m ist der Stift aus stift.js.
import { ausruestungVon } from '../../kern/entwickler.js';
import { beschreibung } from '../../kern/gegenstaende.js';
import { REIHEN, SPIELERREIHE } from '../../kern/pixel/farben.js';
import { textbreite } from '../../kern/pixel/schrift.js';
import { bildVon, hell, versatz } from '../gegenstandsbild.js';
import { DUNKEL, GELB, MITTE, WAEHLEN, ZURUECK, dunkel, hinweis, malePunktrahmen, malePunkte, tafel } from '../menues/bausteine.js';
import { ENTWICKLERSEITEN, KARTEN_Y, SLOTNAMEN, offenerSlot, zeileY } from './seiten.js';

const STELLEN = [['L1', 'R1', 'Q', 'E'], 'Ändern'];
const linie = (m, y) => m.kasten(20, y - 2, 440, 1, REIHEN.wand[3]);

function kuerze(text, breite) {
  while (textbreite(text) > breite) text = text.slice(0, -1);
  return text;
}

function malePfeil(m, x, y, r, farbe) {
  for (let i = 0; i < 4; i++) m.kasten(x + (r > 0 ? i : 3 - i), y - 3 + i, 1, 7 - 2 * i, farbe);
}

const MALEN = {
  wert(m, p, an) {
    const y = p.y + p.h / 2, links = p.nurWert ? p.x + 4 : p.x + textbreite(p.text) + 14, rechts = p.x + p.b - 8, farbe = an ? GELB[4] : REIHEN.wand[5];
    malePunktrahmen(m, p, an);
    if (!p.nurWert) m.textAb(p.text, p.x + 6, y, an ? 'gelb' : 'metall');
    malePfeil(m, links, y, -1, farbe);
    malePfeil(m, rechts, y, 1, farbe);
    m.text(p.nurWert ? p.text : p.wert, Math.round((links + rechts + 4) / 2), y, an && (p.reihe ?? 'metall') === 'metall' ? 'gelb' : p.reihe);
  },
  schalter(m, p, an) {
    malePunktrahmen(m, p, an);
    m.textAb(p.text, p.x + 6, p.y + p.h / 2, an ? 'gelb' : 'metall');
    m.textBis(p.an ? 'An' : 'Aus', p.x + p.b - 6, p.y + p.h / 2, p.an ? 'mint' : 'rauch');
  },
  mitte(m, p, an) {
    malePunktrahmen(m, p, an);
    m.text(p.text, p.x + p.b / 2, p.y + p.h / 2, an ? 'gelb' : 'metall');
  },
  karte(m, p, an) {
    m.rahmen(p.x, p.y, p.b, p.h, p.an ? REIHEN.mint[3] : REIHEN.wand[4], p.an ? '#0c2019' : DUNKEL);
    if (an) m.rand(p.x, p.y, p.b, p.h, GELB[4], 2);
    m.text(kuerze(p.text, p.b - 4), p.x + Math.floor(p.b / 2), p.y + p.h / 2, p.an ? 'mint' : an ? 'metall' : 'rauch');
  },
  stufe(m, p, an) {
    m.rahmen(p.x, p.y, p.b, p.h, p.an ? REIHEN[p.reihe][4] : REIHEN.wand[4], DUNKEL);
    if (an) m.rand(p.x, p.y, p.b, p.h, GELB[4], 2);
    m.text(p.text, p.x + p.b / 2, p.y + p.h / 2, p.an ? p.reihe : 'rauch');
  },
  platz(m, p, an) {
    m.rahmen(p.x, p.y, p.b, p.h, p.e ? hell(p.e) : REIHEN.wand[4], DUNKEL);
    if (p.e) m.bild(bildVon(p.e), p.x + p.b / 2, p.y + p.h / 2);
    if (an) m.rand(p.x, p.y, p.b, p.h, '#ffffff', 2);
  },
  // Kurz, was der Spieler hat: seine vier Slots, jede Erweiterung ist ein kleiner Punkt
  spieler(m, p, an, z) {
    const reihe = SPIELERREIHE[p.wer];
    m.rahmen(p.x, p.y, p.b, p.h, an ? GELB[4] : REIHEN[reihe][2], an ? '#1b1408' : DUNKEL);
    if (an) m.rand(p.x, p.y, p.b, p.h, GELB[4], 2);
    m.textAb(p.text, p.x + 7, p.y + 10, reihe);
    m.textBis('Ändern', p.x + p.b - 7, p.y + 10, an ? 'gelb' : 'rauch');
    Object.values(ausruestungVon(z, p.wer).slots).forEach((g, i) => {
      const x = p.x + 7 + i * 49, y = p.y + 20;
      m.rahmen(x, y, 45, 24, g ? hell(g) : REIHEN.wand[3], DUNKEL);
      if (!g) return;
      m.bild(bildVon(g), x + 22 + versatz(g), y + 9);
      g.erweiterungen.forEach((e, n) => m.kasten(x + 5 + n * 6, y + 18, 4, 3, hell(e)));
    });
  },
  knopf(m, p, an) {
    if (!p.aus) { malePunkte(m, [p], an ? 0 : -1); return; }
    malePunktrahmen(m, p, an);
    m.text(p.text, p.x + p.b / 2, p.y + p.h / 2, 'rauch', 2);
  },
};
const maleFelder = (m, z, punkte, wahl) => punkte.forEach((p, i) => MALEN[p.art](m, p, i === wahl, z));

export function maleEntwickler(m, z, punkte, wahl) {
  const run = z.phase === 'laeuft';
  m.text('Entwickler', MITTE, 17, 'mint', 2);
  tafel(m, 12, 32, 224, 190);
  tafel(m, 244, 32, 224, 190);
  m.text(run ? 'Springen nach' : 'Startpunkt', 124, 43, 'gelb');
  m.text('Testhilfen', 124, 111, 'gelb');
  m.text('Zählt nicht für Rekorde', 124, 204, 'rauch');
  m.text('Ausrüstung', 356, 43, 'gelb');
  m.text(run ? 'Gilt sofort' : 'Bleibt gemerkt', 356, 204, 'rauch');
  maleFelder(m, z, punkte, wahl);
  hinweis(m, 261, WAEHLEN, STELLEN, ZURUECK);
}

export function maleAusruestung(m, z, punkte, wahl) {
  const wer = z.menue.wer, reihe = SPIELERREIHE[wer];
  m.text(`Spieler ${wer + 1}`, MITTE, 15, reihe, 2);
  tafel(m, 12, 28, 456, 214, reihe);
  Object.values(SLOTNAMEN).forEach((name, i) => { linie(m, zeileY(i)); m.textAb(name, 20, zeileY(i) + 13, 'rauch'); });
  linie(m, KARTEN_Y);
  m.textAb('Verbesserungskarten', 20, KARTEN_Y + 7, 'gelb');
  const p = punkte[wahl], name = p?.art === 'karte' ? p.text : p?.e && beschreibung(p.e).name;
  if (name) m.textBis(name, 460, KARTEN_Y + 7);
  maleFelder(m, z, punkte, wahl);
  hinweis(m, 256, WAEHLEN, STELLEN, ZURUECK);
}

export function maleErweiterung(m, z, punkte, wahl) {
  maleAusruestung(m, z, ENTWICKLERSEITEN.ausruestung.punkte(z), z.menue.zurWahl);
  dunkel(m, 0.72);
  tafel(m, 92, 38, 296, 192);
  m.text(`Für ${beschreibung(offenerSlot(z)).name}`, MITTE, 50, 'mint');
  const { e } = punkte[wahl] ?? {};
  if (e) m.text(beschreibung(e).name, MITTE, 147, 'gelb');
  maleFelder(m, z, punkte, wahl);
  hinweis(m, 215, [['A', 'Enter'], 'Einbauen'], STELLEN);
}
