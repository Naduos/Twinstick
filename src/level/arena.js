// Hängt an die feste Arena eines Bosses zwei Aufzüge: unten in der Mitte kommt man an, rechts in der Mitte geht es
// weiter. Der rechte bleibt zu, bis der Boss besiegt ist. Die Arena selbst verschiebt sich dabei nicht.
// Mit arena.loch = { x, y, b, h, seite, tuer } ist statt des rechten Aufzugs ein Loch in der Wand der Ausgang. Es liegt schon in
// der Arena, ist auch zu, bis der Boss besiegt ist, und sein Bild malt der Bereich des Bosses.
// Bringt eine Arena eigene welt.aufzuege mit (gleiches Format, ohne raum), bleibt sie, wie sie ist.
import { FELD } from './raster.js';
import { tuerwaende } from './tueren.js';

const KABINE = 5 * FELD, TUER = 3 * FELD;
const NAME = 'aufzug';                 // so heißen die Wände der geschlossenen Tür

// Aufzüge und andere Übergänge in normalen Leveln hängen an einem Raum, in der Arena nicht.
export const inArena = (a) => a.raum === undefined;

// Schneidet ein Rechteck aus einer geraden Wand heraus. Schräge Wände bleiben ganz.
function ohne(w, r) {
  const x0 = Math.max(w.x, r.x), y0 = Math.max(w.y, r.y), x1 = Math.min(w.x + w.b, r.x + r.b), y1 = Math.min(w.y + w.h, r.y + r.h);
  if (w.ecken || x0 >= x1 || y0 >= y1) return [w];
  return [
    { x: w.x, y: w.y, b: w.b, h: y0 - w.y }, { x: w.x, y: y1, b: w.b, h: w.y + w.h - y1 },
    { x: w.x, y: y0, b: x0 - w.x, h: y1 - y0 }, { x: x1, y: y0, b: w.x + w.b - x1, h: y1 - y0 },
  ].filter((t) => t.b > 0 && t.h > 0);
}

export function mitAufzuegen(arena, weiter) {
  if (arena.aufzuege) return arena;
  const { breite, hoehe } = arena, auf = (lang) => Math.floor((lang - TUER) / 2 / FELD) * FELD;
  const x = auf(breite), y = auf(hoehe);
  const start = {
    zweck: 'start', seite: 1, x: x - FELD, y: hoehe, b: KABINE, h: KABINE, tuer: { x, y: hoehe - FELD, b: TUER, h: FELD },
  };
  const ausgang = arena.loch ? { zweck: 'ausgang', loch: true, ...arena.loch } : {
    zweck: 'ausgang', seite: 0, x: breite, y: y - FELD, b: KABINE, h: KABINE, tuer: { x: breite - FELD, y, b: FELD, h: TUER },
  };
  const aufzuege = weiter ? [start, ausgang] : [start];
  const b = breite + (weiter && !arena.loch ? KABINE + FELD : 0), h = hoehe + KABINE + FELD;
  // Rund um die Arena alles zumauern, dann Kabinen und Türen herausschneiden
  let waende = [...arena.waende, { x: 0, y: hoehe, b, h: h - hoehe }, { x: breite, y: 0, b: b - breite, h: hoehe }].filter((w) => w.b > 0);
  for (const a of aufzuege) for (const loch of [a, a.tuer]) waende = waende.flatMap((w) => ohne(w, loch));
  const mitte = (a) => ({ x: a.x + a.b / 2, y: a.y + a.h / 2 });
  return {
    ...arena, breite: b, hoehe: h, waende, aufzuege, startplaetze: null, start: mitte(start),
    ausgang: weiter ? { ...mitte(ausgang), radius: 90 } : null,
  };
}

// z.level.aufzugAuf: Schritt, in dem die Tür zum Ausgang in der Arena aufging, vorher null
export function schliesseAufzug(z, a) {
  z.level.aufzugAuf = null;
  if (a && inArena(a)) z.welt.waende = [...z.welt.waende, ...tuerwaende({ ...a.tuer, seite: a.seite }, NAME)];
}

export function oeffneAufzug(z, a) {
  if (!inArena(a) || z.level.aufzugAuf !== null || !z.boss || z.boss.ids.length) return;
  z.level.aufzugAuf = z.schritt;
  z.welt.waende = z.welt.waende.filter((w) => w.tuer !== NAME);
}
