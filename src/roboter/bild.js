import { PIXEL, gedreht, maleFigur, maleSchein } from '../kern/pixel/bilder.js';
import { SPIELERREIHE } from '../kern/pixel/farben.js';
import { fahrwerk, oberkoerper } from './teile.js';

export function maleRoboter(ctx, z, bild) {
  for (const s of z.spieler) {
    const { x, y } = bild.pos(s), farbe = SPIELERREIHE[s.platz], wie = `${farbe}/${s.tot ? 'tot' : 'heil'}`;
    const weg = Math.floor((x * s.fahrt.x + y * s.fahrt.y) / PIXEL);      // Ketten laufen mit dem Weg mit
    const lauf = s.tot ? 0 : ((-weg % 3) + 3) % 3;
    maleFigur(ctx, gedreht(`fahrwerk/${wie}/${lauf}`, 30, s.fahrt, () => fahrwerk(farbe, lauf, s.tot)), x, y, 3);
    if (!s.tot) maleSchein(ctx, x, y, 22, farbe, 0.16);
    maleFigur(ctx, gedreht(`oberkoerper/${wie}`, 34, s.ziel, () => oberkoerper(farbe, s.tot)), x, y, 1);
  }
}
