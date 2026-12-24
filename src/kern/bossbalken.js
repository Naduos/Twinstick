// Der große Lebensbalken oben in der Mitte, einmal für alle Bosse. Kein Boss malt einen eigenen.
// Er erscheint, sobald der Boss verwundbar war oder ist: Solange schonBis auf UNVERWUNDBAR steht, bleibt er weg.
// Striche zeigen, bei welchem Anteil der Leben die nächste Phase beginnt, siehe phasen in bosse.js.
import { UNVERWUNDBAR, bossVon } from './bosse.js';
import { REIHEN, UMRISS } from './pixel/farben.js';
import { PIXEL } from './pixel/bilder.js';
import { maleText } from './pixel/schrift.js';
import { system } from './systeme.js';
import { SICHT_B } from './werte.js';

const B = 212, H = 11, X = (SICHT_B / PIXEL - B) / 2, Y = 16;      // in Bildpunkten

// { name, anteil, phasen, spaet } oder null. spaet: Die erste Marke ist erreicht.
export function balkenVon(z) {
  if (!z.boss) return null;
  const teile = z.gegner.filter((g) => z.boss.ids.includes(g.id) && g.schonBis !== UNVERWUNDBAR);
  if (!teile.length) return null;
  const summe = (feld) => teile.reduce((s, g) => s + g[feld], 0), { name, phasen = [] } = bossVon(z.boss.sorte);
  const anteil = summe('leben') / (summe('maxLeben') + z.boss.weg);
  return { name, anteil, phasen, spaet: phasen.some((p) => anteil <= p) };
}

function male(ctx, z) {
  const b = z.phase === 'start' ? null : balkenVon(z);
  if (!b) return;
  const kasten = (x, y, breit, hoch, farbe) => { ctx.fillStyle = farbe; ctx.fillRect(x * PIXEL, y * PIXEL, breit * PIXEL, hoch * PIXEL); };
  const reihe = b.spaet ? 'feuer' : 'metall', innen = B - 2;
  maleText(ctx, b.name, SICHT_B / 2, 8 * PIXEL, reihe);
  kasten(X - 2, Y - 2, B + 4, H + 4, UMRISS);
  kasten(X - 1, Y - 1, B + 2, H + 2, REIHEN[reihe][3]);
  kasten(X, Y, B, H, UMRISS);
  kasten(X + 1, Y + 1, innen, H - 2, REIHEN.rot[0]);
  const voll = b.anteil > 0 ? Math.max(1, Math.round(innen * b.anteil)) : 0;
  kasten(X + 1, Y + 1, voll, H - 2, REIHEN.rot[3]);
  kasten(X + 1, Y + 1, voll, 2, REIHEN.rot[4]);
  kasten(X + 1, Y + H - 3, voll, 2, REIHEN.rot[2]);
  for (const p of b.phasen) {
    const x = X + 1 + Math.round(innen * p);
    kasten(x - 1, Y - 3, 3, H + 6, UMRISS);
    kasten(x, Y - 2, 1, H + 4, REIHEN.gelb[4]);
    kasten(x - 1, Y - 4, 3, 2, REIHEN.gelb[4]);
    kasten(x - 1, Y + H + 2, 3, 2, REIHEN.gelb[4]);
  }
}

system({ name: 'bossbalken', zeichnen: [{ ebene: 88, fest: true, male }] });
