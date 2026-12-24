// Im Dorf wartet ein Teil der Bewohner in den Häusern. Ist ein Spieler im Dorf, kommen sie nach und nach heraus.
// z.hausgegner = [{ id, x, y, art, staerke, raum, ab }]   ab: Schritt, in dem der Eingang zu glühen beginnt, sonst null
import { imGebiet } from '../../kern/gebiete.js';
import { lebende } from '../../kern/schaden.js';
import { abstand } from '../../kern/gegner/wegsuche.js';
import { melde } from '../../kern/systeme.js';
import { maleSchein } from '../../kern/pixel/bilder.js';
import { imBild } from './bild.js';

export const WARNUNG = 50, ALLE = 80;                // Schritte: so lange glüht der Eingang, so viel Zeit liegt zwischen zweien
export const HOECHSTENS = 9;                         // so viele wache Gegner im Dorf, dann warten die anderen

// "gegner" hat sie schon aufgestellt. Hier verschwinden sie im Haus, bis sie an der Reihe sind.
export function schickeInsHaus(z) {
  const drin = z.gegner.filter((g) => g.haus);
  z.gegner = z.gegner.filter((g) => !g.haus);
  z.hausgegner = drin.map(({ id, x, y, art, staerke }) => ({ id, x, y, art, staerke, raum: z.welt.raeume.find((r) => r.typ === 'dorf' && imGebiet(r, { x, y })).id, ab: null }));
  z.hausAb = 0;
}

export function rechneHaeuser(z) {
  if (!z.hausgegner.length) return;
  const da = lebende(z.spieler);
  for (const h of z.hausgegner) {
    if (h.ab === null || z.schritt < h.ab + WARNUNG || da.some((s) => abstand(s, h) < 70)) continue;       // niemand kommt in einem Spieler heraus
    h.fertig = true;
    const vorher = z.gegner.length;
    melde(z, 'stelleGegnerAuf', { x: h.x, y: h.y, art: h.art, staerke: h.staerke });
    if (z.gegner[vorher]) { z.gegner[vorher].haus = false; z.gegner[vorher].wach = true; }
  }
  z.hausgegner = z.hausgegner.filter((h) => !h.fertig);
  if (z.schritt < z.hausAb) return;
  for (const id of new Set(z.hausgegner.map((h) => h.raum))) {
    const raum = z.welt.raeume.find((r) => r.id === id);
    if (!da.some((s) => imGebiet(raum, s))) continue;
    const draussen = lebende(z.gegner).filter((g) => g.wach && imGebiet(raum, g)).length + z.hausgegner.filter((h) => h.ab !== null).length;
    const naechster = z.hausgegner.find((h) => h.raum === id && h.ab === null && !z.hausgegner.some((o) => o.ab !== null && o.x === h.x && o.y === h.y));
    if (!naechster || draussen >= HOECHSTENS) continue;
    naechster.ab = z.schritt;
    z.hausAb = z.schritt + ALLE;
    melde(z, 'geraeusch', { name: 'haustuer', x: naechster.x, y: naechster.y });
  }
}

export function maleHaeuser(ctx, z, bild) {
  for (const h of z.hausgegner) {
    if (h.ab === null || !imBild(h, bild)) continue;
    const t = Math.min(1, (z.schritt - h.ab) / WARNUNG);
    maleSchein(ctx, h.x, h.y, 26, 'rot', 0.25 + 0.5 * t * (0.6 + 0.4 * Math.sin(z.schritt / 3)));
    maleSchein(ctx, h.x, h.y, 14, 'mint', 0.6 * t);
  }
}
