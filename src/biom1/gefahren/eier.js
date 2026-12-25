// Eier platzen, wenn man sie trifft oder zu nah herankommt. Vorher schwellen sie grün an und zeigen, wie weit es reicht.
// Wer dann im Kreis steht, ob Spieler oder Gegner, ist 2 Sekunden lang verschleimt: 35 % langsamer, und er verliert in der Zeit
// 20 % der Leben, die er in dem Moment noch hat. Das steht in o.verschleimt: { bis, schaden, offen, naechster }.
import { lebende } from '../../kern/schaden.js';
import { friereEin } from '../../kern/wirkungen.js';
import { wandDazwischen } from '../../kern/einrichtung.js';
import { melde } from '../../kern/systeme.js';
import { istEi } from '../dinge/arten.js';
import { LANGSAMER } from '../zustand.js';
import { zehre } from './schaden.js';

export const NAH = 85;                 // so nah darf man an ein Ei heran, gemessen von Mitte zu Mitte
export const WARNEN = 45;              // Schritte vom Anschwellen bis zum Platzen
export const RADIUS = 115;             // so weit spritzt es
export const DAUER = 120;
export const ANTEIL = 0.2;             // Teil der jetzigen Leben, den es kostet
const MALE = 4, TAKT = DAUER / MALE;   // so oft in kleinen Stücken
export const NACHSPIEL = 90;           // Schritte, die man den Fleck noch sieht

const weit2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

const schwelle = (z, d) => z.biom1.platzend.push({ x: d.x, y: d.y, gross: Number(d.art.at(-1)), viertel: d.viertel, ab: z.schritt });

// Zerschossen: Der Kern hat das Ei schon weggeräumt.
export function zerschossen(z, { ding }) {
  if (z.biom1 && istEi(ding)) schwelle(z, ding);
}

function verschleime(z, o) {
  o.verschleimt = { bis: z.schritt + DAUER, schaden: (o.leben * ANTEIL) / MALE, offen: MALE, naechster: z.schritt + TAKT };
  if (o.team === 'gegner') friereEin(z, o, { anteil: LANGSAMER, dauer: DAUER, eis: false });
}

export function rechneEier(z) {
  const da = lebende(z.spieler), b = z.biom1;
  const zuNah = da.length ? z.einrichtung.filter((d) => istEi(d) && da.some((s) => weit2(s, d) < NAH * NAH)) : [];
  if (zuNah.length) {
    z.einrichtung = z.einrichtung.filter((d) => !zuNah.includes(d));
    for (const d of zuNah) schwelle(z, d);
  }
  for (const e of b.platzend) {
    if (z.schritt - e.ab < WARNEN) continue;
    b.geplatzt.push({ x: e.x, y: e.y, ab: z.schritt });
    melde(z, 'geraeusch', { name: 'biom1-ei', x: e.x, y: e.y });
    for (const o of lebende([...z.spieler, ...z.gegner])) if (weit2(o, e) < (RADIUS + o.radius) ** 2 && !wandDazwischen(z, e, o)) verschleime(z, o);
  }
  b.platzend = b.platzend.filter((e) => z.schritt - e.ab < WARNEN);
  b.geplatzt = b.geplatzt.filter((e) => z.schritt - e.ab < NACHSPIEL);
}

export function rechneVerschleimte(z) {
  for (const o of [...z.spieler, ...z.gegner]) {
    const v = o.verschleimt;
    if (!v) continue;
    if (!o.tot && v.offen > 0 && z.schritt >= v.naechster && zehre(z, o, v.schaden)) { v.offen--; v.naechster = z.schritt + TAKT; }
    if (o.tot || z.schritt >= v.bis) o.verschleimt = null;
  }
}
