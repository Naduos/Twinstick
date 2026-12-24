// Aufzüge hängen direkt an einem Raum: eine Tür, dahinter eine kleine Kabine.
import { waehle } from '../kern/zufall.js';
import { ABSTAND, RAND_RAUM, RAUM, alle, alleSind, fuelle, sperre } from './raster.js';
import { tuerBereich } from './raeume.js';

const KABINE = 5, TUER = 3;

export function setzeAufzug(q, plan, r, zweck) {
  const plaetze = [];
  for (let seite = 0; seite < 4; seite++) {
    const bereich = tuerBereich(r, seite, TUER);
    if (!bereich) continue;
    for (let pos = bereich[0]; pos <= bereich[1]; pos++) {
      const quer = seite % 2, laengs = (quer ? r.x : r.y) + pos;
      const kante = [r.x + r.b, r.y + r.h, r.x, r.y][seite], raus = seite < 2;
      const tuer = quer ? { x: laengs, y: raus ? kante : kante - 1, b: TUER, h: 1 } : { x: raus ? kante : kante - 1, y: laengs, b: 1, h: TUER };
      const weg = raus ? kante + 1 : kante - 1 - KABINE;
      const kabine = quer ? { x: laengs - 1, y: weg, b: KABINE, h: KABINE } : { x: weg, y: laengs - 1, b: KABINE, h: KABINE };
      const eigen = (i, j) => i >= r.x && i < r.x + r.b && j >= r.y && j < r.y + r.h;
      if (!alleSind(plan, tuer.x, tuer.y, tuer.b, tuer.h, RAND_RAUM)) continue;
      const frei = alle(kabine.x - ABSTAND, kabine.y - ABSTAND, KABINE + 2 * ABSTAND, KABINE + 2 * ABSTAND,
        (n, i, j) => eigen(i, j) || (!plan.offen[n] && plan.was[n] !== RAUM));
      if (frei) plaetze.push({ zweck, raum: r.id, seite, pos, tuer, kabine });
    }
  }
  if (!plaetze.length) return null;
  const a = waehle(q, plaetze);
  for (const t of [a.tuer, a.kabine]) { fuelle(plan.offen, t.x, t.y, t.b, t.h, 1); sperre(plan, t.x, t.y, t.b, t.h); }
  r.tueren.push({ seite: a.seite, pos: a.pos, w: TUER, aufzug: zweck });
  plan.aufzuege.push(a);
  return a;
}
