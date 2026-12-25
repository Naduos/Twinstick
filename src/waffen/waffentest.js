// Nur zum Testen: hinter die Adresse "#waffen" schreiben, z. B. dist/index.html#waffen
// Ein leerer Raum mit Zielpuppen, die immer wieder aufstehen. Damit probiert man die Erweiterungen aus:
//   L1 (Q)  wählt die nächste Erweiterung
//   A (F)   wählt die nächste Seltenheit
//   R1 (E)  baut sie ein. Sind alle Plätze voll, wird die Waffe wieder geleert
import { system } from '../kern/systeme.js';
import { SICHT_B } from '../kern/werte.js';
import { leererRaum, setzeWelt } from '../kern/welt.js';
import { SELTENHEITEN, alleSorten, beschreibung, freiePlaetze, neuerGegenstand, passtHinein, stecktSchon } from '../kern/gegenstaende.js';
import { figur, maleFigur } from '../kern/pixel/bilder.js';
import { maleText } from '../kern/pixel/schrift.js';
import { BESCHRIFTUNG } from '../kern/pixel/tasten.js';
import { malePuppen, merkePuppe, rechnePuppen, stelleAuf } from './puppen.js';

const STUFEN = Object.keys(SELTENHEITEN);
// Drei hintereinander für den Durchschlag, eine weit weg, eine fährt für den Zielsucher.
const PUPPEN = [[320, 0], [400, 0], [480, 0], [-560, 0], [-250, -150], [0, 260], [0, -270, true]];

// Mit Explosiv, denn das bringt die Keywords Explosion und Fläche mit.
const PROBE = { sorte: 'standardwaffe', erweiterungen: [{ sorte: 'explosiv' }] };
const erweiterungen = () => alleSorten('erweiterung').filter((sorte) => passtHinein({ sorte }, PROBE));

function bediene(z, s) {
  const neu = z.neu[s.platz], t = s.waffentest, waffe = s.slots.standardwaffe;
  if (neu.schulterL) t.sorte = (t.sorte + 1) % erweiterungen().length;
  if (neu.aufheben) t.stufe = (t.stufe + 1) % STUFEN.length;
  if (!neu.schulterR) return;
  const neue = neuerGegenstand(z, erweiterungen()[t.sorte], STUFEN[t.stufe]);
  if (freiePlaetze(waffe) <= 0) waffe.erweiterungen = [];
  else if (passtHinein(neue, waffe) && !stecktSchon(neue, waffe)) waffe.erweiterungen.push(neue);
}

const bildVon = (sorte) => figur(`gegenstand/${sorte}`, 28, 18, beschreibung({ sorte }).teile);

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
      neueWelt(z) { PUPPEN.forEach((_, nr) => stelleAuf(z, PUPPEN, nr)); },
      gestorben: merkePuppe,
    },
    schritt(z) {
      for (const s of z.spieler) if (!s.tot) bediene(z, s);
      rechnePuppen(z, PUPPEN);
    },
    zeichnen: [
      { ebene: 30, male: malePuppen },
      { ebene: 60, male: maleAuswahl },
      { ebene: 96, fest: true, male: maleHilfe },
    ],
  });
}
