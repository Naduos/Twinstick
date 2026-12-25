// Der Störimpuls: ein dünner, zerhackter Doppelring in der Farbe des Spielers mit violettem Flimmern dahinter.
// So verwechselt man ihn nicht mit der dicken Schockwelle. Wo ein Schuss gelöscht wurde, zerfällt er in ein kleines Kreuz.
import { PIXEL, maleSchein } from '../../kern/pixel/bilder.js';
import { REIHEN, SPIELERREIHE, streu } from '../../kern/pixel/farben.js';
import { STRAHLEN, freieWeiten } from './schockwellenbild.js';
import { VERPUFFT, impulsweite } from './stoerimpuls.js';

const STUECK = 7;                     // so lang ist ein Stück des Rings, in Bildpunkten
const FLIMMERN = 22;                  // so weit reicht das Flimmern nach innen

function maleImpuls(ctx, z, s, i) {
  const weiten = freieWeiten(z, i), r = impulsweite(z, i) / PIXEL, takt = z.schritt >> 1, reihe = REIHEN[SPIELERREIHE[s.platz]];
  const mx = Math.round(i.x / PIXEL), my = Math.round(i.y / PIXEL), n = Math.ceil(r * 7), blass = r * PIXEL > i.radius * 0.8 ? 1 : 0;
  const punkt = (c, si, d, farbe) => { ctx.fillStyle = farbe; ctx.fillRect((mx + Math.round(c * d)) * PIXEL, (my + Math.round(si * d)) * PIXEL, PIXEL, PIXEL); };
  for (let k = 0; k < n; k++) {
    const w = (k / n) * 2 * Math.PI, c = Math.cos(w), si = Math.sin(w), frei = weiten[Math.floor((k / n) * STRAHLEN)] / PIXEL;
    const stueck = Math.floor(k / STUECK), zufall = streu(stueck, takt, s.id), versatz = zufall < 0.2 ? 3 : zufall > 0.85 ? -3 : 0;
    const aussen = r + versatz;
    if (zufall < 0.92) for (const [d, ton] of [[aussen, 5], [aussen - 1, 4], [aussen - 2, 3]]) if (d > 0 && d <= frei) punkt(c, si, d, reihe[ton - blass]);
    if (streu(stueck, takt, 9) < 0.6 && aussen - 6 > 0 && aussen - 6 <= frei) punkt(c, si, aussen - 6, REIHEN.violett[4 - blass]);
    const t = 8 + streu(k, takt, 5) * FLIMMERN;
    if (streu(k, takt, 6) < 0.16 && r - t > 0 && r - t <= frei) punkt(c, si, r - t, REIHEN.violett[t < 18 ? 4 : 3]);
  }
  maleSchein(ctx, i.x, i.y, 40, 'violett', 0.5 * (1 - (r * PIXEL) / i.radius));
}

function maleVerpufft(ctx, z, s, v) {
  const t = (z.schritt - v.ab) / VERPUFFT, x = Math.round(v.x / PIXEL), y = Math.round(v.y / PIXEL), weit = 2 + Math.round(t * 6), lang = Math.max(1, Math.round(3 * (1 - t)));
  const p = (u, w, farbe) => { ctx.fillStyle = farbe; ctx.fillRect((x + u) * PIXEL, (y + w) * PIXEL, PIXEL, PIXEL); };
  maleSchein(ctx, v.x, v.y, 12, 'violett', 0.7 * (1 - t));
  if (t < 0.3) for (const [u, w] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) p(u, w, REIHEN.violett[5]);
  for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    for (let k = 0; k < lang; k++) p(a * (weit - k), b * (weit - k), t < 0.5 ? REIHEN[SPIELERREIHE[s.platz]][5] : REIHEN.violett[4]);
  }
}

export function maleImpulse(ctx, z) {
  for (const s of z.spieler) {
    for (const i of s.impulse ?? []) maleImpuls(ctx, z, s, i);
    for (const v of s.verpufft ?? []) maleVerpufft(ctx, z, s, v);
  }
}
