// Zwei flache Felder über jedem Lebensbalken: linke und rechte Schulter. Beim Laden wird das Feld von links nach
// rechts wieder hell, am Ende blitzt es kurz. Die Taste steht klein im Feld.
// Mit der Erweiterung Ladung zeigen Punkte, wie viele Ladungen bereit sind: am Boden des Felds, für die Standardwaffe darüber.
import { SICHT_B, SICHT_H } from '../kern/werte.js';
import { PIXEL } from '../kern/pixel/bilder.js';
import { REIHEN } from '../kern/pixel/farben.js';
import { BESCHRIFTUNG } from '../kern/pixel/tasten.js';
import { werteVon } from '../kern/gegenstaende.js';
import { ladestand } from '../kern/ladungen.js';
import { geraetVonPlatz } from '../kern/eingabe/plaetze.js';
import { bildVon, hell, reiheVon, versatz } from './gegenstandsbild.js';
import { maleFlaeche } from './stift.js';

const B = 55, H = 18, LUECKE = 2;                    // zusammen so breit wie der Lebensbalken: 112
const RAND = 9, BALKEN = 13, ABSTAND = 4;            // Lebensbalken: Abstand zum Bildrand und Höhe, darüber die Felder
const PLATZ = 3;                                     // Rand um die Fläche, für den Blitz
const TASTE = 14;                                    // so viel Platz braucht die Taste links im Feld
const BLITZ = 12;                                    // Schritte
const PUNKTE = 5;                                    // Höhe der Zeile über den Feldern

// Eine Reihe Punkte ab x, leuchtend heißt bereit. Passen sie nicht in die Breite b, rücken sie zusammen.
export function punktreihe(anzahl, b) {
  const abstand = Math.min(4, b / anzahl), dick = abstand >= 3 ? 2 : 1;
  return Array.from({ length: anzahl }, (_, i) => ({ x: Math.floor(i * abstand), dick }));
}

function malePunkte(m, x, y, b, bereit, alle) {
  const reihe = punktreihe(alle, b);
  m.kasten(x - 1, y - 1, reihe.at(-1).x + reihe.at(-1).dick + 2, 4, '#05070b');
  reihe.forEach((p, i) => m.kasten(x + p.x, y, p.dick, 2, i < bereit ? REIHEN.gelb[5] : REIHEN.metall[1]));
}

// 0 = gerade benutzt, 1 = bereit
export function ladung(z, g) {
  if (g.bereitAb === undefined || z.schritt >= g.bereitAb) return 1;
  return Math.max(0, (z.schritt - g.benutztAm) / (g.bereitAb - g.benutztAm));
}

// 1 = gerade fertig geladen, dann schnell weniger bis 0
export function blitz(z, g) {
  const alter = g.bereitAb === undefined || g.bereitAb <= g.benutztAm ? BLITZ : z.schritt - g.bereitAb;
  return alter < 0 || alter >= BLITZ ? 0 : 1 - alter / BLITZ;
}

function maleFeld(m, z, g, x, y, taste) {
  const voll = g ? ladung(z, g) : 1, mitte = x + TASTE + (B - TASTE) / 2;
  m.rahmen(x, y, B, H, !g ? REIHEN.wand[3] : voll < 1 ? REIHEN[reiheVon(g)][2] : hell(g), '#080c10');
  m.nurIn(x + 1, y + 1, B - 2, H - 2, () => {
    if (!g) {                                        // flache leere Halterung, wie am Roboter
      m.kasten(mitte - 8, y + 6, 16, 6, REIHEN.metall[1], 0.8);
      m.kasten(mitte - 6, y + 8, 12, 2, REIHEN.kette[0], 0.8);
      return;
    }
    m.kasten(x + 1, y + 1, B - 2, H - 2, REIHEN.wand[voll < 1 ? 3 : 2]);
    m.bild(bildVon(g), mitte + versatz(g) * 2, y + H / 2, 2);
    if (voll < 1) {
      const b = Math.round((B - 2) * voll);
      m.kasten(x + 1 + b, y + 1, B - 2 - b, H - 2, '#05070b', 0.74);
      m.kasten(x + 1 + b, y + 1, 1, H - 2, hell(g));
    }
    const { bereit, alle } = ladestand(z, g);
    if (alle > 1) malePunkte(m, x + TASTE, y + H - 4, B - TASTE - 2, bereit, alle);
  });
  m.textAb(taste, x + 1, y + H / 2, g ? 'metall' : 'rauch');
  const licht = g ? blitz(z, g) : 0;
  if (licht) {
    m.kasten(x, y, B, H, '#ffffff', 0.7 * licht);
    if (licht > 0.4) m.rand(x - 2, y - 2, B + 4, H + 4, '#ffffff', 2);
  }
}

export function maleSchulterfelder(ctx, z) {
  if (z.phase === 'start') return;
  for (const s of z.spieler) {
    const b = 2 * B + LUECKE, x = s.platz ? SICHT_B / PIXEL - RAND - b : RAND, y = SICHT_H / PIXEL - RAND - BALKEN - ABSTAND - H;
    if (s.tot) ctx.globalAlpha = 0.4;
    maleFlaeche(ctx, `schultern/${s.platz}`, x - PLATZ, y - PLATZ, b + 2 * PLATZ, H + 2 * PLATZ, (m) => {
      ['schulterL', 'schulterR'].forEach((slot, i) => {
        maleFeld(m, z, s.slots[slot], PLATZ + i * (B + LUECKE), PLATZ, BESCHRIFTUNG[slot][geraetVonPlatz(s.platz)]);
      });
    });
    const vorrat = s.slots.standardwaffe ? werteVon(s.slots.standardwaffe).vorrat ?? 0 : 0;
    if (vorrat) maleFlaeche(ctx, `vorrat/${s.platz}`, x, y - PLATZ - PUNKTE, b, PUNKTE, (m) => malePunkte(m, 1, 1, b - 2, s.feuer.gespart, vorrat));
    ctx.globalAlpha = 1;
  }
}
