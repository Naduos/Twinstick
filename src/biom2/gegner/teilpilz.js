// Teilpilz: rennt heran und rammt aus kurzer Entfernung. Wird er besiegt, zerfällt er in zwei kleine, schnelle Hälften.
import { bewegeKreis, kreiseTreffen } from '../../kern/kollision.js';
import { verletze } from '../../kern/schaden.js';
import { TAKT } from '../../kern/werte.js';
import { fahre, jage, wechsle } from '../../kern/gegner/verhalten.js';
import { richtung } from '../../kern/gegner/wegsuche.js';
import { melde } from '../../kern/systeme.js';
import { FLACH, RUND, kreis, linie } from '../formteile.js';
import { art, stelleKleinen } from './art.js';
import { augen, fuesse, maleBahn, maleKoerper, schrittbild, stacheln, tonVon } from './bild.js';

const DUCKEN = 22, PAUSE = 42;                       // Schritte
const ENTFERNUNG = 150, SPRUNG = 190, SCHNELLER = 2.6;

function handle(z, g, lage) {
  if (g.zustand === 'jagen') {
    if (lage.frei && lage.weit < ENTFERNUNG) { g.blick = richtung(g, lage.ziel); wechsle(z, g, 'ducken', DUCKEN); } else jage(z, g, lage);
  } else if (g.zustand === 'springen') {
    const wand = fahre(z, g, g.blick, g.tempo * SCHNELLER), opfer = lage.spieler.find((s) => kreiseTreffen(g, s));
    if (opfer) verletze(z, opfer, g.schaden, g.id);
    if (opfer || wand || z.schritt >= g.bis) wechsle(z, g, 'pause', PAUSE);
  } else if (z.schritt >= g.bis) {
    if (g.zustand === 'ducken') wechsle(z, g, 'springen', Math.round(SPRUNG / (g.tempo * SCHNELLER * TAKT))); else wechsle(z, g, 'jagen');
  }
}

export function teile2(z, g) {
  if (g.art !== 'teilpilz') return;
  for (const s of [-1, 1]) {
    const k = stelleKleinen(z, g, 'teilpilzKlein', g.x, g.y);
    if (!k) continue;
    k.seite = s;
    bewegeKreis(z, k, -g.blick.y * s * (k.radius + 4), g.blick.x * s * (k.radius + 4));
    wechsle(z, k, 'pause', 24);
  }
  melde(z, 'geraeusch', { name: 'zerfaellt', x: g.x, y: g.y });
}

// Zwei Hüte, zusammengewachsen, mit einer Naht in der Mitte
const haelfte = (g, r, s, y) => {
  const ton = tonVon(g, 3), R = r * 0.72;
  return [kreis(-r * 0.1, y, R, 'orange', Math.max(0, ton - 2)), kreis(-r * 0.1, y, R - 1, 'orange', ton, RUND), kreis(-r * 0.3, y + s * r * 0.2, r * 0.14, 'orange', 5, FLACH), kreis(r * 0.15, y + s * r * 0.3, r * 0.11, 'orange', 5, FLACH)];
};
const lange = (g) => (g.zustand === 'springen' ? 1 : g.zustand === 'ducken' ? -1 : 0);
const warne = (ctx, z, g, x, y) => { if (g.zustand === 'ducken') maleBahn(ctx, z, g, x, y, SPRUNG); };

art({
  name: 'teilpilz', tarnung: 'pilzgruppe', handle, warne,
  male(ctx, z, g, x, y) {
    const l = lange(g), lauf = l ? 0 : schrittbild(z, g);
    maleKoerper(ctx, g, x, y, `${l}/${lauf}`, (r) => [
      ...fuesse(r, lauf, 'metall', 3), kreis(r * (0.42 + l * 0.15), 0, r * 0.62, 'metall', 4), ...augen(r * (0.85 + l * 0.15), r * 0.42, Math.max(0.9, r * 0.13)), ...stacheln(g, r),
      ...haelfte(g, r, -1, -r * 0.42), ...haelfte(g, r, 1, r * 0.42), linie(-r * 0.85, 0, r * 0.55, 0, 1.4, 'rauch', 0, FLACH), ...[-0.55, -0.15, 0.25].map((a) => linie(a * r, -r * 0.16, a * r + 0.01, r * 0.16, 1, 'pink', 4, FLACH)),
    ], { schein: 'orange' });
  },
});
art({
  name: 'teilpilzKlein', klein: true, handle, warne, neu(z, g) { g.seite = 1; },
  male(ctx, z, g, x, y) {
    const l = lange(g), lauf = l ? 0 : schrittbild(z, g, 5), s = g.seite;
    maleKoerper(ctx, g, x, y, `${l}/${lauf}/${s}`, (r) => [
      ...fuesse(r, lauf, 'metall', 3), kreis(r * (0.45 + l * 0.15), 0, r * 0.6, 'metall', 4), ...augen(r * (0.9 + l * 0.15), r * 0.3, 0.9),
      ...haelfte(g, r * 1.25, s, 0), linie(-r * 0.8, -s * r * 0.62, r * 0.6, -s * r * 0.62, 2, 'pink', 3, FLACH),          // die Schnittkante
    ], { hoehe: 2 });
  },
});
