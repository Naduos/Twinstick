// Der Sprung auf den weiter entfernten Spieler. Erst duckt er sich. Hebt er ab, erscheint der Umriss und steht fest.
import { bewegeKreis } from '../kern/kollision.js';
import { bebe } from '../kern/kamera.js';
import { lebende, verletze } from '../kern/schaden.js';
import { SPRUNG } from './zahlen.js';
import { MITTE, imHangar } from './hangar.js';
import { FORT, abstand, drohnen, richtung, setzeHin, wechsle } from './zustand.js';
import { zerbrich } from './truemmer.js';

// So lange duckt er sich noch und ist verwundbar
export const absprung = (b) => (b.wut ? SPRUNG.duckenWut : SPRUNG.ducken);
export const UNSICHTBAR_AB = 14;               // so lange nach dem Absprung sieht man ihn noch
export const sprungdauer = (b) => absprung(b) + SPRUNG.luft;

export function springe(z, b) { wechsle(z, b, 'springt'); }

// In der Luft brennt er auch nicht weiter.
export function hebeAb(z, b, g) {
  const da = lebende(z.spieler);
  const ziel = da.length ? da.reduce((a, s) => (abstand(s, b.ort) > abstand(a, b.ort) ? s : a)) : MITTE;
  b.nach = imHangar(ziel, SPRUNG.umriss - 10);
  bebe(z, 5, 14);
  for (const o of [g, ...drohnen(z)]) { setzeHin(o, { x: FORT, y: FORT }); o.schonBis = z.schritt + SPRUNG.luft; }
}

export function lande(z, b, g) {
  b.ort = b.nach; b.nach = null;
  setzeHin(g, b.ort);
  bebe(z, 14, 30);
  for (const s of lebende(z.spieler)) {
    const d = abstand(s, b.ort);
    if (d > SPRUNG.stoss) continue;
    if (d <= SPRUNG.umriss) verletze(z, s, SPRUNG.schaden, g.id);
    const r = richtung(b.ort, s);
    b.stoesse.push({ id: s.id, x: r.x, y: r.y, bis: z.schritt + 14 });
  }
  zerbrich(z, (d) => abstand(d, b.ort) < SPRUNG.umriss + d.radius * 0.5);
}

export function rechneStoesse(z, b) {
  for (const p of b.stoesse) {
    const s = z.spieler.find((o) => o.id === p.id), rest = p.bis - z.schritt;
    if (s && !s.tot && rest > 0) bewegeKreis(z, s, p.x * rest * 1.3, p.y * rest * 1.3);
  }
  b.stoesse = b.stoesse.filter((p) => z.schritt < p.bis);
}

// Durch den stehenden Boss fährt niemand hindurch.
export function halteFern(z, b, g) {
  for (const s of lebende(z.spieler)) {
    const zuNah = 62 + s.radius - abstand(s, g);
    if (zuNah <= 0) continue;
    const r = richtung(g, s);
    bewegeKreis(z, s, r.x * Math.min(6, zuNah), r.y * Math.min(6, zuNah));
  }
}
