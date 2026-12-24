// Nur Deko: schwebende Sporen, Glühwürmchen und die Flammen im Dorf. Klein und blass, damit man sie nicht mit Schüssen verwechselt.
import { SICHT_B, SICHT_H } from '../kern/werte.js';
import { REIHEN, streu } from '../kern/pixel/farben.js';
import { PIXEL, figur, maleFigur, maleSchein } from '../kern/pixel/bilder.js';

const ZELLE = 190;

export function maleLuft(ctx, z, bild) {
  for (let j = Math.floor(bild.oben / ZELLE) - 1; j <= (bild.oben + SICHT_H) / ZELLE; j++) {
    for (let i = Math.floor(bild.links / ZELLE) - 1; i <= (bild.links + SICHT_B) / ZELLE; i++) {
      const art = streu(i, j, 50), t = z.schritt / 60 + streu(i, j, 51) * 50;
      const x = (i + streu(i, j, 52)) * ZELLE + Math.sin(t * 0.5) * 46 + Math.sin(t * 1.3) * 12, y = (j + streu(i, j, 53)) * ZELLE + Math.cos(t * 0.4) * 40 - ((t * 5) % 30);
      const wurm = art < 0.3, hell = wurm ? Math.max(0, Math.sin(t * 1.6)) : 0.6;
      if (hell < 0.05) continue;
      ctx.globalAlpha = hell * (wurm ? 0.75 : 0.35);
      ctx.fillStyle = wurm ? REIHEN.gelb[4] : REIHEN[art < 0.65 ? 'mint' : 'violett'][4];
      ctx.fillRect(Math.round(x / PIXEL) * PIXEL, Math.round(y / PIXEL) * PIXEL, PIXEL, PIXEL);
      ctx.globalAlpha = 1;
      if (wurm) maleSchein(ctx, x, y, 7, 'gelb', hell * 0.3);
    }
  }
}

const flamme = (n) => {
  const s = [-2, 0, 2, 0][n], h = [0, -3, -1, 2][n];
  return [
    { form: 'vieleck', punkte: [[-8, 6], [-8, 0], [-4, -4 + h], [-2, -1], [s, -13 - h], [4, -2], [6, -6 + h], [8, 1], [8, 6]], farbe: 'gruen', ton: 2, flach: true },
    { form: 'vieleck', punkte: [[-5, 6], [-5, 2], [-2, 1], [s * 0.7, -7 - h], [3, 1], [5, 3], [5, 6]], farbe: 'gruen', ton: 4, flach: true },
    { form: 'vieleck', punkte: [[-2.4, 6], [s * 0.3, -1], [2.4, 6]], farbe: 'gruen', ton: 5, flach: true },
  ];
};

// Giftgrünes Feuer im Dorf, dazu pulsierendes Licht an den großen Pilzen
const PULS = { riesenpilz: 'violett', riesenpilzPink: 'pink', riesenpilzBlau: 'mint', huette: 'gruen' };
export function malePuls(ctx, z, bild) {
  for (const d of z.einrichtung) {
    if (d.x < bild.links - 150 || d.x > bild.links + SICHT_B + 150 || d.y < bild.oben - 150 || d.y > bild.oben + SICHT_H + 150) continue;
    if (d.art === 'feuerstelle') {
      const n = Math.floor(z.schritt / 7) % 4;
      maleSchein(ctx, d.x, d.y, 60, 'gruen', 0.32 + 0.08 * Math.sin(z.schritt / 5));
      maleFigur(ctx, figur(`dorffeuer/${n}`, 24, 32, () => flamme(n)), d.x, d.y - 8);
    } else if (PULS[d.art]) maleSchein(ctx, d.x, d.y, 40, PULS[d.art], 0.12 + 0.12 * Math.sin(z.schritt / 40 + d.x));
  }
}
