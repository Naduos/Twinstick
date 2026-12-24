import { PIXEL, gedreht, maleFigur, maleSchein } from '../kern/pixel/bilder.js';
import { SPIELERREIHE } from '../kern/pixel/farben.js';
import { maleExplosion } from '../kern/pixel/explosion.js';
import { geschuetzt } from './leben.js';
import { slotname } from './slotteile.js';
import { fahrwerk, oberkoerper } from './teile.js';

const BLINKEN = 5;                    // Schritte zwischen hell und blass

function maleEinen(ctx, z, s, bild) {
  const { x, y } = bild.pos(s), farbe = SPIELERREIHE[s.platz], wie = `${farbe}/${s.tot ? 'tot' : 'heil'}`;
  const weg = Math.floor((x * s.fahrt.x + y * s.fahrt.y) / PIXEL);      // Ketten laufen mit dem Weg mit
  const lauf = s.tot ? 0 : ((-weg % 3) + 3) % 3;
  const blass = z.phase !== 'start' && geschuetzt(z, s) && Math.floor(z.schritt / BLINKEN) % 2 === 1;
  if (blass) ctx.globalAlpha = 0.3;
  maleFigur(ctx, gedreht(`fahrwerk/${wie}/${lauf}`, 30, s.fahrt, () => fahrwerk(farbe, lauf, s.tot)), x, y, 3);
  if (!s.tot && !blass) maleSchein(ctx, x, y, 22, farbe, 0.16);
  maleFigur(ctx, gedreht(`oberkoerper/${wie}/${slotname(s.slots)}`, 34, s.ziel, () => oberkoerper(farbe, s.tot, s.slots)), x, y, 1);
  ctx.globalAlpha = 1;
}

export const maleRoboter = (ctx, z, bild) => z.spieler.forEach((s) => { if (!s.tot) maleEinen(ctx, z, s, bild); });
export const maleWracks = (ctx, z, bild) => z.spieler.forEach((s) => { if (s.tot) maleEinen(ctx, z, s, bild); });

// Nur Optik, die Explosion verletzt niemanden. Nach einer Niederlage läuft sie mit z.still zu Ende.
export function maleTodesexplosionen(ctx, z, bild) {
  for (const s of z.spieler) {
    if (!s.tot || s.totSeit === null) continue;
    const { x, y } = bild.pos(s);
    maleExplosion(ctx, x, y, 90, z.schritt + z.still - s.totSeit);
  }
}
