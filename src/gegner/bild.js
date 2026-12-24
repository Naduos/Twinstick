import { artVon } from './arten.js';

// Achteckiges Gehäuse mit rotem Auge. Es zeigt nach rechts, gedreht wird vorher.
export function maleGehaeuse(ctx, g, groesse = 1) {
  const r = g.radius * groesse;
  ctx.fillStyle = g.staerke === 'zaeh' ? '#5a2f35' : g.staerke === 'schwach' ? '#7d5a4d' : '#6e3d42';
  ctx.strokeStyle = '#2a1419'; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const w = (i + 0.5) * (Math.PI / 4);
    ctx.lineTo(Math.cos(w) * r, Math.sin(w) * r);
  }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  if (g.staerke === 'zaeh') {                                     // zusätzliche Panzerplatte
    ctx.strokeStyle = '#a0666a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.72, -1.2, 1.2); ctx.stroke();
  }
  ctx.fillStyle = g.wach ? '#ff3b4a' : '#5c1f26';
  ctx.beginPath(); ctx.arc(r * 0.35, 0, r * 0.24, 0, Math.PI * 2); ctx.fill();
}

export function maleGegner(ctx, z, bild) {
  for (const g of z.gegner) {
    const art = artVon(g);
    if (!art) continue;
    const { x, y } = bild.pos(g);
    if (art.malePixel) art.malePixel(ctx, z, g, x, y);
    else {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.atan2(g.blick.y, g.blick.x));
      art.male(ctx, z, g);
      ctx.restore();
    }
    if (g.leben < g.maxLeben) {                                   // Lebensbalken erst nach dem ersten Treffer
      const b = g.radius * 2;
      ctx.fillStyle = '#05070b'; ctx.fillRect(x - g.radius, y - g.radius - 16, b, 5);
      ctx.fillStyle = '#ff5964'; ctx.fillRect(x - g.radius, y - g.radius - 16, (b * g.leben) / g.maxLeben, 5);
    }
  }
}
