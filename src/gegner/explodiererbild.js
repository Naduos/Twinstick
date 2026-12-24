// Pixelbild des Explodierers und der Kreis am Boden, der die Reichweite der Explosion zeigt.
import { PIXEL, figurAus, gedreht, maleFigur, maleSchein } from '../kern/pixel/bilder.js';
import { REIHEN, raster } from '../kern/pixel/farben.js';

const TON = { schwach: 3, mittel: 2, zaeh: 1 };      // je zäher, desto dunkler

function teile(g, r, hell) {
  const ton = TON[g.staerke];
  return [
    ...[[-0.6, -0.8], [0.6, -0.8], [-0.6, 0.8], [0.6, 0.8]].map(([x, y]) => (
      { form: 'kasten', x: r * x, y: r * y, b: r * 0.6, h: r * 0.4, ecke: 1, farbe: 'kette', ton: 3 })),
    { form: 'kreis', x: 0, y: 0, r: r * 0.92, farbe: 'gegner', ton, rund: true, rost: 0.4 },
    { form: 'ring', x: 0, y: 0, r: r * 0.66, dick: r * 0.2, farbe: g.staerke === 'zaeh' ? 'metall' : 'gegner', ton: g.staerke === 'zaeh' ? 2 : 1 },
    ...[-0.62, 0.62].map((y) => ({ form: 'kasten', x: -r * 0.1, y: r * y, b: r * 0.7, h: r * 0.2, farbe: 'gelb', ton: 3 })),
    { form: 'kreis', x: 0, y: 0, r: r * 0.48, farbe: hell ? 'feuer' : 'rot', ton: hell ? 5 : g.wach ? 3 : 1, flach: hell, rund: !hell },
    { form: 'kasten', x: r * 0.82, y: 0, b: r * 0.3, h: r * 0.34, farbe: 'rot', ton: hell ? 5 : g.wach ? 4 : 1, flach: true },
  ];
}

export function maleExplodierer(ctx, g, x, y, hell) {
  const r = g.radius / PIXEL;
  maleFigur(ctx, gedreht(`gegner/explodierer/${g.staerke}/${g.wach}/${hell}`, Math.ceil(r * 1.3) * 2, g.blick, () => teile(g, r, hell)), x, y, 2);
  if (hell) maleSchein(ctx, x, y, Math.round(r * 2), 'feuer', 0.7);
}

// Gestrichelter Kreis am Boden mit gerasterter Fläche: So weit reicht die Explosion.
export function maleWarnkreis(ctx, x, y, radius) {
  const r = Math.round(radius / PIXEL), g = 2 * r + 2;
  maleFigur(ctx, figurAus(`warnkreis/${r}`, () => {
    const farben = [];
    for (let n = 0; n < g * g; n++) {
      const px = n % g, py = Math.floor(n / g), u = px + 0.5 - g / 2, v = py + 0.5 - g / 2, d = Math.hypot(u, v);
      const strich = Math.floor(((Math.atan2(v, u) / Math.PI + 1) / 2) * 48) % 3 < 2;
      if (d > r) farben.push(null);
      else if (d > r - 1.5) farben.push(strich ? REIHEN.rot[4] : null);
      else farben.push(raster(px, py) < 0.2 ? REIHEN.rot[2] : null);
    }
    return { b: g, h: g, farben };
  }), x, y);
}
