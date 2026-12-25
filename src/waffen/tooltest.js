// Nur zum Testen: hinter die Adresse "#tools" schreiben, z. B. dist/index.html#tools
// Ein leerer Raum mit Zielpuppen. Die linke schießt, damit man Schild und Panzerung sieht.
//   L1 und R1 (Q und E)   Tools benutzen
//   A (F)                 nächste Ausrüstung
//   Start (Enter)         nächste Erweiterung, passt sie in ein Tool, steckt sie darin. Am Ende alles legendär
import { system } from '../kern/systeme.js';
import { SICHT_B } from '../kern/werte.js';
import { leererRaum, setzeWelt } from '../kern/welt.js';
import { lebende } from '../kern/schaden.js';
import { schiesse } from '../kern/geschosse.js';
import { alleSorten, beschreibung, einzigartigeSorten, istEinzigartig, neuerGegenstand, passtHinein } from '../kern/gegenstaende.js';
import { maleText } from '../kern/pixel/schrift.js';
import { BESCHRIFTUNG } from '../kern/pixel/tasten.js';
import { malePuppen, merkePuppe, rechnePuppen, stelleAuf } from './puppen.js';

const AUSRUESTUNG = [['raketenwerfer', 'granatwerfer', 'panzerung'], ['schildgenerator', 'sprint', 'reparatur'], ['schockwelle', 'schockwelle', 'reparatur'], ['stoerimpuls', 'flammenwerfer', 'reparatur'], ['zeitstopp', 'turretmode', 'reparatur']];
const PUPPEN = [[320, 0], [400, 60], [330, 130], [-420, 0], [-250, -200], [0, 280], [0, -270, true]];
const SCHUETZE = 3, SCHUSSPAUSE = 90;

const zusaetze = () => [null, ...alleSorten('erweiterung'), ...einzigartigeSorten('erweiterung'), 'legendär'];

function ruesteAus(z, s) {
  const zusatz = zusaetze()[s.tooltest.zusatz];
  ['schulterL', 'schulterR', 'ruecken'].forEach((slot, i) => {
    const sorte = AUSRUESTUNG[s.tooltest.satz][i], g = neuerGegenstand(z, sorte, istEinzigartig(sorte) ? undefined : zusatz === 'legendär' ? 'legendaer' : 'haeufig');
    if (zusatz && zusatz !== 'legendär' && passtHinein({ sorte: zusatz }, g)) g.erweiterungen.push(neuerGegenstand(z, zusatz));
    s.slots[slot] = g;
  });
}

function bediene(z, s) {
  const neu = z.neu[s.platz], t = s.tooltest;
  if (!neu.aufheben && !neu.start && s.slots.ruecken) return;
  if (neu.aufheben) t.satz = (t.satz + 1) % AUSRUESTUNG.length;
  if (neu.start) t.zusatz = (t.zusatz + 1) % zusaetze().length;
  ruesteAus(z, s);
}

function schiesseZurueck(z) {
  const g = z.gegner.find((p) => p.nr === SCHUETZE), s = lebende(z.spieler)[0];
  if (!g || !s || z.schritt % SCHUSSPAUSE) return;
  const dx = s.x - g.x, dy = s.y - g.y, l = Math.sqrt(dx * dx + dy * dy) || 1;
  schiesse(z, { x: g.x, y: g.y, richtung: { x: dx / l, y: dy / l }, team: 'gegner', schaden: 10, tempo: 420, farbe: '#ff5a4e', von: g.id });
}

function maleNamen(ctx, z, bild) {
  for (const s of z.spieler) {
    if (s.tot) continue;
    const { x, y } = bild.pos(s), zusatz = zusaetze()[s.tooltest.zusatz];
    AUSRUESTUNG[s.tooltest.satz].forEach((sorte, i) => maleText(ctx, beschreibung({ sorte }).name, x, y + 60 + i * 20));
    if (zusatz) maleText(ctx, zusatz === 'legendär' ? 'Alles legendär' : `mit ${beschreibung({ sorte: zusatz }).name}`, x, y + 124, 'gelb');
  }
}

function maleHilfe(ctx) {
  const taste = (t) => `${BESCHRIFTUNG[t].controller}/${BESCHRIFTUNG[t].tastatur}`;
  maleText(ctx, `${taste('schulterL')} und ${taste('schulterR')}: Tools   ${taste('aufheben')}: Ausrüstung   Start/Enter: Erweiterung`, SICHT_B / 2, 30);
}

export function schalteTooltestEin() {
  system({
    name: 'tooltest',
    reihenfolge: 500,                 // nach "level", damit der leere Raum gilt
    start(z) { z.puppenZurueck = []; setzeWelt(z, leererRaum()); },
    neuerSpieler(z, s) { s.tooltest = { satz: 0, zusatz: 0 }; },
    bei: {
      neueWelt(z) { PUPPEN.forEach((_, nr) => stelleAuf(z, PUPPEN, nr)); },
      gestorben: merkePuppe,
    },
    schritt(z) {
      for (const s of z.spieler) if (!s.tot) bediene(z, s);
      rechnePuppen(z, PUPPEN);
      schiesseZurueck(z);
    },
    zeichnen: [
      { ebene: 30, male: malePuppen },
      { ebene: 60, male: maleNamen },
      { ebene: 96, fest: true, male: maleHilfe },
    ],
  });
}
