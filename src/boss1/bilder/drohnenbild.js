// Wachdrohnen aus blankem Metall: rotes Licht beim Schießen, grünes beim Heilen.
import { REIHEN, UMRISS } from '../../kern/pixel/farben.js';
import { PIXEL, gedreht, maleFigur, maleSchein } from '../../kern/pixel/bilder.js';
import { lebende } from '../../kern/schaden.js';
import { abstand, drohnen, kampf, richtung } from '../zustand.js';
import { maleInDerLuft } from './bossbild.js';

const teile = (heilt) => [
  ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].flatMap(([a, b]) => [
    { form: 'linie', x: 0, y: 0, x2: a * 7, y2: b * 7, dick: 2.4, farbe: 'metall', ton: 2 },
    { form: 'kreis', x: a * 7, y: b * 7, r: 4, farbe: 'metall', ton: 1 },
    { form: 'ring', x: a * 7, y: b * 7, r: 3.4, dick: 1.2, farbe: 'metall', ton: 4, flach: true },
  ]),
  { form: 'kasten', x: 7, y: 0, b: 7, h: 3, farbe: heilt ? 'gruen' : 'metall', ton: 3 },
  { form: 'kreis', r: 5.8, farbe: 'metall', ton: 2, rund: true },
  { form: 'ring', x: 1, r: 3.6, dick: 1.2, farbe: 'metall', ton: 1, flach: true },
  { form: 'kasten', x: -2.5, y: -3, b: 3, h: 1, farbe: 'metall', ton: 5, flach: true },
  { form: 'kreis', x: 1, r: 2.4, farbe: heilt ? 'gruen' : 'rot', ton: 4, flach: true },
];

export function maleDrohne(ctx, { x, y }, v, heilt, luft = null, getroffen = false) {
  const f = gedreht(`wachdrohne/${heilt}`, 28, v, () => teile(heilt));
  if (luft) { maleInDerLuft(ctx, f, x, y, luft.gross, luft.hoch, luft.sichtbar); return; }
  maleFigur(ctx, f, x, y, 9);
  if (getroffen) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.6; maleFigur(ctx, f, x, y); ctx.restore(); }
  maleSchein(ctx, x, y, heilt ? 7 : 5, heilt ? 'gruen' : 'rot', 0.3);
}

// Vier Schritte Flug, dann stimmt auch der erste Schatten nach der Landung.
export function maleDrohnen(ctx, z, bild) {
  const b = kampf(z), da = lebende(z.spieler);
  if (!b) return;
  for (const g of drohnen(z)) {
    if (g.x < -100) continue;
    const p = bild.pos(g), ziel = g.heilt ? b.ort : da.length ? da.reduce((a, s) => (abstand(s, g) < abstand(a, g) ? s : a)) : b.ort;
    maleDrohne(ctx, p, g.laser?.r ?? richtung(g, ziel), g.heilt, null, g.getroffenAm != null && z.schritt - g.getroffenAm < 4);
  }
}

// Grüner, zuckender Strahl von der Drohne zum Boss, dazu kleine Kreuze über ihm
export function maleHeilstrahlen(ctx, z, bild) {
  const b = kampf(z), heilt = drohnen(z).filter((g) => g.heilt);
  if (!b || !heilt.length) return;
  const px = (x, y, breit, hoch, f) => { ctx.fillStyle = f; ctx.fillRect(Math.round(x) * PIXEL, Math.round(y) * PIXEL, breit * PIXEL, hoch * PIXEL); };
  for (const g of heilt) {
    const p = bild.pos(g), lang = abstand(p, b.ort) / PIXEL, r = richtung(p, b.ort);
    for (let i = 5; i < lang - 14; i++) {
      const x = p.x / PIXEL + r.x * i, y = p.y / PIXEL + r.y * i, s = Math.round(Math.sin(i * 0.5 - z.schritt * 0.4) * 1.6);
      px(x, y, 2, 2, REIHEN.gruen[3]);
      px(x + s, y - s, 1, 1, REIHEN.gruen[5]);
    }
  }
  for (const [dx, versatz] of [[30, 0], [-34, 25]]) {
    const t = ((z.schritt + versatz) % 50) / 50, x = b.ort.x / PIXEL + dx, y = b.ort.y / PIXEL - 30 - t * 14;
    ctx.globalAlpha = 1 - t;
    px(x - 1, y - 4, 3, 9, UMRISS); px(x - 4, y - 1, 9, 3, UMRISS); px(x, y - 3, 1, 7, REIHEN.gruen[4]); px(x - 3, y, 7, 1, REIHEN.gruen[4]);
  }
}
