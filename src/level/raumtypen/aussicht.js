// Aussichtsplattform, locker: Fenster in einer Wand, davor Fernrohre und Sessel.
import { zufall } from '../../kern/zufall.js';
import { inWand } from '../../kern/kollision.js';
import { masse } from '../dinge.js';
import { gruppe, reihe } from '../gruppen.js';
import { HINTEN, kasten, ohneWand } from '../einrichter.js';

const { b: LANG, h: TIEF } = masse('fenster');
const ABSTAND = 280;

// Alle Plätze für Fenster in der Wand bei viertel. Dahinter ist Wand, davor ist frei.
function fensterplaetze(e, viertel) {
  const { raum: r, welt, sperren } = e, { x: dx, y: dy } = HINTEN[viertel];
  const quer = viertel % 2, plaetze = [], lang = quer ? r.h : r.b;
  for (let s = LANG / 2 + 20; s <= lang - LANG / 2 - 20;) {
    const kx = quer ? r.x + (dx > 0 ? r.b : 0) : r.x + s, ky = quer ? r.y + s : r.y + (dy > 0 ? r.h : 0);
    const x = kx + (dx * TIEF) / 2, y = ky + (dy * TIEF) / 2;
    const vorne = kasten(kx - dx * 60, ky - dy * 60, quer ? 110 : LANG, quer ? LANG : 110);
    let wand = true;
    for (let l = -LANG / 2; l <= LANG / 2 && wand; l += 16) wand = inWand({ welt }, x + (quer ? 0 : l), y + (quer ? l : 0), 1);
    const tuer = sperren.some((t) => vorne.x < t.x + t.b && t.x < vorne.x + vorne.b && vorne.y < t.y + t.h && t.y < vorne.y + vorne.h);
    if (wand && !tuer && ohneWand(welt, vorne)) { plaetze.push({ x, y, viertel }); s += ABSTAND; } else s += 20;
  }
  return plaetze;
}
const besteWand = (e) => [0, 1, 2, 3].map((v) => fensterplaetze(e, v)).sort((a, b) => b.length - a.length)[0];

export const passtAussicht = (e) => besteWand(e).length >= 2;

export function aussicht(e) {
  const { q, groesse } = e, plaetze = besteWand(e);
  for (const { x, y, viertel } of plaetze) {
    const { x: dx, y: dy } = HINTEN[viertel], hin = (d) => [x - dx * d, y - dy * d, viertel];
    if (zufall(q) < 0.6) e.genau(gruppe([['fernrohr', 0, 0]]), ...hin(75));
    else e.genau(gruppe([['sessel', 0, 0], ['sessel', 56, 0]]), ...hin(95));
  }
  // Fenster stecken in der Wand und kommen deshalb zuletzt, damit sie nichts verdrängen.
  for (const { x, y, viertel } of plaetze) e.fest(gruppe([['fenster', 0, 0]]), x, y, viertel);
  e.mehrmals(1 + 0.5 * groesse, 'frei', () => gruppe([['sessel', 0, 0], ['sessel', 56, 0], ['sessel', 112, 0]]));
  e.mehrmals(1, 'anWand', () => reihe(['konsole']));
}
