// Kurze Schreibweise für die Teile aus kern/pixel/figur.js und alles, was hier überwuchert ist.
export const FLACH = { flach: true };
export const kasten = (x, y, b, h, farbe, ton, mehr) => ({ form: 'kasten', x, y, b, h, farbe, ton, ...mehr });
export const kreis = (x, y, r, farbe, ton, mehr) => ({ form: 'kreis', x, y, r, farbe, ton, ...mehr });
export const linie = (x, y, x2, y2, dick, farbe, ton, mehr) => ({ form: 'linie', x, y, x2, y2, dick, farbe, ton, ...mehr });
export const imKreis = (n, f, dreh = 0) => Array.from({ length: n }, (_, i) => { const w = (i / n) * 2 * Math.PI + dreh; return f(Math.cos(w), Math.sin(w), i, w); }).flat();

// Pilzhut von oben mit hellen Tupfen. Gelb gibt es nicht, gelb sind nur die Sporenpilze.
export const hut = (x, y, r, farbe) => [
  kreis(x, y, r, farbe, 1), kreis(x, y - r * 0.08, r * 0.86, farbe, 3, { rund: true }),
  ...(r > 3 ? imKreis(r > 7 ? 5 : 3, (c, s) => kreis(x + c * r * 0.5, y + s * r * 0.5, Math.max(0.7, r * 0.14), farbe, 5, FLACH), x) : [kreis(x - 0.4, y - 0.6, 0.7, farbe, 5, FLACH)]),
];
export const moos = (x, y, r) => [kreis(x, y, r, 'gruen', 1), kreis(x - r * 0.3, y - r * 0.3, r * 0.6, 'gruen', 2)];
