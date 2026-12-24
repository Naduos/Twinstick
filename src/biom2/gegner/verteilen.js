// Legt für eine fertige Map fest, welche Gegner wo stehen, wer sich tarnt und wer im Dorf noch in den Häusern wartet.
import { artVon } from '../../kern/gegner/arten.js';
import { inWand } from '../../kern/kollision.js';
import { ellipse } from '../../kern/formen.js';
import { waehle, zufall } from '../../kern/zufall.js';
import { NORMALE } from '../plan.js';

const PILZE = ['pilzkrieger', 'sporenwerfer', 'pilzschamane', 'pilzmutter', 'teilpilz'];
const PFLANZEN = ['dornenschleuder', 'rankenpeitscher', 'wurzler', 'bluetenauge', 'blattwaechter'];
const TIERE = ['leuchtmotte', 'giftschlange'];
export const HELFER = ['pilzmutter', 'pilzschamane', 'blattwaechter'];                // halb so oft wie die anderen
export const IM_DORF = PILZE, UEBERALL = [...PILZE, ...PFLANZEN, ...TIERE];
const GETARNT = 0.25, IM_HAUS = 0.6;                 // Anteile
const VOR_TUER = 46;

// Jeder Helfer steht einmal in der Liste, alle anderen zweimal.
const lose = (arten) => arten.flatMap((a) => (HELFER.includes(a) ? [a] : [a, a]));
const DORF = lose(IM_DORF), WALD = lose(UEBERALL);
const OHNE_HELFER = (liste) => liste.filter((a) => !HELFER.includes(a));

// Eine Gruppe nur aus Helfern hätte niemanden, dem sie helfen können.
function mitAngreifer(q, gruppe, liste) {
  if (gruppe.length && gruppe.every((g) => HELFER.includes(g.art))) gruppe[0].art = waehle(q, OHNE_HELFER(liste));
}

// Die Stellen vor den Hauseingängen eines Dorfs
function eingaenge(welt, raum, frei) {
  return welt.einrichtung.filter((d) => /haus/.test(d.art) && d.x > raum.x && d.y > raum.y && d.x < raum.x + raum.b && d.y < raum.y + raum.h).map((d) => {
    const n = NORMALE[d.viertel], w = d.radius + VOR_TUER;
    return { x: Math.round(d.x + n.x * w), y: Math.round(d.y + n.y * w) };
  }).filter((p) => frei(p));
}

export function besetzePlaetze(q, welt, frei) {
  const gruppen = new Map();
  for (const p of welt.gegnerplaetze) {
    const raum = p.raum === undefined ? null : welt.raeume[p.raum], dorf = raum?.typ === 'dorf';
    p.art = waehle(q, raum ? (dorf ? DORF : WALD) : OHNE_HELFER(WALD));               // auf den Wegen steht selten mehr als einer
    if (!raum) continue;
    if (!gruppen.has(p.raum)) gruppen.set(p.raum, []);
    gruppen.get(p.raum).push(p);
  }
  for (const [id, gruppe] of gruppen) {
    const raum = welt.raeume[id], dorf = raum.typ === 'dorf', tueren = dorf ? eingaenge(welt, raum, frei) : [];
    mitAngreifer(q, gruppe, dorf ? DORF : WALD);
    for (const p of gruppe) {
      if (tueren.length && zufall(q) < IM_HAUS) Object.assign(p, waehle(q, tueren), { haus: true });
      else if (!dorf && !TIERE.includes(p.art) && zufall(q) < GETARNT) p.getarnt = true;
    }
  }
}

// Die nächste Stelle am Rand der Lichtung, von dort springen Tiere herein.
function amRand(welt, p) {
  const strahlen = ellipse(0, 0, 1, 1, 6);
  for (let w = 60; w < 900; w += 20) for (const r of strahlen) if (inWand({ welt }, p.x + r.x * w, p.y + r.y * w, 4)) return { vonX: Math.round(p.x + r.x * w), vonY: Math.round(p.y + r.y * w) };
  return { vonX: p.x, vonY: p.y };
}

export function besetzeWellen(q, welt) {
  for (const t of welt.tuerraeume) {
    for (const welle of t.wellen) {
      for (const g of welle) g.art = waehle(q, WALD);
      mitAngreifer(q, welle, WALD);
      for (const g of welle) {
        [g.wie] = artVon(g).auftritt;
        if (g.wie === 'dickicht') Object.assign(g, amRand(welt, g));
      }
    }
  }
}
