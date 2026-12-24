// Einfacher Boden und Wände, bis der Bereich "level" eigene Biome malt.
import { system } from './systeme.js';
import { SICHT_B, SICHT_H } from './werte.js';

const PLATTE = 160;

function boden(ctx, z, bild) {
  const { links, oben } = bild;
  ctx.fillStyle = '#0c1119';
  ctx.fillRect(links, oben, SICHT_B, SICHT_H);
  for (let i = Math.floor(links / PLATTE); i * PLATTE < links + SICHT_B; i++) {
    for (let j = Math.floor(oben / PLATTE); j * PLATTE < oben + SICHT_H; j++) {
      const x = i * PLATTE, y = j * PLATTE;
      ctx.fillStyle = (i + j) % 2 ? '#121924' : '#101620';
      ctx.fillRect(x + 2, y + 2, PLATTE - 4, PLATTE - 4);
      ctx.fillStyle = '#1d2736';
      for (const [a, b] of [[12, 12], [PLATTE - 16, 12], [12, PLATTE - 16], [PLATTE - 16, PLATTE - 16]]) {
        ctx.fillRect(x + a, y + b, 4, 4);
      }
    }
  }
}

function waende(ctx, z, bild) {
  for (const w of z.welt.waende) {
    if (w.x > bild.links + SICHT_B || w.x + w.b < bild.links || w.y > bild.oben + SICHT_H || w.y + w.h < bild.oben) continue;
    if (w.ecken) {
      ctx.beginPath();
      for (const p of w.ecken) ctx.lineTo(p.x, p.y);
      ctx.closePath();
      ctx.fillStyle = '#263244'; ctx.fill();
      ctx.strokeStyle = '#41566f'; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke();
      continue;
    }
    ctx.fillStyle = '#263244';
    ctx.fillRect(w.x, w.y, w.b, w.h);
    ctx.strokeStyle = '#41566f';
    ctx.lineWidth = 2;
    ctx.strokeRect(w.x + 1, w.y + 1, w.b - 2, w.h - 2);
  }
}

system({ name: 'raumbild', zeichnen: [{ ebene: 0, male: boden }, { ebene: 10, male: waende }] });
