// Eine Gruppe sind Dinge, die zusammen aufgestellt werden, zum Beispiel ein Regal neben dem anderen.
// Geplant wird sie so, als wäre die Wand oben. Beim Aufstellen dreht sie sich mit.
import { masse } from './dinge.js';

// Dreht einen Punkt um viertel mal 90 Grad im Uhrzeigersinn.
export function dreh(x, y, viertel) {
  return [{ x, y }, { x: -y, y: x }, { x: -x, y: -y }, { x: y, y: -x }][viertel % 4];
}

// teile: [art, x, y, viertel = 0]. Die Mitte der fertigen Gruppe liegt bei (0, 0).
export function gruppe(teile) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [art, x, y, viertel = 0] of teile) {
    const { b, h } = masse(art, viertel);
    x0 = Math.min(x0, x - b / 2); x1 = Math.max(x1, x + b / 2);
    y0 = Math.min(y0, y - h / 2); y1 = Math.max(y1, y + h / 2);
  }
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  return { b: x1 - x0, h: y1 - y0, teile: teile.map(([art, x, y, viertel = 0]) => ({ art, x: x - mx, y: y - my, viertel })) };
}

// Dinge nebeneinander, Rücken zur Wand
export function reihe(arten, luft = 4) {
  let x = 0;
  return gruppe(arten.map((art) => {
    const { b, h } = masse(art), mitte = x + b / 2;
    x += b + luft;
    return [art, mitte, h / 2];
  }));
}

// Dasselbe Ding mehrfach nebeneinander, dahinter Rücken an Rücken noch einmal
export function doppelreihe(art, anzahl, luft = 4) {
  const { b, h } = masse(art);
  return gruppe(Array.from({ length: anzahl }, (_, i) => [[art, i * (b + luft), -h / 2 - 1, 2], [art, i * (b + luft), h / 2 + 1]]).flat());
}
