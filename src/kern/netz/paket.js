// Macht aus einer Eingabe eine kurze Liste zum Verschicken und wieder zurück.
//   [bewegen x, bewegen y, zielen x, zielen y, Tasten als Zahl, Zeiger x, Zeiger y], ohne Maus fehlen die letzten zwei
import { LEER } from '../eingabe/format.js';

const TASTEN = Object.keys(LEER).filter((t) => typeof LEER[t] === 'boolean');

export function packe(e) {
  const tasten = TASTEN.reduce((summe, t, i) => summe + (e[t] ? 2 ** i : 0), 0);
  const liste = [e.bewegen.x, e.bewegen.y, e.zielen.x, e.zielen.y, tasten];
  return e.zeiger ? [...liste, e.zeiger.x, e.zeiger.y] : liste;
}

export function entpacke([bx, by, zx, zy, tasten, x, y]) {
  const e = { ...LEER, bewegen: { x: bx, y: by }, zielen: { x: zx, y: zy }, zeiger: x === undefined ? null : { x, y } };
  TASTEN.forEach((t, i) => { e[t] = Math.floor(tasten / 2 ** i) % 2 === 1; });
  return e;
}
