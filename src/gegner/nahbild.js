// Pixelbilder der Nahkämpfer und ihre Warnungen am Boden.
import { PIXEL, gedreht, maleFigur, maleSchein } from '../kern/pixel/bilder.js';

// Malt einen Gegner in Blickrichtung. teile(r) liefert sein Aussehen, siehe bilder/.
// zustand gehört zum Namen des Bildes: Jedes Aussehen braucht einen eigenen.
export function maleKoerper(ctx, g, x, y, zustand, teile) {
  const r = g.radius / PIXEL;
  if (g.wach) maleSchein(ctx, x, y, Math.round(r * 1.8), 'rot', 0.2);
  maleFigur(ctx, gedreht(`${g.art}/${g.panzer}/${g.staerke}/${g.wach}/${zustand}`, 2 * Math.ceil(r * 1.9 + 1), g.blick, () => teile(r)), x, y, 3);
}

// Rote Warnfläche: Kreisausschnitt nach vorn, radius in Weltmaßen, halb = halber Winkel
export function maleSchlagflaeche(ctx, g, x, y, radius, halb, jetzt) {
  const r = radius / PIXEL;
  const f = gedreht(`schlagflaeche/${Math.round(r)}/${halb}`, 2 * Math.ceil(r + 1), g.blick, () => {
    const punkte = [[0, 0]];
    for (let i = 0; i <= 14; i++) { const w = -halb + (i / 14) * 2 * halb; punkte.push([Math.cos(w) * r, Math.sin(w) * r]); }
    return [
      { form: 'vieleck', punkte, farbe: 'rot', ton: 3, flach: true },
      { form: 'vieleck', punkte: punkte.map(([a, b], i) => (i ? [a * 0.93, b * 0.93] : [2, 0])), farbe: 'rot', ton: 2, flach: true },
    ];
  }, false);
  ctx.globalAlpha = jetzt ? 0.85 : 0.4;
  maleFigur(ctx, f, x, y);
  ctx.globalAlpha = 1;
}

// Rote Pfeile am Boden bis zur Entfernung weit
export function maleSprungbahn(ctx, z, g, x, y, weit) {
  const pfeil = gedreht('sprungpfeil', 18, g.blick, () => [
    { form: 'linie', x: -3, y: -5, x2: 2, y2: 0, dick: 2.4, farbe: 'rot', ton: 4, flach: true },
    { form: 'linie', x: -3, y: 5, x2: 2, y2: 0, dick: 2.4, farbe: 'rot', ton: 4, flach: true },
  ], false);
  const laeuft = Math.floor(z.schritt / 4) % 4;
  for (let d = g.radius + 14, i = 0; d <= weit; d += 26, i++) {
    ctx.globalAlpha = i % 4 === laeuft ? 0.95 : 0.45;
    maleFigur(ctx, pfeil, x + g.blick.x * d, y + g.blick.y * d);
  }
  ctx.globalAlpha = 1;
}
