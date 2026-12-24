// Pixelbild des Explodierers.
import { PIXEL, gedreht, maleFigur, maleSchein } from '../kern/pixel/bilder.js';
import { panzerfarbe } from './bilder/panzer.js';

const TON = { schwach: 3, mittel: 2, zaeh: 1 };      // je zäher, desto dunkler

const PULS = 60;                                     // Schritte von einem Leuchten zum nächsten: eine Sekunde
const LAMPE = { aus: { farbe: 'rot', ton: 2 }, an: { farbe: 'rot', ton: 4 }, zuendet: { farbe: 'feuer', ton: 5 } };

function teile(g, r, licht) {
  const ton = TON[g.staerke];
  return [
    ...[[-0.6, -0.8], [0.6, -0.8], [-0.6, 0.8], [0.6, 0.8]].map(([x, y]) => (
      { form: 'kasten', x: r * x, y: r * y, b: r * 0.6, h: r * 0.4, ecke: 1, farbe: 'kette', ton: 3 })),
    { form: 'kreis', x: 0, y: 0, r: r * 0.92, ...panzerfarbe(g.panzer, ton), rund: true, rost: 0.4 },
    { form: 'kreis', x: 0, y: 0, r: r * 0.72, farbe: 'metall', ton: 1 },
    { form: 'kreis', x: 0, y: 0, r: r * 0.62, ...LAMPE[licht], flach: true },
    ...(licht === 'an' ? [{ form: 'kreis', x: 0, y: 0, r: r * 0.36, farbe: 'rot', ton: 5, flach: true }] : []),
    { form: 'kasten', x: r * 0.82, y: 0, b: r * 0.3, h: r * 0.34, farbe: 'rot', ton: licht === 'zuendet' ? 5 : g.wach ? 4 : 1, flach: true },
  ];
}

// Rotes Licht, damit man Explodierer sofort erkennt. Es pulsiert, sobald er wach ist, und jeder in seinem eigenen Takt.
const leuchtet = (z, g) => g.wach && (z.schritt + g.id * 17) % PULS < PULS / 2;

// zuendet: 'hell' oder 'dunkel', wenn er gleich explodiert, sonst null
export function maleExplodierer(ctx, z, g, x, y, zuendet) {
  const r = g.radius / PIXEL, licht = zuendet === 'hell' ? 'zuendet' : !zuendet && leuchtet(z, g) ? 'an' : 'aus';
  if (licht === 'an') maleSchein(ctx, x, y, Math.round(r * 2.6), 'rot', 0.75);
  maleFigur(ctx, gedreht(`gegner/explodierer/${g.panzer}/${g.staerke}/${g.wach}/${licht}`, Math.ceil(r * 1.3) * 2, g.blick, () => teile(g, r, licht)), x, y, 2);
  if (licht === 'zuendet') maleSchein(ctx, x, y, Math.round(r * 2), 'feuer', 0.7);
}
