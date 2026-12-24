// Nach Sieg oder Niederlage: Werte zusammen und pro Spieler, dazu die Roboter mit ihrer Ausrüstung.
import { SLOTS, plaetzeVon } from '../../kern/gegenstaende.js';
import { REIHEN, SPIELERREIHE } from '../../kern/pixel/farben.js';
import { maleRoboterbild } from '../../kern/pixel/roboterbild.js';
import { ergebnisVon, letztesErgebnis } from '../../kern/rekorde.js';
import { bildVon, hell, versatz } from '../gegenstandsbild.js';
import { kleinbreite, maleKlein } from '../umbau/kleinschrift.js';
import { DUNKEL, GELB, MITTE, WAEHLEN, hinweis, imKern, malePunkte, tafel } from './bausteine.js';
import { stationstext, zeittext } from './texte.js';

const Y = 42, HOCH = 156, SPIELER_B = 166, MITTE_B = 126, LUECKE = 6;
const PLATZ_X = 87, PLATZ_G = 18;      // die Erweiterungen neben dem Bild eines Gegenstands

// Links Spieler 1, in der Mitte die gemeinsamen Werte, rechts Spieler 2. Allein stehen zwei Tafeln in der Bildmitte.
export function aufteilung(anzahl) {
  const x = Math.round(MITTE - (anzahl * (SPIELER_B + LUECKE) + MITTE_B) / 2);
  return { spieler: [x, x + SPIELER_B + LUECKE + MITTE_B + LUECKE], mitte: x + SPIELER_B + LUECKE };
}

function maleGegenstand(m, g, x, y) {
  m.rahmen(x + 59, y, 26, PLATZ_G, g ? hell(g) : REIHEN.wand[3], DUNKEL);
  if (!g) { m.text('-', x + 72, y + 9, 'rauch'); return; }
  m.nurIn(x + 60, y + 1, 24, PLATZ_G - 2, () => m.bild(bildVon(g), x + 72 + versatz(g), y + 9));
  const anzahl = plaetzeVon(g), abstand = Math.min(PLATZ_G + 1, Math.floor((SPIELER_B - PLATZ_X - 2) / anzahl));
  for (let i = 0; i < anzahl; i++) {
    const e = g.erweiterungen[i], px = x + PLATZ_X + i * abstand;
    m.rahmen(px, y, PLATZ_G, PLATZ_G, e ? hell(e) : REIHEN.wand[4], e ? REIHEN.wand[1] : DUNKEL);
    if (e) m.bild(bildVon(e), px + PLATZ_G / 2, y + PLATZ_G / 2);
  }
}

function maleSpieler(m, z, s, x) {
  const reihe = SPIELERREIHE[s.platz], { besiegt, gemacht, genommen, tode } = s.bilanz;
  tafel(m, x, Y, SPIELER_B, HOCH, reihe);
  m.text(`Spieler ${s.platz + 1}`, x + SPIELER_B / 2, Y + 10, reihe);
  m.kern((k) => maleRoboterbild(k, z, s, imKern(x + 31), imKern(103), 2));
  Object.keys(SLOTS).forEach((slot, i) => maleGegenstand(m, s.slots[slot], x, 61 + i * 21));
  m.kasten(x + 6, 147, SPIELER_B - 12, 1, REIHEN.wand[4]);
  [['Besiegt', besiegt], ['Schaden gemacht', gemacht], ['Schaden genommen', genommen], ['Tode', tode]].forEach(([text, wert], i) => {
    m.textAb(text, x + 8, 155 + i * 11);
    m.textBis(String(Math.round(wert)), x + SPIELER_B - 8, 155 + i * 11, reihe);
  });
}

function maleZusammen(m, z, x) {
  const { station, besiegt, neu = [] } = letztesErgebnis() ?? ergebnisVon(z), sieg = z.phase === 'gewonnen', mitte = x + MITTE_B / 2;
  tafel(m, x, Y, MITTE_B, HOCH);
  m.text('Zusammen', mitte, Y + 10, 'mint');
  [
    ['Zeit', zeittext(z.run.siegAm ?? z.schritt), 'zeit'],
    ['Gekommen bis', sieg ? 'Sieg' : stationstext(station), 'station'],
    ['Gegner besiegt', String(besiegt), 'besiegt'],
  ].forEach(([text, wert, rekord], i) => {
    const y = 68 + i * 42, gut = neu.includes(rekord), schild = 'Neuer Rekord';
    m.text(text, mitte, y);
    m.text(wert, mitte, y + 15, gut ? 'gelb' : 'metall', 2);
    if (!gut) return;
    m.kasten(mitte - 36, y + 25, 72, 9, GELB[1]);
    maleKlein(m, schild, Math.floor(mitte - kleinbreite(schild) / 2), y + 27, GELB[5]);
  });
}

export function maleEnde(m, z, punkte, wahl) {
  const wo = aufteilung(z.spieler.length);
  if (z.phase === 'gewonnen') m.text('Run gewonnen', MITTE, 22, 'mint', 3); else m.text('Run verloren', MITTE, 22, 'rot', 3);
  z.spieler.forEach((s, i) => maleSpieler(m, z, s, wo.spieler[i]));
  maleZusammen(m, z, wo.mitte);
  malePunkte(m, punkte, wahl);
  if (z.alleinGespielt) m.text('Allein weitergespielt, zählt nicht als Rekord', MITTE, 235, 'gelb');
  hinweis(m, 250, WAEHLEN);
}
