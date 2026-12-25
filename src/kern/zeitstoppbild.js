// Der Zeitstopp im Bild: Ein Ring läuft vom Roboter nach außen, dahinter wird die Welt türkis und dunkel.
// Roboter, ihre Schüsse und die Anzeige bleiben bunt. Punkte um den Roboter zeigen, wie lange er noch dauert.
import { system } from './systeme.js';
import { SICHT_B, SICHT_H } from './werte.js';
import { PIXEL } from './pixel/bilder.js';
import { REIHEN, raster } from './pixel/farben.js';

const AUSBREITEN = 18, ENDE = 10;      // Schritte, bis alles türkis ist und bis es am Ende wieder verschwindet
const WEIT = Math.hypot(SICHT_B, SICHT_H), BLOCK = 3 * PIXEL;
const SAUM = 10;                       // Breite des hellen Rings in Bildpunkten
const PUNKTE = 48, ABSTAND = 52;

const inWelt = (bild, x, y) => ({ x: x - bild.links, y: y - bild.oben });

function kreis(ctx, mx, my, r) {       // aus ganzen Blöcken
  ctx.beginPath();
  for (let y = 0; y < SICHT_H; y += BLOCK) {
    const dy = y + BLOCK / 2 - my, halb = Math.sqrt(Math.max(0, r * r - dy * dy));
    if (!halb) continue;
    const ab = Math.round((mx - halb) / BLOCK) * BLOCK, bis = Math.round((mx + halb) / BLOCK) * BLOCK;
    ctx.rect(ab, y, bis - ab, BLOCK);
  }
}

function maleSaum(ctx, mx, my, r) {
  ctx.fillStyle = REIHEN.tuerkis[5];
  const innen = Math.max(0, r - SAUM * PIXEL);
  for (let y = 0; y < SICHT_H; y += PIXEL) {
    const dy = y - my, weit = Math.sqrt(Math.max(0, r * r - dy * dy));
    if (!weit) continue;
    const nah = Math.sqrt(Math.max(0, innen * innen - dy * dy));
    for (const seite of [-1, 1]) {
      for (let d = nah; d < weit; d += PIXEL) {
        const x = Math.floor((mx + seite * d) / PIXEL), j = Math.round(y / PIXEL);
        if (raster(x, j) < 1 - (r - Math.sqrt(d * d + dy * dy)) / (SAUM * PIXEL)) ctx.fillRect(x * PIXEL, j * PIXEL, PIXEL, PIXEL);
      }
    }
  }
}

function maleStille(ctx, z, bild) {
  const p = z.zeitstopp;
  if (!p) return;
  const { x, y } = inWelt(bild, p.x, p.y), r = (WEIT * (p.seit + 1)) / AUSBREITEN, staerke = Math.min(1, (p.dauer - p.seit) / ENDE);
  ctx.save();
  if (r < WEIT) { kreis(ctx, x, y, r); ctx.clip(); }
  ctx.globalAlpha = staerke;
  ctx.globalCompositeOperation = 'color';
  ctx.fillStyle = REIHEN.tuerkis[2];
  ctx.fillRect(0, 0, SICHT_B, SICHT_H);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 0.28 * staerke;
  ctx.fillStyle = REIHEN.tuerkis[1];
  ctx.fillRect(0, 0, SICHT_B, SICHT_H);
  ctx.restore();
  if (r < WEIT) maleSaum(ctx, x, y, r);
}

function maleRestzeit(ctx, z, bild) {
  const p = z.zeitstopp, s = p && z.spieler.find((o) => o.id === p.von);
  if (!s || s.tot) return;
  const { x, y } = bild.pos(s), noch = Math.ceil((1 - p.seit / p.dauer) * PUNKTE);
  for (let i = 0; i < noch; i++) {
    const w = (i / PUNKTE) * 2 * Math.PI - Math.PI / 2;
    ctx.fillStyle = REIHEN.tuerkis[i % 2 ? 4 : 5];
    ctx.fillRect((Math.round((x + Math.cos(w) * ABSTAND) / PIXEL) - 1) * PIXEL, (Math.round((y + Math.sin(w) * ABSTAND) / PIXEL) - 1) * PIXEL, 2 * PIXEL, 2 * PIXEL);
  }
}

system({
  name: 'zeitstoppbild',
  zeichnen: [
    { ebene: 37.5, fest: true, imZeitstopp: true, male: maleStille },
    { ebene: 53, imZeitstopp: true, male: maleRestzeit },
  ],
});
