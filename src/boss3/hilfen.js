// Kleine Helfer, die alle Angriffe benutzen.
import { bebe } from '../kern/kamera.js';
import { lebende, verletze } from '../kern/schaden.js';
import { melde } from '../kern/systeme.js';
import { MITTE } from './arena.js';
import { FORT, abstand, mische, richtung, setzeHin, weiter } from './zustand.js';

export const ton = (z, name, p) => melde(z, 'geraeusch', { name: `boss3-${name}`, x: p?.x, y: p?.y });
export function staub(z, b, p, radius) { b.staub.push({ x: p.x, y: p.y, radius, ab: z.schritt }); }
export function krach(z, b, p, name, stark = 12) {
  bebe(z, stark, 26);
  ton(z, name, p);
  staub(z, b, p, 130);
}

export const naechster = (z, p) => lebende(z.spieler).reduce((a, s) => (!a || abstand(s, p) < abstand(a, p) ? s : a), null);
// Der Reihe nach immer ein anderer
export function abwechselnd(z, b) {
  const da = lebende(z.spieler);
  return da.length ? da[b.reihum++ % da.length] : null;
}
export const lebt = (z, id) => lebende(z.spieler).find((s) => s.id === id) ?? null;
export const mitteDerSpieler = (z) => {
  const da = lebende(z.spieler);
  return da.length ? { x: da.reduce((a, s) => a + s.x, 0) / da.length, y: da.reduce((a, s) => a + s.y, 0) / da.length } : MITTE;
};
export function triffImKreis(z, p, radius, schaden, von) {
  for (const s of lebende(z.spieler)) if (abstand(s, p) < radius + s.radius * 0.5) verletze(z, s, schaden, von);
}

// Kopf an eine Stelle, und der Körper dahinter vom Loch bis zum Nacken. bogen: so weit biegt er sich zur Seite
export function setzeKopf(b, g, p, hoch = 0, bogen = 26) {
  const alt = b.kopf ?? p;
  b.kopf = { x: p.x, y: p.y, altX: alt.x, altY: alt.y, hoch };
  g.x = p.x; g.y = p.y;
  if (g.altX === FORT) setzeHin(g, p);
  const r = richtung(b.loch, p, b.blick), m = mische(b.loch, p, 0.5);
  b.koerper = [{ ...b.loch, hoch: 0 }, { x: m.x - r.y * bogen, y: m.y + r.x * bogen, hoch: hoch * 0.5 }, { ...weiter(p, b.blick, -14), hoch }];
}
// Steckt im Boden: Nichts trifft ihn, der Lebensbalken bleibt.
export function verstecke(z, b, g) {
  b.kopf = null;
  setzeHin(g, { x: FORT, y: FORT });
  g.schonBis = z.schritt + 2;
  g.brennt = null;
}
