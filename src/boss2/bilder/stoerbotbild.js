// Der Störbot, seine violetten Blitzstrahlen zu beiden Robotern und die Schrift dazu.
import { SICHT_B } from '../../kern/werte.js';
import { lebende } from '../../kern/schaden.js';
import { PIXEL, gedreht, maleFigur, maleSchein } from '../../kern/pixel/bilder.js';
import { REIHEN, streu } from '../../kern/pixel/farben.js';
import { maleText } from '../../kern/pixel/schrift.js';
import { FLUG, STOERT_AB, stoerbots, stoerende } from '../stoerbot.js';

export const stoert = (z) => stoerende(z).length > 0;

// Runder kleiner Roboter auf zwei Ketten mit einer viel zu großen Antennenschüssel
const teile = (hell, blitz) => {
  const f = (farbe, ton) => (blitz ? { farbe: 'violett', ton: 5, flach: true } : { farbe, ton });
  return [
    { form: 'kasten', x: 0, y: -8, b: 17, h: 5, ecke: 2, ...f('kette', 3) },
    { form: 'kasten', x: 0, y: 8, b: 17, h: 5, ecke: 2, ...f('kette', 3) },
    { form: 'kreis', x: 0, y: 0, r: 8.5, ...f('violett', 2), rund: !blitz },
    { form: 'kreis', x: 6, y: -2.6, r: 1.6, farbe: 'violett', ton: 5, flach: true },
    { form: 'kreis', x: 6, y: 2.6, r: 1.6, farbe: 'violett', ton: 5, flach: true },
    { form: 'ring', x: -3, y: 0, r: 5.6, dick: 2, ...f('metall', 4) },
    { form: 'kreis', x: -3, y: 0, r: 4.6, ...f('metall', 2) },
    { form: 'linie', x: -3, y: 0, x2: -12, y2: 0, dick: 1.8, ...f('metall', 4) },
    { form: 'kreis', x: -13, y: 0, r: 3.2, farbe: 'violett', ton: hell ? 5 : 3, flach: true },
    { form: 'kreis', x: -3, y: 0, r: 1.8, farbe: 'violett', ton: hell ? 5 : 3, flach: true },
  ];
};

const spitze = (g, x, y) => ({ x: x - g.blick.x * 13 * PIXEL, y: y - g.blick.y * 13 * PIXEL });

export function maleStoerbots(ctx, z, bild) {
  for (const g of stoerbots(z)) {
    const p = bild.pos(g), seit = z.schritt - g.ab, t = Math.min(1, seit / FLUG);
    const hoch = 4 * t * (1 - t) * 60, hell = Math.floor(z.schritt / 6) % 2 === 0, blitz = g.leben < g.maxLeben && z.schritt - (g.getroffenAm ?? -9) < 3;
    const y = p.y - hoch, s = spitze(g, p.x, y);
    maleSchein(ctx, p.x, y, 26, 'violett', 0.55);
    maleFigur(ctx, gedreht(`stoerbot/${hell}/${blitz}`, 40, g.blick, () => teile(hell, blitz)), p.x, y, 3 + hoch / PIXEL);
    if (hell) maleSchein(ctx, s.x, s.y, 12, 'violett', 0.9);
  }
}

// Zackiger Blitz aus Bildpunkten von a nach b, er zuckt alle paar Schritte neu.
function maleBlitz(ctx, a, b, zeit, nr) {
  const l = Math.hypot(b.x - a.x, b.y - a.y), teile = Math.max(2, Math.round(l / 34)), nx = -(b.y - a.y) / (l || 1), ny = (b.x - a.x) / (l || 1);
  const ecke = (i) => {
    const t = i / teile, aus = i && i < teile ? (streu(i, zeit, nr) - 0.5) * 34 : 0;
    return { x: a.x + (b.x - a.x) * t + nx * aus, y: a.y + (b.y - a.y) * t + ny * aus };
  };
  for (const [dick, farbe] of [[3, REIHEN.violett[3]], [1, REIHEN.violett[5]]]) {
    ctx.fillStyle = farbe;
    for (let i = 0; i < teile; i++) {
      const p = ecke(i), q = ecke(i + 1), n = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.y - p.y) / PIXEL));
      for (let k = 0; k < n; k++) {
        const x = Math.round((p.x + ((q.x - p.x) * k) / n) / PIXEL), y = Math.round((p.y + ((q.y - p.y) * k) / n) / PIXEL);
        ctx.fillRect((x - (dick - 1) / 2) * PIXEL, (y - (dick - 1) / 2) * PIXEL, dick * PIXEL, dick * PIXEL);
      }
    }
  }
}

// Nach der Landung wächst der Strahl zu den Robotern. Erst wenn er ankommt, ist die Steuerung vertauscht.
export function maleStrahlen(ctx, z, bild) {
  const zeit = Math.floor(z.schritt / 4);
  for (const g of stoerbots(z)) {
    const seit = z.schritt - g.ab, t = Math.min(1, (seit - FLUG) / (STOERT_AB - FLUG));
    if (t <= 0) continue;
    const p = bild.pos(g), a = spitze(g, p.x, p.y);
    for (const s of lebende(z.spieler)) {
      const q = bild.pos(s);
      maleBlitz(ctx, a, { x: a.x + (q.x - a.x) * t, y: a.y + (q.y - a.y) * t }, zeit, g.id + s.platz);
    }
  }
  if (!stoert(z)) return;
  for (const s of lebende(z.spieler)) {                // die Roboter flimmern
    const q = bild.pos(s);
    maleSchein(ctx, q.x, q.y, 20, 'violett', 0.22 + 0.16 * (zeit % 2));
    for (let i = 0; i < 5; i++) {
      const w = streu(i, zeit, s.platz) * 2 * Math.PI, r = 18 + streu(i, zeit, 7) * 22;
      ctx.fillStyle = REIHEN.violett[i % 2 ? 5 : 4];
      ctx.fillRect(q.x + Math.cos(w) * r, q.y + Math.sin(w) * r, PIXEL * (1 + (i % 3)), PIXEL);
    }
  }
}

const TEXT_ZEIT = 100, TEXT_Y = 130;

export function maleStoerung(ctx, z) {
  const b = z.zentrale;
  if (!b || b.totAm !== null) return;
  if (stoert(z) && b.stoerungAb !== null && z.schritt - b.stoerungAb < TEXT_ZEIT) {
    if ((z.schritt - b.stoerungAb) % 20 < 15) maleText(ctx, 'Steuerung vertauscht!', SICHT_B / 2, TEXT_Y, 'violett', 3);
    maleText(ctx, 'Zerstöre den Störbot', SICHT_B / 2, TEXT_Y + 50, 'metall', 2);
  } else if (b.stoerungBis !== null && z.schritt - b.stoerungBis < TEXT_ZEIT * 0.7) maleText(ctx, 'Steuerung wieder normal', SICHT_B / 2, TEXT_Y, 'blau', 2);
}
