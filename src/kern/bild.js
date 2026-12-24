// Malt den Zustand. Ebenen: 0 Boden, 10 Wände, 20 Gegenstände, 30 Gegner,
// 40 Roboter, 50 Geschosse und Effekte, 100 Anzeige (fest: true = Bildschirm statt Welt).
import { SICHT_B, SICHT_H } from './werte.js';
import { alleSysteme } from './systeme.js';
import { bebenJetzt } from './kamera.js';

const mische = (alt, neu, t) => (alt === undefined ? neu : alt + (neu - alt) * t);

export function passeAn(canvas) {
  const f = Math.min(innerWidth / SICHT_B, innerHeight / SICHT_H);
  const dpr = devicePixelRatio || 1;
  const b = Math.round(SICHT_B * f * dpr), h = Math.round(SICHT_H * f * dpr);
  if (canvas.width !== b || canvas.height !== h) {
    canvas.width = b; canvas.height = h;
    canvas.style.width = `${SICHT_B * f}px`; canvas.style.height = `${SICHT_H * f}px`;
  }
}

// t: wie weit wir zwischen dem letzten und dem nächsten Rechenschritt sind (0 bis 1)
export function male(ctx, z, t) {
  const f = ctx.canvas.width / SICHT_B;
  const pos = (o) => ({ x: mische(o.altX, o.x, t), y: mische(o.altY, o.y, t) });
  if (z.phase === 'start' || z.phase === 'verloren' || z.phase === 'gewonnen' || z.pause) t = 0;       // alles steht still
  const k = pos(z.kamera), stark = bebenJetzt(z, z.schritt + t);
  k.x += Math.sin((z.schritt + t) * 1.9) * stark * 0.6;
  k.y += Math.cos((z.schritt + t) * 2.3) * stark;
  const bild = { pos, links: k.x - SICHT_B / 2, oben: k.y - SICHT_H / 2, zeit: (z.schritt + t) / 60 };
  const ebenen = alleSysteme().flatMap((s) => s.zeichnen ?? []).sort((a, b) => a.ebene - b.ebene);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#05070b';
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  for (const e of ebenen) {
    ctx.save();
    if (e.fest) ctx.setTransform(f, 0, 0, f, 0, 0);
    else ctx.setTransform(f, 0, 0, f, -bild.links * f, -bild.oben * f);
    e.male(ctx, z, bild);
    ctx.restore();
  }
}
