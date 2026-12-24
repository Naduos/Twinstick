// Nur Deko: schwebende Sporen, Glühwürmchen und Lichter. Klein und blass, damit man sie nicht mit Schüssen verwechselt.
import { SICHT_B, SICHT_H } from '../kern/werte.js';
import { REIHEN, streu } from '../kern/pixel/farben.js';
import { PIXEL, maleSchein } from '../kern/pixel/bilder.js';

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

// Pulsierendes Licht an den großen Pilzen und im Dorf: [Farbe, Radius]
const PULS = { 
  riesenpilz: ['violett', 40], riesenpilzPink: ['pink', 40], riesenpilzBlau: ['mint', 40], schirmpilz: ['blau', 40], kristall: ['blau', 26], kapsel: ['mint', 26],
  schrein: ['gruen', 70], pilzhaus: ['mint', 48], wabenhaus: ['mint', 48], spiralhaus: ['mint', 48], brutbeet: ['gruen', 26], kessel: ['gruen', 26],
};
export function malePuls(ctx, z, bild) {
  for (const d of z.einrichtung) {
    if (d.x < bild.links - 150 || d.x > bild.links + SICHT_B + 150 || d.y < bild.oben - 150 || d.y > bild.oben + SICHT_H + 150) continue;
    const [farbe, radius] = PULS[d.art] ?? [];
    if (farbe) maleSchein(ctx, d.x, d.y, radius, farbe, 0.12 + 0.12 * Math.sin(z.schritt / 40 + d.x));
  }
}
