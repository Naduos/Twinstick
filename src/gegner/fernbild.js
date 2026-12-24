// Pixelbilder der Fernkämpfer. Rumpf und Ketten sind gleich, die Waffe kommt aus der Datei der Art.
import { PIXEL, gedreht, maleFigur, maleSchein } from '../kern/pixel/bilder.js';
import { SICHT_B, SICHT_H } from '../kern/werte.js';
import { schussHaelt } from '../kern/gegner/wegsuche.js';
import { REIHEN } from '../kern/pixel/farben.js';
import { panzerfarbe } from './bilder/panzer.js';

const TON = { schwach: 3, mittel: 2, zaeh: 1 };      // je zäher, desto dunkler

function teile(g, a, r, hell) {
  const ton = TON[g.staerke];
  return [
    { form: 'kasten', x: -r * 0.1, y: -r * 0.75, b: r * 1.7, h: r * 0.45, ecke: 1, farbe: 'kette', ton: 3 },
    { form: 'kasten', x: -r * 0.1, y: r * 0.75, b: r * 1.7, h: r * 0.45, ecke: 1, farbe: 'kette', ton: 3 },
    { form: 'kasten', x: -r * 0.1, y: 0, b: r * 1.4, h: r * 1.2, ecke: r * 0.3, ...panzerfarbe(g.panzer, ton), rost: 0.5 },
    ...a.waffe(r),
    { form: 'kreis', x: -r * 0.1, y: 0, r: r * 0.5, ...panzerfarbe(g.panzer, ton + 1), rund: true },
    ...(g.staerke === 'zaeh' ? [{ form: 'ring', x: -r * 0.1, y: 0, r: r * 0.62, dick: r * 0.2, farbe: 'metall', ton: 2 }] : []),
    { form: 'kreis', x: r * 0.12, y: 0, r: Math.max(1.2, r * 0.2), farbe: 'rot', ton: hell ? 5 : g.wach ? 4 : 1, flach: true },
  ];
}

// Ziellinie bis zur nächsten Wand oder zum Bildschirmrand. Kurz vor dem Schuss wird sie hell und dick.
function maleLinie(ctx, z, g, x, y, fest) {
  ctx.fillStyle = REIHEN.rot[fest ? 5 : 4];
  const dick = fest ? PIXEL * 2 : PIXEL;
  for (let weg = g.radius; ; weg += PIXEL) {
    const px = x + g.blick.x * weg, py = y + g.blick.y * weg;
    if (Math.abs(px - z.kamera.x) > SICHT_B / 2 || Math.abs(py - z.kamera.y) > SICHT_H / 2 || schussHaelt(z, px, py, 1)) return;
    ctx.fillRect(Math.round(px / PIXEL) * PIXEL - dick / 2, Math.round(py / PIXEL) * PIXEL - dick / 2, dick, dick);
  }
}

export function maleFernkaempfer(ctx, z, g, x, y, a) {
  const r = g.radius / PIXEL, hell = g.zustand === 'zielen' || g.zustand === 'feuern';
  if (a.linie && g.zustand === 'zielen') maleLinie(ctx, z, g, x, y, z.schritt >= g.bis - a.fest);
  const groesse = Math.ceil(r * 2.2) * 2;
  maleFigur(ctx, gedreht(`gegner/${a.name}/${g.panzer}/${g.staerke}/${g.wach}/${hell}`, groesse, g.blick, () => teile(g, a, r, hell)), x, y, 2);
  if (hell) {                                        // Warnung: die Mündung glüht auf
    const vorn = g.radius * 1.4;
    maleSchein(ctx, x + g.blick.x * vorn, y + g.blick.y * vorn, 8, 'rot', g.zustand === 'feuern' ? 1 : 0.8);
  }
}
