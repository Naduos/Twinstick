// Die großen Namen unten im Bild. "Insektenmutter" zersplittert in ganze Bildpunkte, an derselben Stelle steht "Sandwurm".
import { streu } from '../../kern/pixel/farben.js';
import { PIXEL, leinwand } from '../../kern/pixel/bilder.js';
import { maleText } from '../../kern/pixel/schrift.js';
import { SICHT_B } from '../../kern/werte.js';
import { AUFTRITT } from '../zahlen.js';
import { kampf } from '../zustand.js';
import { R } from './grundlage.js';

// LEVELNAME: So lange steht der Name schon oben groß im Bild wie bei jedem Level, erst danach kommt er hier.
const MUTTER = 'Insektenmutter', WURM = 'Sandwurm', Y = 200, GROSS = 4, HOCH = 40, ANFANG = 130, LEVELNAME = 120, SPLITTER = 60, WEG = 20;

// Jeder Bildpunkt des Schriftzugs mit dem Brocken, zu dem er gehört. Krümel fliegen einzeln.
let punkte = null;
function zerlege() {
  const b = SICHT_B / PIXEL, c = leinwand(b, HOCH), ctx = c.getContext('2d');
  ctx.scale(1 / PIXEL, 1 / PIXEL);
  maleText(ctx, MUTTER, SICHT_B / 2, (HOCH / 2) * PIXEL, 'violett', GROSS);
  const d = ctx.getImageData(0, 0, b, HOCH).data, aus = [];
  for (let y = 0; y < HOCH; y += 2) {
    for (let x = 0; x < b; x += 2) {
      const i = (y * b + x) * 4;
      if (d[i + 3] < 128 || d[i] + d[i + 1] + d[i + 2] < 60) continue;
      const X = x >> 1, Y0 = y >> 1, zack = Math.floor(streu(X >> 1, Y0 >> 1, 21) * 3) - 1, bx = Math.floor((X + zack) / 6), by = Math.floor((Y0 + zack) / 5), einzeln = streu(X, Y0, 22) < 0.2;
      const q = einzeln ? [X + 900, Y0] : [bx, by];
      aus.push({ x, y, farbe: einzeln && streu(X, Y0, 27) < 0.4 ? R.violett[2] : `rgb(${d[i]},${d[i + 1]},${d[i + 2]})`, vx: (x - b / 2) / 260 + (streu(...q, 23) - 0.5) * (einzeln ? 1.9 : 1), vy: -0.5 - streu(...q, 24) * (einzeln ? 1.5 : 0.9), ab: streu(...q, 25) * 8 });
    }
  }
  return aus;
}
function maleSplitter(ctx, seit) {
  punkte ??= zerlege();
  for (const p of punkte) {
    const t = Math.max(0, seit - p.ab);
    if (seit > SPLITTER * (0.55 + 0.45 * streu(p.x, p.y, 28))) continue;
    ctx.fillStyle = p.farbe;
    ctx.fillRect((p.x + Math.round(p.vx * t)) * PIXEL, (Y - HOCH / 2 + p.y + Math.round(p.vy * t + 0.035 * t * t)) * PIXEL, 2 * PIXEL, 2 * PIXEL);
  }
}

export function maleSchrift(ctx, z) {
  const b = kampf(z);
  if (!b || b.ab === null || z.phase === 'verloren') return;
  const text = (t, reihe, sichtbar) => { if (sichtbar <= 0) return; ctx.globalAlpha = Math.min(1, sichtbar); maleText(ctx, t, SICHT_B / 2, Y * PIXEL, reihe, GROSS); ctx.globalAlpha = 1; };
  if (b.gefressenAm === null) { const seit = z.schritt - Math.max(b.ab, z.level.seit + LEVELNAME); text(MUTTER, 'violett', Math.min(seit / 8, (ANFANG - seit) / WEG)); return; }
  const seit = z.schritt - b.gefressenAm, bricht = AUFTRITT.frisst;
  if (seit < bricht) { text(MUTTER, 'violett', seit / 8); return; }
  const wurm = seit - bricht - 16, ende = AUFTRITT.bricht + AUFTRITT.liegt;
  if (wurm > 0) text(WURM, 'gelb', Math.min(wurm / 8, (ende - wurm) / WEG));
  if (seit < bricht + SPLITTER) maleSplitter(ctx, seit - bricht);
}
