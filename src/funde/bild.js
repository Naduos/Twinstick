import { PIXEL, figur, maleFigur, maleSchein } from '../kern/pixel/bilder.js';
import { schimmer } from '../kern/pixel/schimmer.js';
import { maleText, textbreite } from '../kern/pixel/schrift.js';
import { maleTaste } from '../kern/pixel/tasten.js';
import { SELTENHEITEN, beschreibung } from '../kern/gegenstaende.js';
import { inReichweite } from './aufheben.js';

const HEILZEIT = 50;                   // Schritte, die man "+25" sieht

export const farbeVon = (g) => SELTENHEITEN[g.seltenheit].farbe;
function bildVon(g) {
  const f = figur(`gegenstand/${g.sorte}`, 28, 18, beschreibung(g).teile ?? (() => []));
  return beschreibung(g).einzigartig ? schimmer(f, g.sorte) : f;
}
const puls = (z, id) => Math.sin((z.schritt + id * 17) / 22);

// Schraubenschlüssel, schräg liegend: rechts oben das offene Maul, links unten der Ring
const SCHRAEG = Math.SQRT1_2;
const gekippt = (punkte) => punkte.map(([x, y]) => [(x + y) * SCHRAEG, (y - x) * SCHRAEG]);
const HEILUNG = () => [
  { form: 'ring', x: -5.6, y: 5.6, r: 3.1, dick: 2.8, farbe: 'metall', ton: 4 },
  { form: 'vieleck', farbe: 'metall', ton: 4, punkte: gekippt([
    [-5, -1.7], [4, -1.7], [6, -4.8], [11.6, -4.4], [11.6, -1.7], [8, -1.7],
    [8, 1.7], [11.6, 1.7], [11.6, 4.4], [6, 4.8], [4, 1.7], [-5, 1.7],
  ]) },
  { form: 'linie', x: -2.6, y: 2.6, x2: 1.8, y2: -1.8, dick: 1.2, farbe: 'mint', ton: 4, flach: true },
];

const KREUZ = () => [
  { form: 'kasten', b: 7, h: 2.6, farbe: 'mint', ton: 4, flach: true },
  { form: 'kasten', b: 2.6, h: 7, farbe: 'mint', ton: 4, flach: true },
];

// Der Schein in der Farbe der Seltenheit ist immer zu sehen, auch von weitem.
export function maleFunde(ctx, z) {
  for (const h of z.heilungen) {
    maleSchein(ctx, h.x, h.y, 16, 'mint', 0.3 + 0.08 * puls(z, h.id));
    maleFigur(ctx, figur('heilung', 24, 24, HEILUNG), h.x, h.y, 2);
  }
  for (const f of z.funde) {
    const farbe = farbeVon(f.gegenstand);
    maleSchein(ctx, f.x, f.y, 24, farbe, 0.6 + 0.15 * puls(z, f.id));
    maleFigur(ctx, bildVon(f.gegenstand), f.x, f.y, 2);
  }
}

// Name und Taste, sobald ein Roboter nah genug ist. Stehen beide davor, sieht man beide Tasten.
export function maleBeschriftung(ctx, z) {
  if (z.pause) return;
  for (const f of z.funde) {
    const wer = z.spieler.filter((s) => inReichweite(z, s) === f);
    if (!wer.length) continue;
    maleText(ctx, beschreibung(f.gegenstand).name, f.x, f.y - 66, farbeVon(f.gegenstand));
    wer.forEach((s, i) => maleTaste(ctx, 'aufheben', s.platz, f.x + (i - (wer.length - 1) / 2) * 44, f.y - 40));
  }
}

export function maleGeheilt(ctx, z, bild) {
  for (const s of z.spieler) {
    const alter = s.geheilt ? z.schritt - s.geheilt.am : HEILZEIT;
    if (alter >= HEILZEIT || s.tot) continue;
    const { x, y } = bild.pos(s);
    maleSchein(ctx, x, y, 24, 'mint', 0.6 * (1 - alter / HEILZEIT));
    const text = `${s.geheilt.menge}`, hoch = y - 48 - alter * 0.5;
    maleFigur(ctx, figur('geheilt', 9, 9, KREUZ), x - (textbreite(text) * PIXEL) / 2 - 6, hoch);
    maleText(ctx, text, x + 12, hoch, 'mint');
  }
}
