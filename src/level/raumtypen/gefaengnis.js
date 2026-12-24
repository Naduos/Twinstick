// Gefängnis: der erste Raum im ersten Level. Zellen an zwei gegenüberliegenden Wänden, zwei davon stehen offen.
import { waehle, zufall, zufallGanz } from '../../kern/zufall.js';
import { SICHT_B, SICHT_H } from '../../kern/werte.js';
import { FELD } from '../raster.js';
import { dreh, gruppe } from '../gruppen.js';
import { HINTEN, kasten } from '../einrichter.js';

const LANG = 256, TIEF = 192;        // eine Zelle, innen ohne die Dicke der Gitter
const GITTER = 128;
const START = { x: 45, y: 0 };       // von der Mitte der Zelle, wenn die Wand oben ist
const MINDESTENS = 4;

// Größe in Feldern, noch ohne Platz auf der Map
export function gefaengnisraum(q) {
  const lang = zufallGanz(q, 22, 30), kurz = zufallGanz(q, 16, 20);
  const [b, h] = zufall(q) < 0.5 ? [lang, kurz] : [kurz, lang];
  return { form: 'rechteck', b, h, tueren: [] };
}

function zelle(offen) {
  const vorn = TIEF / 2, teile = [['pritsche', -LANG / 2 + 36, -vorn + 60], ['gitter', -GITTER / 2, vorn]];
  if (offen) teile.push(['zellentuerOffen', GITTER - 6, vorn + 56]);
  else teile.push(['zellentuerOffen', GITTER / 2, vorn, 1]);
  return teile;
}
const SEITENWAND = [-TIEF / 2 + GITTER / 2, TIEF / 2 - GITTER / 2];

// Stellt ein, ohne die Mitte zu verschieben.
const stelle = (e, teile, x, y, viertel) => {
  for (const [art, tx, ty, v = 0] of teile) {
    const p = dreh(tx, ty, viertel);
    e.fest(gruppe([[art, 0, 0]]), x + p.x, y + p.y, (v + viertel) % 4);
  }
};

function zellenplaetze(e, viertel) {
  const { raum: r, sperren } = e, quer = viertel % 2, { x: dx, y: dy } = HINTEN[viertel];
  const lang = quer ? r.h : r.b, plaetze = [];
  for (let s = 0; s + LANG <= lang;) {
    const m = s + LANG / 2;
    const x = quer ? r.x + (dx > 0 ? r.b - TIEF / 2 : TIEF / 2) : r.x + m, y = quer ? r.y + m : r.y + (dy > 0 ? r.h - TIEF / 2 : TIEF / 2);
    const k = kasten(x, y, quer ? TIEF : LANG, quer ? LANG : TIEF);
    if (sperren.some((t) => k.x < t.x + t.b && t.x < k.x + k.b && k.y < t.y + t.h && t.y < k.y + k.h)) { s += FELD; continue; }
    plaetze.push({ x, y, viertel, von: s, bis: s + LANG, lang });
    s += LANG;
  }
  return plaetze;
}

// Setzt welt.startplaetze. Gibt false zurück, wenn zu wenig Zellen Platz haben.
export function gefaengnis(e) {
  const { q, raum: r, welt } = e;
  const waende = (r.b >= r.h ? [0, 2] : [1, 3]).map((v) => zellenplaetze(e, v)), zellen = waende.flat();
  const start = ({ x, y, viertel }) => { const p = dreh(START.x, START.y, viertel); return { x: x + p.x, y: y + p.y }; };
  // Beide müssen auf einen Bildschirm passen.
  const paare = zellen.flatMap((a, i) => zellen.slice(i + 1).map((b) => [a, b])).filter(([a, b]) => {
    const p = start(a), s = start(b);
    return Math.abs(p.x - s.x) <= SICHT_B - 160 && Math.abs(p.y - s.y) <= SICHT_H - 160;
  });
  if (zellen.length < MINDESTENS || !paare.length) return false;
  const offen = waehle(q, paare);
  if (zufall(q) < 0.5) offen.reverse();
  for (const z of zellen) stelle(e, zelle(offen.includes(z)), z.x, z.y, z.viertel);
  // Gitter zwischen den Zellen und an freien Enden
  for (const wand of waende) {
    const fugen = new Map();
    for (const z of wand) for (const s of [z.von, z.bis]) if (s > 0 && s < z.lang) fugen.set(s, z);
    for (const [s, z] of fugen) {
      const quer = z.viertel % 2, x = quer ? z.x : r.x + s, y = quer ? r.y + s : z.y;
      stelle(e, SEITENWAND.map((t) => ['gitter', 0, t, 1]), x, y, z.viertel);
    }
  }
  welt.startplaetze = offen.map(start);
  return true;
}
