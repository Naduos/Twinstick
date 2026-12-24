// Gemeinsames zum Malen der Gegner. Alle Maße in Bildpunkten, r ist der Radius des Gegners, Bilder zeigen nach rechts.
import { SICHT_B, SICHT_H } from '../../kern/werte.js';
import { PIXEL, figur, gedreht, maleFigur, maleSchein } from '../../kern/pixel/bilder.js';
import { alleBilder } from '../bilder.js';
import { FLACH, RUND, horn, imKreis, kreis } from '../formteile.js';

export const imBild = (o, bild, um = 200) => o.x > bild.links - um && o.x < bild.links + SICHT_B + um && o.y > bild.oben - um && o.y < bild.oben + SICHT_H + um;

// Je zäher, desto dunkler. ton ist der Ton der mittleren Stärke.
export const stufeVon = (g) => g.groesse ?? g.staerke;
export const tonVon = (g, ton) => Math.max(0, Math.min(5, ton + ({ schwach: 1, zaeh: -1 }[stufeVon(g)] ?? 0)));

export const laeuft = (g) => Math.abs(g.x - g.altX) + Math.abs(g.y - g.altY) > 0.4;
// 0 im Stehen, sonst abwechselnd 1 und 2
export const schrittbild = (z, g, takt = 7) => (laeuft(g) ? 1 + (Math.floor((z.schritt + g.id * 5) / takt) % 2) : 0);

// zustand gehört zum Namen des Bildes, jedes Aussehen braucht einen eigenen. weit: so viel größer als der Körper ist das Bild
export function maleKoerper(ctx, g, x, y, zustand, teile, { weit = 2, hoehe = 3, schein = null } = {}) {
  const r = g.radius / PIXEL;
  if (schein) maleSchein(ctx, x, y, Math.round(r * 2.2), schein, 0.28);
  maleFigur(ctx, gedreht(`${g.art}/${stufeVon(g)}/${Math.round(r)}/${zustand}`, 2 * Math.ceil(r * weit + 1), g.blick, () => teile(r)), x, y, hoehe);
}

// Ein Versteckter sieht aus wie eine Pflanze, atmet aber leise. Wer genau hinsieht, bemerkt den roten Schimmer.
export function maleTarnung(ctx, z, g, x, y, name) {
  const { b, h, teile } = alleBilder[name];
  maleFigur(ctx, figur(`tarnung/${name}`, b, h, teile), x, y, 2);
  const atmet = Math.sin((z.schritt + g.id * 13) / 22);
  if (atmet > 0.2) maleSchein(ctx, x, y, 14, 'rot', 0.3 * atmet);
}

// Rote Augen hat hier alles, was angreift.
export const augen = (x, ab, r) => [-1, 1].flatMap((s) => [kreis(x, s * ab, r + 0.8, 'rauch', 0, FLACH), kreis(x, s * ab, r, 'rot', 4, FLACH), kreis(x + 0.3, s * ab, r * 0.45, 'rot', 5, FLACH)]);

export const hut = (x, r, farbe, ton, tupfen = []) => [
  kreis(x, 0, r, farbe, Math.max(0, ton - 2)), kreis(x, 0, r - 1, farbe, ton, RUND),
  ...tupfen.map(([a, b, s]) => kreis(x + a * r, b * r, s * r, farbe, 5, FLACH)),
];
// Zwei Füße, die beim Laufen abwechselnd vorne sind
export const fuesse = (r, lauf, farbe, ton) => [-1, 1].map((s) => kreis((lauf ? (lauf === 1 ? s : -s) * 0.55 : 0) * r, s * r * 0.62, r * 0.34, farbe, ton));
// Zähe tragen Stacheln.
export const stacheln = (g, r, n = 7) => (stufeVon(g) === 'zaeh' ? imKreis(n, (c, s, i, w) => horn(w, r * 0.85, r * 1.3, r * 0.2, 0.15, 'metall', 3, 4), 0.45) : []);

// Rote Warnfläche: Kreisausschnitt nach vorn, radius in der Welt, halb ist der halbe Winkel
export function maleFaecher(ctx, g, x, y, radius, halb, jetzt) {
  const r = radius / PIXEL;
  const f = gedreht(`biom2faecher/${Math.round(r)}/${halb}`, 2 * Math.ceil(r + 1), g.blick, () => {
    const punkte = [[0, 0]];
    for (let i = 0; i <= 14; i++) { const w = -halb + (i / 14) * 2 * halb; punkte.push([Math.cos(w) * r, Math.sin(w) * r]); }
    return [{ form: 'vieleck', punkte, farbe: 'rot', ton: 3, flach: true }, { form: 'vieleck', punkte: punkte.map(([a, b], i) => (i ? [a * 0.93, b * 0.93] : [2, 0])), farbe: 'rot', ton: 2, flach: true }];
  }, false);
  ctx.globalAlpha = jetzt ? 0.85 : 0.4;
  maleFigur(ctx, f, x, y);
  ctx.globalAlpha = 1;
}

// Rote Pfeile am Boden bis zur Entfernung weit
export function maleBahn(ctx, z, g, x, y, weit) {
  const pfeil = gedreht('biom2pfeil', 18, g.blick, () => [-5, 5].map((b) => ({ form: 'linie', x: -3, y: b, x2: 2, y2: 0, dick: 2.4, farbe: 'rot', ton: 4, flach: true })), false);
  const nr = Math.floor(z.schritt / 4) % 4;
  for (let d = g.radius + 14, i = 0; d <= weit; d += 26, i++) {
    ctx.globalAlpha = i % 4 === nr ? 0.95 : 0.45;
    maleFigur(ctx, pfeil, x + g.blick.x * d, y + g.blick.y * d);
  }
  ctx.globalAlpha = 1;
}
