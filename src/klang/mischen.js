// Entscheidet, was von allem Gemeldeten wirklich zu hören ist, wie laut und von welcher Seite.
import { SICHT_B, SICHT_H } from '../kern/werte.js';

const AUSSERHALB = 400;               // so viele Pixel neben dem Bildschirm ist es ganz still
const SEITE = 0.7;                    // am Bildschirmrand kommt es zu 70 % von dieser Seite
const HOECHSTENS = 12;                // so viele Geräusche beginnen höchstens gleichzeitig

// Lautstärke (0 bis 1) und Seite (-1 links, 1 rechts) für einen Ort in der Welt
export function ortung(kamera, x, y) {
  if (x === undefined) return { laut: 1, seite: 0 };
  const dx = x - kamera.x, dy = y - kamera.y;
  const draussen = Math.max(0, Math.abs(dx) - SICHT_B / 2, Math.abs(dy) - SICHT_H / 2);
  return { laut: Math.max(0, 1 - draussen / AUSSERHALB), seite: Math.max(-1, Math.min(1, dx / (SICHT_B / 2))) * SEITE };
}

// gemeldet: [{ name, x, y, hoehe, wer }]. Dasselbe Geräusch zählt nur einmal, und zwar das lauteste.
export function mische(kamera, gemeldet) {
  const beste = new Map();
  for (const { name, x, y, hoehe = 1, wer = '' } of gemeldet) {
    const o = ortung(kamera, x, y), k = `${name}/${wer}`;
    if (o.laut > 0 && o.laut > (beste.get(k)?.laut ?? 0)) beste.set(k, { name, hoehe, ...o });
  }
  return [...beste.values()].sort((a, b) => b.laut - a.laut).slice(0, HOECHSTENS);
}
