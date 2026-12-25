// Giftschlange: schlängelt schnell heran, stößt zu und zieht sich dann kurz zurück. Hinter ihr bleibt eine Giftspur liegen.
// g.spur = [{ x, y }, ...]: der Körper, vom Kopf nach hinten. Schüsse in den Körper zählen genauso wie in den Kopf.
import { kreiseTreffen } from '../../kern/kollision.js';
import { verletze } from '../../kern/schaden.js';
import { TAKT } from '../../kern/werte.js';
import { PIXEL, figur, maleFigur } from '../../kern/pixel/bilder.js';
import { fahre, wechsle } from '../../kern/gegner/verhalten.js';
import { abstand, richtung, wegZumSpieler } from '../../kern/gegner/wegsuche.js';
import { FLACH, RUND, kreis, linie } from '../formteile.js';
import { art, weiche } from './art.js';
import { augen, maleBahn, maleKoerper, stufeVon, tonVon } from './bild.js';
import { legeGift } from './gift.js';

const GLIEDER = { schwach: 9, mittel: 11, zaeh: 13 }, ABSTAND = 10;   // so weit liegen zwei Glieder auseinander
const ENTFERNUNG = 170, STOSS = 200, SCHNELLER = 2.5;
const AUSHOLEN = 24, ZURUECK = 70, WELLE = 48;       // Schritte
export const SPURSCHADEN = 0.6;                      // Anteil vom Biss, pro Sekunde

const dick = (g, i) => (g.radius / PIXEL) * (0.72 - 0.42 * (i / GLIEDER[stufeVon(g)])) * (i === 1 ? 0.9 : 1);

function kriecheNach(z, g) {
  if (g.spur.length && abstand(g, g.spur[0]) < ABSTAND) return;
  g.spur.unshift({ x: g.x, y: g.y });
  if (g.spur.length <= GLIEDER[g.staerke]) return;
  const ende = g.spur.pop();
  if (++g.tropfen % 3 === 0) legeGift(z, ende.x, ende.y, 'spur', g.schaden * SPURSCHADEN);
}

art({
  name: 'giftschlange', auftritt: 'dickicht',
  neu(z, g) { g.spur = []; g.tropfen = 0; },
  handle(z, g, lage) {
    if (g.zustand === 'jagen') {
      if (lage.frei && lage.weit < ENTFERNUNG) { g.blick = richtung(g, lage.ziel); wechsle(z, g, 'ausholen', AUSHOLEN); return; }
      const r = lage.frei ? richtung(g, lage.ziel) : wegZumSpieler(z, g) ?? richtung(g, lage.ziel);
      const n = (z.schritt + g.id * 7) % WELLE, q = (n < WELLE / 2 ? n : WELLE - n) / (WELLE / 4) - 1, stark = lage.frei ? 1.1 : 0.4;        // von -1 bis 1 und zurück
      const x = r.x - r.y * q * stark, y = r.y + r.x * q * stark, l = Math.sqrt(x * x + y * y);
      g.blick = { x: x / l, y: y / l };
      fahre(z, g, g.blick, g.tempo);
    } else if (g.zustand === 'springen') {
      const wand = fahre(z, g, g.blick, g.tempo * SCHNELLER), opfer = lage.spieler.find((s) => kreiseTreffen(g, s));
      if (opfer) verletze(z, opfer, g.schaden, g.id);
      if (opfer || wand || z.schritt >= g.bis) wechsle(z, g, 'zurueck', ZURUECK);
    } else if (g.zustand === 'zurueck') {
      weiche(z, g, lage.ziel);
      g.blick = richtung(lage.ziel, g);
      if (z.schritt >= g.bis) wechsle(z, g, 'jagen');
    } else if (z.schritt >= g.bis) wechsle(z, g, 'springen', Math.round(STOSS / (g.tempo * SCHNELLER * TAKT)));
    kriecheNach(z, g);
  },
  warne(ctx, z, g, x, y) { if (g.zustand === 'ausholen') maleBahn(ctx, z, g, x, y, STOSS); },
  male(ctx, z, g, x, y) {
    const ton = tonVon(g, 2), beisst = g.zustand === 'ausholen' || g.zustand === 'springen';
    for (let i = (g.spur?.length ?? 0) - 1; i > 0; i--) {
      const r = dick(g, i), hell = i % 3 === 0;
      maleFigur(ctx, figur(`schlangenglied/${r.toFixed(1)}/${ton}/${hell}`, 2 * Math.ceil(r + 2), 2 * Math.ceil(r + 2), () => [kreis(0, 0, r, hell ? 'pink' : 'violett', hell ? 2 : Math.max(0, ton - 1)), kreis(0, 0, Math.max(0.8, r - 1), hell ? 'pink' : 'violett', hell ? 3 : ton, RUND)]), g.spur[i].x, g.spur[i].y, 2);
    }
    maleKoerper(ctx, g, x, y, `${beisst}`, (r) => [
      ...(beisst ? [] : [linie(r * 0.9, 0, r * 1.35, 0, 1, 'pink', 4, FLACH), linie(r * 1.35, 0, r * 1.6, -r * 0.2, 1, 'pink', 4, FLACH), linie(r * 1.35, 0, r * 1.6, r * 0.2, 1, 'pink', 4, FLACH)]),
      linie(-r * 0.4, 0, r * 0.2, 0, r * 1.35, 'violett', ton), linie(r * 0.2, 0, r * 0.75, 0, r * 0.85, 'violett', ton),
      ...(beisst ? [kreis(r * 0.9, 0, r * 0.42, 'pink', 1), ...[-1, 1].map((s) => linie(r * 0.95, s * r * 0.24, r * 1.35, s * r * 0.2, 1.3, 'metall', 5, FLACH))] : []),
      ...[-0.35, 0].map((a) => kreis(a * r, 0, r * 0.2, 'pink', 3, FLACH)), ...(stufeVon(g) === 'zaeh' ? [-1, 1].map((s) => linie(-r * 0.2, s * r * 0.55, -r * 0.85, s * r * 0.95, r * 0.24, 'metall', 4)) : []),
      ...augen(r * 0.35, r * 0.42, Math.max(0.9, r * 0.15)),
    ], { weit: 1.8, schein: 'violett' });
  },
});

// Ein Schuss in den Körper springt an den Kopf über und trifft dort ganz normal, mit allem, was er kann.
export function trefferAmKoerper(z) {
  for (const g of z.gegner) {
    if (g.art !== 'giftschlange' || g.tot) continue;
    for (const s of z.geschosse) {
      if (s.team !== 'spieler' || s.bogen || s.schon.includes(g.id)) continue;
      if (g.spur.some((p, i) => i > 1 && (p.x - s.x) ** 2 + (p.y - s.y) ** 2 < (dick(g, i) * PIXEL + s.radius + 4) ** 2)) { s.x = g.x; s.y = g.y; }
    }
  }
}
