// So tauchen Gegner auf, wenn Ranken eine Lichtung verschließen, siehe "Wellen" in level/LIESMICH.md.
//   erde      Pilze und Pflanzen: Der Boden bricht auf, sie wachsen heraus
//   dickicht  Tiere: Es raschelt am Rand, dann springen sie auf die Lichtung. (vonX, vonY) legt verteilen.js fest
import { artVon } from '../../kern/gegner/arten.js';
import { PIXEL, figur, maleFigur, maleSchein } from '../../kern/pixel/bilder.js';
import { maleWarnkreis } from '../../kern/pixel/explosion.js';
import { FLACH, RUND, imKreis, kreis, linie } from '../formteile.js';

const SPRINGT_AB = 0.62;                             // vorher raschelt es nur

const erde = (r, n) => () => [
  ...imKreis(12, (c, s, i) => kreis(c * r * (0.5 + n * 0.12), s * r * (0.5 + n * 0.12), r * (0.12 + n * 0.035) * (i % 3 ? 1 : 1.35), 'kiste', i % 2 ? 1 : 2)),
  kreis(0, 0, r * (0.25 + n * 0.12), 'kiste', 0, FLACH), kreis(0, 0, r * (0.12 + n * 0.11), 'rauch', 0, FLACH),
  ...imKreis(5, (c, s, i) => linie(0, 0, c * r * (0.4 + n * 0.2), s * r * (0.4 + n * 0.2), 1.2, 'rauch', 0, FLACH), 0.3),
  ...(n > 2 ? [kreis(0, 0, r * (n - 2) * 0.2, 'pink', 2, RUND)] : []),
];

function maleBlaetter(ctx, x, y, t, menge) {
  for (let i = 0; i < menge; i++) {
    const w = i * 2.4 + t * 9, d = 10 + ((i * 37) % 26) * (0.5 + t);
    maleFigur(ctx, figur(`flugblatt/${i % 4}`, 10, 10, () => [linie(-2.5, 0, 2.5, 0, 2.6, 'gruen', 2 + (i % 2))], i % 4), x + Math.cos(w) * d, y + Math.sin(w) * d);
  }
}

export const auftritte = {
  erde: {
    unten(ctx, a, t) {
      const r = Math.round(a.radius / PIXEL) + 3, n = Math.min(5, Math.floor(Math.min(t, 1) * 6)), bebt = t > 0.5 && t < 1 ? (Math.floor(t * 30) % 2) * PIXEL : 0;
      if (t > 1) ctx.globalAlpha = Math.max(0, 1 - (t - 1) / 0.4);
      maleFigur(ctx, figur(`erde/${r}/${n}`, 3 * r, 3 * r, erde(r, n)), a.x + bebt, a.y);
      ctx.globalAlpha = 1;
      if (t < 1) maleSchein(ctx, a.x, a.y, r * 2, 'rot', 0.15 + 0.35 * t);
    },
    oben(ctx, a, t) {
      if (t < 1) return;
      const s = (t - 1) / 0.4;
      ctx.globalAlpha = Math.max(0, 1 - s);
      for (let i = 0; i < 9; i++) { const w = i * 0.7, d = a.radius + 50 * s; maleFigur(ctx, figur(`brocken/${i % 3}`, 10, 10, () => [kreis(0, 0, 2 + (i % 3), 'kiste', 1 + (i % 2))]), a.x + Math.cos(w) * d, a.y + Math.sin(w) * d - 60 * s * (1 - s)); }
    },
  },
  dickicht: {
    unten(ctx, a, t) {
      if (t < 1) { maleWarnkreis(ctx, a.x, a.y, a.radius + 10); maleSchein(ctx, a.x, a.y, 20, 'rot', 0.2 + 0.3 * t); }
      if (t < SPRINGT_AB + 0.1) maleBlaetter(ctx, a.vonX ?? a.x, a.vonY ?? a.y, t, 9);
    },
    oben(ctx, a, t) {
      if (t < SPRINGT_AB || t >= 1) return;
      const u = (t - SPRINGT_AB) / (1 - SPRINGT_AB), vx = a.vonX ?? a.x, vy = a.vonY ?? a.y, dx = a.x - vx, dy = a.y - vy, l = Math.hypot(dx, dy) || 1, blick = { x: dx / l, y: dy / l };
      const x = vx + dx * u, y = vy + dy * u, hoch = 4 * u * (1 - u) * 70, spur = Array.from({ length: 8 }, (_, i) => ({ x: x - blick.x * i * 9, y: y - blick.y * i * 9 - hoch }));
      ctx.globalAlpha = 0.4; ctx.fillStyle = '#000'; ctx.fillRect(x - a.radius * 0.7, y - 5, a.radius * 1.4, 10); ctx.globalAlpha = 1;
      artVon(a)?.malePixel(ctx, { schritt: Math.floor(t * 60) }, { ...a, id: 1, altX: x, altY: y, x, y, blick, wach: true, zustand: 'springen', bis: 0, spur }, x, y - hoch);
    },
  },
};
