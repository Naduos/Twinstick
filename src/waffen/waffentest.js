// Nur zum Testen: hinter die Adresse "#waffen" schreiben, z. B. dist/index.html#waffen
// Ein leerer Raum mit Zielpuppen, die immer wieder aufstehen. Damit probiert man die Erweiterungen aus:
//   L1 (Q)  wählt die nächste Erweiterung
//   A (F)   wählt die nächste Seltenheit
//   R1 (E)  baut sie ein. Sind alle Plätze voll, wird die Waffe wieder geleert
import { system } from '../kern/systeme.js';
import { SICHT_B } from '../kern/werte.js';
import { leererRaum, setzeWelt } from '../kern/welt.js';
import { neuerGegner } from '../kern/schaden.js';
import { SELTENHEITEN, alleSorten, beschreibung, freiePlaetze, neuerGegenstand, passtHinein } from '../kern/gegenstaende.js';
import { PIXEL, figur, maleFigur } from '../kern/pixel/bilder.js';
import { LEBENSREIHE } from '../kern/pixel/farben.js';
import { maleText } from '../kern/pixel/schrift.js';
import { BESCHRIFTUNG } from '../kern/pixel/tasten.js';

const STUFEN = Object.keys(SELTENHEITEN), LEBEN = 100, PAUSE = 90;
// Drei hintereinander für den Durchschlag, eine weit weg für den Weitschuss, eine fährt für den Zielsucher.
const PUPPEN = [[320, 0], [400, 0], [480, 0], [-560, 0], [-250, -150], [0, 260], [0, -270, true]];
const TEMPO = 2;

const erweiterungen = () => alleSorten('erweiterung').filter((sorte) => passtHinein({ sorte }, { sorte: 'standardwaffe' }));

function stelleAuf(z, nr) {
  const [dx, dy, faehrt] = PUPPEN[nr], { x, y } = z.welt.start;
  neuerGegner(z, { art: 'waffenpuppe', nr, faehrt: faehrt ? TEMPO : 0, x: x + dx, y: y + dy, radius: 26, leben: LEBEN });
}

function bediene(z, s) {
  const neu = z.neu[s.platz], t = s.waffentest, waffe = s.slots.standardwaffe;
  if (neu.schulterL) t.sorte = (t.sorte + 1) % erweiterungen().length;
  if (neu.aufheben) t.stufe = (t.stufe + 1) % STUFEN.length;
  if (!neu.schulterR) return;
  if (freiePlaetze(waffe) > 0) waffe.erweiterungen.push(neuerGegenstand(z, erweiterungen()[t.sorte], STUFEN[t.stufe]));
  else waffe.erweiterungen = [];
}

const bildVon = (sorte) => figur(`gegenstand/${sorte}`, 18, 18, beschreibung({ sorte }).teile);

const puppe = () => figur('waffenpuppe', 24, 24, () => [
  { form: 'kreis', r: 9.6, farbe: 'kiste', ton: 3, rost: 0.3 },
  { form: 'ring', r: 6.4, dick: 1.8, farbe: 'rot', ton: 3, flach: true },
  { form: 'kreis', r: 2.4, farbe: 'rot', ton: 4, flach: true },
]);

function malePuppen(ctx, z, bild) {
  for (const g of z.gegner) {
    if (g.art !== 'waffenpuppe') continue;
    const { x, y } = bild.pos(g), anteil = g.leben / g.maxLeben, b = 20 * PIXEL;
    maleFigur(ctx, puppe(), x, y, 2);
    ctx.fillStyle = '#05070b';
    ctx.fillRect(x - b / 2 - PIXEL, y - 48, b + 2 * PIXEL, 4 * PIXEL);
    ctx.fillStyle = LEBENSREIHE[Math.min(5, Math.floor(anteil * 6))];
    ctx.fillRect(x - b / 2, y - 48 + PIXEL, b * anteil, 2 * PIXEL);
  }
}

function maleAuswahl(ctx, z, bild) {
  for (const s of z.spieler) {
    if (s.tot) continue;
    const { x, y } = bild.pos(s), { sorte, stufe } = s.waffentest, { name, farbe } = SELTENHEITEN[STUFEN[stufe]];
    const waffe = s.slots.standardwaffe, gewaehlt = erweiterungen()[sorte];
    maleFigur(ctx, bildVon(gewaehlt), x, y + 62);
    maleText(ctx, beschreibung({ sorte: gewaehlt }).name, x, y + 98, farbe);
    maleText(ctx, name, x, y + 120, farbe);
    const plaetze = waffe.erweiterungen.length + freiePlaetze(waffe);
    for (let i = 0; i < plaetze; i++) {
      const e = waffe.erweiterungen[i], px = x + (i - (plaetze - 1) / 2) * 52;
      if (e) maleFigur(ctx, bildVon(e.sorte), px, y - 72);
      else maleText(ctx, '-', px, y - 72);
    }
  }
}

function maleHilfe(ctx) {
  const taste = (t) => `${BESCHRIFTUNG[t].controller}/${BESCHRIFTUNG[t].tastatur}`;
  maleText(ctx, `${taste('schulterL')}: Erweiterung   ${taste('aufheben')}: Seltenheit   ${taste('schulterR')}: Einbauen, wenn voll leeren`, SICHT_B / 2, 30);
}

export function schalteWaffentestEin() {
  system({
    name: 'waffentest',
    reihenfolge: 500,                 // nach "level", damit der leere Raum gilt
    start(z) { z.puppenZurueck = []; setzeWelt(z, leererRaum()); },
    neuerSpieler(z, s) { s.waffentest = { sorte: 0, stufe: 0 }; },
    bei: {
      neueWelt(z) { PUPPEN.forEach((_, nr) => stelleAuf(z, nr)); },
      gestorben(z, { ziel }) { if (ziel.art === 'waffenpuppe') z.puppenZurueck.push({ nr: ziel.nr, ab: z.schritt + PAUSE }); },
    },
    schritt(z) {
      for (const s of z.spieler) if (!s.tot) bediene(z, s);
      for (const p of z.puppenZurueck) if (z.schritt >= p.ab) stelleAuf(z, p.nr);
      z.puppenZurueck = z.puppenZurueck.filter((p) => z.schritt < p.ab);
      for (const g of z.gegner) {
        if (!g.faehrt) continue;
        g.x += g.faehrt;
        if (Math.abs(g.x - z.welt.start.x) > 300) g.faehrt = g.x > z.welt.start.x ? -TEMPO : TEMPO;
      }
    },
    zeichnen: [
      { ebene: 30, male: malePuppen },
      { ebene: 60, male: maleAuswahl },
      { ebene: 96, fest: true, male: maleHilfe },
    ],
  });
}
