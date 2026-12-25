import { artVon } from '../kern/gegner/arten.js';
import { PIXEL } from '../kern/pixel/bilder.js';
import { REIHEN, UMRISS } from '../kern/pixel/farben.js';
import { SICHT_B, SICHT_H } from '../kern/werte.js';

function maleBalken(ctx, g, x, y) {
  const b = Math.round((g.radius * 2) / PIXEL) * PIXEL, h = 2 * PIXEL, oben = y - g.radius - 20;
  ctx.fillStyle = UMRISS; ctx.fillRect(x - b / 2 - PIXEL, oben - PIXEL, b + 2 * PIXEL, h + 2 * PIXEL);
  ctx.fillStyle = REIHEN.rot[1]; ctx.fillRect(x - b / 2, oben, b, h);
  const voll = Math.ceil((b * g.leben) / g.maxLeben / PIXEL) * PIXEL;
  ctx.fillStyle = REIHEN.rot[3]; ctx.fillRect(x - b / 2, oben, voll, h);
  ctx.fillStyle = REIHEN.rot[4]; ctx.fillRect(x - b / 2, oben, voll, PIXEL);
}

// Auf einer Map stehen über hundert Gegner, die meisten schlafen weit weg. Wer wach ist, kann von draußen ins Bild wirken.
const UM = 400;
const zuSehen = (g, { links, oben }) => g.wach || (g.x > links - UM && g.x < links + SICHT_B + UM && g.y > oben - UM && g.y < oben + SICHT_H + UM);

export function maleGegner(ctx, z, bild) {
  const da = z.gegner.filter((g) => artVon(g) && zuSehen(g, bild)).map((g) => ({ g, ...bild.pos(g) }));
  for (const { g, x, y } of da) artVon(g).warne?.(ctx, z, g, x, y);             // Warnungen liegen unter allen Gegnern
  for (const { g, x, y } of da) artVon(g).malePixel(ctx, z, g, x, y);
  for (const { g, x, y } of da) if (g.leben < g.maxLeben) maleBalken(ctx, g, x, y);   // erst nach dem ersten Treffer
}
