// Malt das Umbau-Menü. Alle Maße stehen in masse.js.
import { plaetzeVon } from '../../kern/gegenstaende.js';
import { PIXEL, maleSchein } from '../../kern/pixel/bilder.js';
import { REIHEN, SPIELERREIHE, UMRISS } from '../../kern/pixel/farben.js';
import { maleRoboterbild } from '../../kern/pixel/roboterbild.js';
import { maleTaste, tastenbreite } from '../../kern/pixel/tasten.js';
import { SICHT_B, SICHT_H } from '../../kern/werte.js';
import { bildVon, hell, nameVon, reiheVon, versatz } from '../gegenstandsbild.js';
import { maleFlaeche } from '../stift.js';
import { fundVon, passtDorthin, spielerVon, zeileninhalt } from './aktionen.js';
import { keywordzeile, kleinbreite, maleKlein } from './kleinschrift.js';
import { maleSlotlinie } from './linie.js';
import { FENSTER, FUND, GEBEN_Y, PLATZ, ROBOTER_Y, SEITE, SLOTREIHE, TASTEN_Y, WERTE, dabei, fensterX, gebenfeld, linksVon, platzAbstand, roboterX, tastenzeile } from './masse.js';
import { HALTEDAUER } from './menue.js';
import { beschreibe } from './text.js';

const GELB = REIHEN.gelb, DUNKEL = '#080c10', WEISS = '#ffffff';
const WO = { standardwaffe: 'Waffe', schulterL: 'Links', schulterR: 'Rechts', ruecken: 'Rücken' };
const GROSS = 3;                       // so viel größer als im Spiel ist der Roboter

function maleEintrag(m, seite, e, x, y) {
  m.kern((k) => maleTaste(k, e.taste, seite.platz, (x + e.mitte) * PIXEL, y * PIXEL));
  m.textAb(e.text, x + e.textX, y);
}

function maleFund(m, z, seite, x, breite) {
  const fund = fundVon(z, seite), l = x + FUND.x;
  if (!fund) {
    m.rahmen(l, FUND.y, FUND.b, FUND.h, REIHEN.wand[3], DUNKEL);
    const weg = z.umbau.fund && z.umbau.gegeben === seite.platz;
    m.text(weg ? `An Spieler ${z.umbau.bei + 1} gegeben` : 'Kein Fund, nur umbauen', x + SEITE.b / 2, FUND.y + 12);
    return;
  }
  m.rahmen(l, FUND.y, FUND.b, FUND.h, hell(fund), REIHEN.wand[1]);
  m.kern((k) => maleSchein(k, (l + 16) * PIXEL, (FUND.y + 12) * PIXEL, 12, reiheVon(fund), 0.7));
  m.bild(bildVon(fund), l + 16 + versatz(fund), FUND.y + 12);
  m.textAb(nameVon(fund), l + 32, FUND.y + 7, reiheVon(fund));
  maleKlein(m, keywordzeile(fund), l + 33, FUND.y + 18, REIHEN.metall[3]);
  if (dabei(z).length > 1) maleEintrag(m, seite, gebenfeld(breite), x, GEBEN_Y);
}

function malePlaetze(m, g, x, y) {
  const abstand = platzAbstand(g);
  for (let i = 0; i < plaetzeVon(g); i++) {
    const e = g.erweiterungen[i], px = x + PLATZ.x + i * abstand, py = y + PLATZ.y;
    m.rahmen(px, py, PLATZ.g, PLATZ.g, e ? hell(e) : REIHEN.wand[4], e ? REIHEN.wand[1] : DUNKEL);
    if (e) m.bild(bildVon(e), px + PLATZ.g / 2, py + PLATZ.g / 2);
  }
}

function maleAuswahl(m, seite, g, x, y) {
  const px = x + PLATZ.x + seite.stelle * platzAbstand(g), py = y + PLATZ.y;
  m.rand(px - 1, py - 1, PLATZ.g + 2, PLATZ.g + 2, WEISS, 2);
  if (seite.haelt) {
    m.kasten(px + 1, py + 13, 16, 4, UMRISS);
    m.kasten(px + 2, py + 14, Math.round((14 * seite.haelt.schritte) / HALTEDAUER), 2, REIHEN.rot[4]);
  }
}

