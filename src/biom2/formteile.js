// Kleine Helfer, um Bilder aus Teilen zu bauen. Die Felder der Teile stehen in kern/pixel/figur.js.
export const kreis = (x, y, r, farbe, ton, mehr) => ({ form: 'kreis', x, y, r, farbe, ton, ...mehr });
export const kasten = (x, y, b, h, farbe, ton, mehr) => ({ form: 'kasten', x, y, b, h, farbe, ton, ...mehr });
export const linie = (x, y, x2, y2, dick, farbe, ton, mehr) => ({ form: 'linie', x, y, x2, y2, dick, farbe, ton, ...mehr });
export const ring = (x, y, r, dick, farbe, ton, mehr) => ({ form: 'ring', x, y, r, dick, farbe, ton, ...mehr });
export const vieleck = (punkte, farbe, ton, mehr) => ({ form: 'vieleck', punkte, farbe, ton, ...mehr });
export const FLACH = { flach: true }, RUND = { rund: true };

export const imKreis = (n, tu, ab = 0) => Array.from({ length: n }, (_, i) => { const w = ab + (i / n) * 2 * Math.PI; return tu(Math.cos(w), Math.sin(w), i, w); }).flat();

// Gebogenes, spitz zulaufendes Horn aus Kreisen: von Winkel w und Abstand r1 bis r2, es dreht sich dabei um biegung
export function horn(w, r1, r2, dick, biegung, farbe, ton, stuecke = 9) {
  return Array.from({ length: stuecke }, (_, i) => {
    const t = i / (stuecke - 1), a = w + biegung * t, r = r1 + (r2 - r1) * t;
    return kreis(Math.cos(a) * r, Math.sin(a) * r, Math.max(0.8, dick * (1 - t * 0.8)), farbe, ton + (t > 0.7 ? 1 : 0));
  });
}
