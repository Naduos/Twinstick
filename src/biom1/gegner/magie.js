// Magie der Kultisten: Kreise, die unter den Spielern einschlagen, und Ringwellen mit Lücken zum Durchfahren.
//   z.biom1.wellen      { x, y, ab, schaden, von, luecke, getroffen: [ids] }
//   z.biom1.einschlaege { x, y, radius, ab }, nur fürs Bild
import { ellipse } from '../../kern/formen.js';
import { wandDazwischen } from '../../kern/einrichtung.js';
import { inWand } from '../../kern/kollision.js';
import { figurAus, maleFigur, maleSchein, PIXEL } from '../../kern/pixel/bilder.js';
import { REIHEN, raster, streu } from '../../kern/pixel/farben.js';
import { lebende, verletze } from '../../kern/schaden.js';
import { melde } from '../../kern/systeme.js';
import { zufallGanz } from '../../kern/zufall.js';
import { punkt } from './bild.js';
import { wirf, wurfsorte } from './wuerfe.js';

const KREIS = 92, DAUER = 60;          // so groß ist ein Kreis, nach so vielen Schritten schlägt er ein
const TEMPO = 5.2, WEIT = 620, DICK = 9;                   // Ringwelle: Pixel pro Schritt, bis zu diesem Radius
const NACHBILD = 20;
const RICHTUNG = ellipse(0, 0, 1, 1, 8), DRITTEL = [0, 11, 21];
const LUECKE = 0.9;                    // Kosinus des halben Winkels einer Lücke, also etwa 26 Grad zu jeder Seite

export function beschwoereKreise(z, g, spieler) {
  for (const s of spieler) wirf(z, g, 'rune', s, { dauer: DAUER, radius: KREIS });
  melde(z, 'geraeusch', { name: 'biom1-beschwoeren', x: g.x, y: g.y });
}
export function beschwoereWelle(z, g, schaden) {
  z.biom1.wellen.push({ x: g.x, y: g.y, ab: z.schritt, schaden, von: g.id, luecke: zufallGanz(z.zufall, 0, RICHTUNG.length - 1), getroffen: [] });
  melde(z, 'geraeusch', { name: 'biom1-welle', x: g.x, y: g.y });
}

export function schlageEin(z, x, y, radius) {
  z.biom1.einschlaege.push({ x, y, radius, ab: z.schritt });
  melde(z, 'geraeusch', { name: 'biom1-einschlag', x, y });
}

// Zeichen am Boden: zwei Ringe, dazwischen Runen, innen ein Stern
function zeichen(r) {
  const g = 2 * r + 2, farben = [], pink = REIHEN.pink;
  const stern = (d, w, dreh) => { const s = (2 * Math.PI) / 3, u = ((((w + dreh) % s) + s) % s) - s / 2; return Math.abs(d * Math.cos(u) - r * 0.4) < 0.7; };
  for (let n = 0; n < g * g; n++) {
    const x = n % g, y = Math.floor(n / g), i = x + 0.5 - g / 2, j = y + 0.5 - g / 2, d = Math.hypot(i, j), w = Math.atan2(j, i);
    const linie = d > r - 1.5 || Math.abs(d - r * 0.8) < 0.6 || (d < r * 0.8 && (stern(d, w, 0.3) || stern(d, w, 0.3 + Math.PI)));
    farben.push(d > r ? null : linie ? pink[4] : d > r * 0.8 && d < r - 3 && Math.floor(w * 7) % 2 ? pink[3] : raster(x, y) < 0.3 ? pink[2] : null);
  }
  return { b: g, h: g, farben };
}
export const maleZeichen = (ctx, x, y, radius) => { const r = Math.round(radius / PIXEL); maleFigur(ctx, figurAus(`biom1/zeichen/${r}`, () => zeichen(r)), x, y); };

wurfsorte('rune', {
  unsichtbar: true,                    // fliegt nicht, nur der Kreis ist zu sehen
  warne(ctx, w, t) {
    ctx.globalAlpha = Math.min(1, 0.35 + t);
    maleZeichen(ctx, w.x, w.y, w.radius);
    ctx.globalAlpha = 1;
    maleSchein(ctx, w.x, w.y, Math.round(8 + 28 * t), 'pink', 0.25 + 0.5 * t);
  },
  lande(z, w) {
    schlageEin(z, w.x, w.y, w.radius);
    for (const s of lebende(z.spieler)) if ((s.x - w.x) ** 2 + (s.y - w.y) ** 2 < (w.radius + s.radius * 0.5) ** 2) verletze(z, s, w.schaden, w.von);
  },
});

const inLuecke = (w, x, y, d) => DRITTEL.some((n) => { const r = RICHTUNG[(w.luecke + n) % RICHTUNG.length]; return r.x * x + r.y * y > LUECKE * d; });

export function rechneMagie(z) {
  const b = z.biom1;
  if (b.einschlaege.length) b.einschlaege = b.einschlaege.filter((e) => z.schritt < e.ab + NACHBILD);
  if (!b.wellen.length) return;
  b.wellen = b.wellen.filter((w) => (z.schritt - w.ab) * TEMPO < WEIT);
  for (const w of b.wellen) {
    const radius = (z.schritt - w.ab) * TEMPO;
    for (const s of lebende(z.spieler)) {
      const x = s.x - w.x, y = s.y - w.y, d = Math.sqrt(x * x + y * y);
      if (Math.abs(d - radius) > DICK + s.radius * 0.6 || w.getroffen.includes(s.id) || inLuecke(w, x, y, d) || wandDazwischen(z, w, s)) continue;
      if (verletze(z, s, w.schaden, w.von)) w.getroffen.push(s.id);
    }
  }
}

export function maleWellen(ctx, z, bild) {
  for (const w of z.biom1.wellen) {
    const r = (bild.zeit * 60 - w.ab) * TEMPO, blass = Math.min(1, (WEIT - r) / 120);
    if (r < 10) continue;
    ctx.globalAlpha = Math.max(0, blass);
    for (let a = 0, schritt = 7 / r; a < 2 * Math.PI; a += schritt) {
      const c = Math.cos(a), s = Math.sin(a), x = w.x + c * r, y = w.y + s * r;
      if (inLuecke(w, c, s, 1) || inWand(z, x, y, 2)) continue;
      const zack = Math.sin(a * 23 + z.schritt / 3) * 4;
      punkt(ctx, x + c * zack, y + s * zack, 'pink', 5, 2, 2);
      punkt(ctx, x - c * 8, y - s * 8, 'pink', 3, 3, 3);
      punkt(ctx, x - c * 16, y - s * 16, 'pink', 2, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
}

export function maleEinschlaege(ctx, z) {
  for (const e of z.biom1.einschlaege) {
    const t = (z.schritt - e.ab) / NACHBILD;
    maleSchein(ctx, e.x, e.y, Math.round((e.radius / PIXEL) * 1.2), 'pink', 0.9 * (1 - t));
    for (let i = 0; i < 70; i++) {
      const w = i * 2.4, r = e.radius * (Math.sqrt(i / 70) * (0.6 + 0.6 * t)), hoch = (20 + 90 * streu(i, 1, 91)) * t;
      if (streu(i, 2, 91) > t) punkt(ctx, e.x + Math.cos(w) * r, e.y + Math.sin(w) * r - hoch, 'pink', i % 3 ? 5 : 4, 2, i % 2 ? 4 : 2);
    }
  }
}
