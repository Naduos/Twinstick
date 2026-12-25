import { PIXEL, figurAus, gedreht, maleFigur, maleGross, maleSchein } from '../kern/pixel/bilder.js';
import { SPIELERREIHE } from '../kern/pixel/farben.js';
import { roboterbild } from '../kern/pixel/roboterbild.js';
import { maleExplosion } from '../kern/pixel/explosion.js';
import { geschuetzt } from './leben.js';
import { animationen, slotname } from './slotteile.js';
import { fahrwerk, oberkoerperbild } from './teile.js';
import { maleSpielerrand } from './spielerrand.js';
import { kopfbild, maleDampf, maleTankkopf, wannenbild } from './tank.js';

const DREHUNG = Math.PI / 32;          // Winkel zwischen zwei Bildern: 64 pro Umdrehung
const BLINKEN = 5;                    // Schritte zwischen hell und blass

function maleEinen(ctx, z, s, bild) {
  const { x, y } = bild.pos(s), farbe = SPIELERREIHE[s.platz], wie = `${farbe}/${s.tot ? 'tot' : 'heil'}`;
  const weg = Math.floor((x * s.fahrt.x + y * s.fahrt.y) / PIXEL);      // Ketten laufen mit dem Weg mit
  const lauf = s.tot ? 0 : ((-weg % 3) + 3) % 3;
  const n = Math.round(Math.atan2(s.ziel.y, s.ziel.x) / DREHUNG);
  const takt = z.schritt + (z.zeitstopp?.seit ?? 0), blass = z.phase !== 'start' && geschuetzt(z, s) && Math.floor(takt / BLINKEN) % 2 === 1;
  const bilder = s.tot ? {} : animationen(z, s);
  if (blass) ctx.globalAlpha = 0.3;
  const unten = s.tank ? wannenbild(s, farbe, lauf) : gedreht(`fahrwerk/${wie}/${lauf}`, 30, s.fahrt, () => fahrwerk(farbe, lauf, s.tot));
  const oben = figurAus(`oberkoerper/${wie}/${slotname(s.slots, bilder)}/${n}`, () => oberkoerperbild(farbe, s.tot, s.slots, n * DREHUNG, bilder));
  if (s.tank) maleDampf(ctx, s, x, y);
  maleFigur(ctx, unten, x, y, 3);
  if (!s.tot && !blass) maleSchein(ctx, x, y, 22, farbe, 0.16);
  maleFigur(ctx, oben, x, y, 1);
  if (s.tank) maleTankkopf(ctx, takt, s, x, y, farbe);
  if (z.spieler.length > 1 && !s.tot) maleSpielerrand(ctx, s.tank ? [unten, oben, kopfbild(s, farbe)] : [unten, oben], x, y, farbe);
  ctx.globalAlpha = 1;
}

export const maleRoboter = (ctx, z, bild) => z.spieler.forEach((s) => { if (!s.tot) maleEinen(ctx, z, s, bild); });
export const maleWracks = (ctx, z, bild) => z.spieler.forEach((s) => { if (s.tot) maleEinen(ctx, z, s, bild); });

// Groß für Menüs, nach oben zeigend und in Ruhe. Nach einer Niederlage als Wrack.
roboterbild((ctx, z, s, x, y, gross) => {
  const wrack = s.tot && z.phase === 'verloren', wie = `${SPIELERREIHE[s.platz]}/${wrack ? 'tot' : 'heil'}`, farbe = SPIELERREIHE[s.platz], n = -16;
  maleGross(ctx, gedreht(`fahrwerk/${wie}/0`, 30, { x: 0, y: -1 }, () => fahrwerk(farbe, 0, wrack)), x, y, gross);
  maleGross(ctx, figurAus(`oberkoerper/${wie}/${slotname(s.slots)}/${n}`, () => oberkoerperbild(farbe, wrack, s.slots, n * DREHUNG)), x, y, gross);
});

// Nur Optik, die Explosion verletzt niemanden. Nach einer Niederlage läuft sie mit z.still zu Ende.
export function maleTodesexplosionen(ctx, z, bild) {
  for (const s of z.spieler) {
    if (!s.tot || s.totSeit === null) continue;
    const { x, y } = bild.pos(s);
    maleExplosion(ctx, x, y, 90, z.schritt + z.still - s.totSeit);
  }
}