function maleFenster(m, z, seite, slot, x, y) {
  const s = spielerVon(z, seite), g = s.slots[slot], fund = fundVon(z, seite), gewaehlt = seite.slot === slot, { b, h } = FENSTER;
  m.rahmen(x, y, b, h, GELB[gewaehlt ? 4 : 2], REIHEN.wand[1]);
  m.textAb(g ? nameVon(g) : 'Leer', x + 3, y + 7, g ? reiheVon(g) : 'rauch');
  maleKlein(m, WO[slot], x + b - 4 - kleinbreite(WO[slot]), y + 5, gewaehlt ? GELB[4] : REIHEN.metall[3]);
  if (g) m.bild(bildVon(g), x + 15 + versatz(g), y + 21);
  if (g) malePlaetze(m, g, x, y);
  if (fund && !passtDorthin(s, fund, slot)) m.kasten(x + 1, y + 1, b - 2, h - 2, UMRISS, 0.6);      // hier passt der Fund nicht
  if (!gewaehlt) return;
  m.rand(x - 1, y - 1, b + 2, h + 2, GELB[4]);
  if (g && seite.stelle >= 0) maleAuswahl(m, seite, g, x, y);
}

function malePfeil(m, x, y, farbe) {
  m.kasten(x, y, 8, 1, farbe);
  for (let i = 1; i < 4; i++) { m.kasten(x + 7 - i, y - i, 1, 1, farbe); m.kasten(x + 7 - i, y + i, 1, 1, farbe); }
}

function maleWerte(m, z, seite, x) {
  const { titel, warnung, werte = [], text = [], kurz } = beschreibe(z, seite), l = x + WERTE.x + 5;
  m.rahmen(x + WERTE.x, WERTE.y, WERTE.b, WERTE.h, REIHEN.wand[3], DUNKEL);
  m.textAb(titel, l, WERTE.y + 8, warnung ? 'rot' : 'metall');
  werte.forEach(({ text: was, vorher, nachher, gut }, i) => {
    const y = WERTE.y + 19 + i * 10, reihe = gut > 0 ? 'gruen' : gut < 0 ? 'rot' : 'metall';
    m.textAb(was, l, y);
    m.textBis(vorher, x + 168, y);
    malePfeil(m, x + 174, y, REIHEN[reihe][gut ? 4 : 3]);
    m.textAb(nachher, x + 186, y, reihe);
  });
  if (kurz) m.textAb(kurz, l, WERTE.y + 19 + 2 * 10, 'tuerkis');
  else if (!werte.length) text.forEach((t, i) => m.textAb(t, l, WERTE.y + 20 + i * 11));
}

function maleSeite(m, z, seite) {
  const { platz } = seite, x = linksVon(z, platz), reihe = REIHEN[SPIELERREIHE[platz]], breite = (t) => tastenbreite(t, platz);
  m.kasten(x - 1, SEITE.y - 1, SEITE.b + 2, SEITE.h + 2, UMRISS);
  m.kasten(x, SEITE.y, SEITE.b, SEITE.h, reihe[2]);
  m.kasten(x + 1, SEITE.y + 1, SEITE.b - 2, SEITE.h - 2, '#0a0f13');
  m.text(`Spieler ${platz + 1}`, x + SEITE.b / 2, 13, SPIELERREIHE[platz]);
  maleFund(m, z, seite, x, breite);

  const fx = x + fensterX(platz), rx = x + roboterX(platz), s = spielerVon(z, seite);
  m.kern((k) => maleRoboterbild(k, z, s, rx * PIXEL, ROBOTER_Y * PIXEL, GROSS));
  SLOTREIHE.forEach((slot, i) => maleFenster(m, z, seite, slot, fx, FENSTER.y + i * FENSTER.abstand));
  const wy = FENSTER.y + SLOTREIHE.indexOf(seite.slot) * FENSTER.abstand + (FENSTER.h >> 1);
  maleSlotlinie(m, seite.slot, rx, platz ? fx + FENSTER.b + 1 : fx - 2, wy, platz ? -1 : 1);

  maleWerte(m, z, seite, x);
  if (seite.fertig) {
    m.kasten(x + 1, FUND.y, SEITE.b - 2, WERTE.y + WERTE.h - FUND.y, UMRISS, 0.72);
    m.text('Fertig', x + SEITE.b / 2, 118, 'mint', 3);
    m.text(`Wartet auf Spieler ${platz ? 1 : 2}`, x + SEITE.b / 2, 142);
  }
  for (const e of tastenzeile(zeileninhalt(z, seite, breite), breite)) maleEintrag(m, seite, e, x, TASTEN_Y);
}

export function maleMenue(ctx, z) {
  if (!z.umbau) return;
  ctx.fillStyle = 'rgba(5, 7, 11, 0.72)';
  ctx.fillRect(0, 0, SICHT_B, SICHT_H);
  maleFlaeche(ctx, 'umbau', 0, 0, SICHT_B / PIXEL, SICHT_H / PIXEL, (m) => { for (const seite of dabei(z)) maleSeite(m, z, seite); });
}
