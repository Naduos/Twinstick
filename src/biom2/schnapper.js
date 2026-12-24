// Schnappende Pflanzen. Kommt jemand nah heran, richten sie sich auf und schnappen dorthin, wo er gerade war.
// Die rote Fläche am Boden zeigt vorher, wo es weh tut. Sie greifen nur Spieler an und gehen nicht kaputt.
// z.schnapper = [{ x, y, zustand: 'lauert' | 'zielt' | 'beisst' | 'ruht', ab, zx, zy, rx, ry }]   (zx, zy) Ziel, (rx, ry) Richtung
import { SICHT_B, SICHT_H } from '../kern/werte.js';
import { lebende, verletze } from '../kern/schaden.js';
import { melde } from '../kern/systeme.js';
import { REIHEN, raster } from '../kern/pixel/farben.js';
import { PIXEL, figur, figurAus, gedreht, maleFigur, maleSchein } from '../kern/pixel/bilder.js';
import { maleWarnkreis } from '../kern/pixel/explosion.js';

export const SCHADEN = 15, REICHWEITE = 165, BISS = 50;             // BISS: Radius des Kreises
export const WARNUNG = 36, BEISST = 12, PAUSE = 120;                // Schritte
const ARM = 112;                                     // weiter reicht der Kopf nicht

const abstand = (a, b) => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);

export function stelleSchnapperAuf(z) {
  z.schnapper = z.einrichtung.filter((d) => d.art === 'schnapper').map(({ x, y }) => ({ x, y, altX: x, altY: y, zustand: 'lauert', ab: 0, zx: x, zy: y, rx: 0, ry: 1 }));
}

function wechsle(z, p, zustand) { p.zustand = zustand; p.ab = z.schritt; }

export function rechneSchnapper(z) {
  const alle = lebende(z.spieler);
  for (const p of z.schnapper) {
    const seit = z.schritt - p.ab;
    if (p.zustand === 'lauert') {
      let ziel = null;
      for (const o of alle) if (abstand(p, o) < REICHWEITE && (!ziel || abstand(p, o) < abstand(p, ziel))) ziel = o;
      if (!ziel) continue;
      const d = abstand(p, ziel) || 1, weit = Math.min(ARM, d);
      p.rx = (ziel.x - p.x) / d; p.ry = (ziel.y - p.y) / d;
      p.zx = p.x + p.rx * weit; p.zy = p.y + p.ry * weit;
      wechsle(z, p, 'zielt');
      melde(z, 'geraeusch', { name: 'schnapperZielt', x: p.x, y: p.y });
    } else if (p.zustand === 'zielt' && seit >= WARNUNG) {
      for (const o of alle) if (abstand({ x: p.zx, y: p.zy }, o) < BISS + o.radius * 0.6) verletze(z, o, SCHADEN);
      wechsle(z, p, 'beisst');
      melde(z, 'geraeusch', { name: 'schnapperBeisst', x: p.zx, y: p.zy });
    } else if (p.zustand === 'beisst' && seit >= BEISST) wechsle(z, p, 'ruht');
    else if (p.zustand === 'ruht' && seit >= PAUSE) wechsle(z, p, 'lauert');
  }
}

// Kopf nach rechts: zwei Kieferhälften mit Zähnen, auf ist der Winkel dazwischen von 0 bis 1
const kopf = (auf) => {
  const kiefer = (s) => {
    const w = s * auf * 0.75, c = Math.cos(w), n = Math.sin(w), p = (x, y) => [x * c - y * n - 4, x * n + y * c];
    return [
      { form: 'vieleck', punkte: [p(-3, 0), p(0, s * 9), p(9, s * 10.5), p(17, s * 6), p(20, 0)], farbe: 'pink', ton: 2 },
      { form: 'vieleck', punkte: [p(1, s * 0.6), p(4, s * 4.6), p(11, s * 5), p(17, s * 0.6)], farbe: 'pink', ton: auf > 0.2 ? 1 : 3, flach: true },
      ...[5, 9.5, 14].map((x) => ({ form: 'vieleck', punkte: [p(x - 1.7, s * 0.8), p(x + 1.7, s * 0.8), p(x, -s * 3.2)], farbe: 'metall', ton: 5, flach: true })),
      { form: 'kreis', x: p(7, s * 7.4)[0], y: p(7, s * 7.4)[1], r: 1.4, farbe: 'mint', ton: 5, flach: true },
    ];
  };
  return [{ form: 'kreis', x: -6, y: 0, r: 5, farbe: 'gruen', ton: 2 }, ...kiefer(-1), ...kiefer(1)];
};
const GLIED = () => [{ form: 'kreis', r: 3.4, farbe: 'gruen', ton: 2 }];

const imBild = (o, bild) => o.x > bild.links - 200 && o.x < bild.links + SICHT_B + 200 && o.y > bild.oben - 200 && o.y < bild.oben + SICHT_H + 200;

// Rote Fläche: Sie füllt sich von innen, ist sie voll, schnappt die Pflanze zu.
const STUFEN = 6;
const flaeche = (n) => figurAus(`bissflaeche/${n}`, () => {
  const r = Math.round(BISS / PIXEL), g = 2 * r + 2, farben = Array.from({ length: g * g }, (_, i) => {
    const px = i % g, py = Math.floor(i / g), d = Math.hypot(px + 0.5 - g / 2, py + 0.5 - g / 2);
    return d > r ? null : d < (r * n) / STUFEN ? REIHEN.rot[3] : raster(px, py) < 0.7 ? REIHEN.rot[2] : REIHEN.rot[1];
  });
  return { b: g, h: g, farben };
});

export function maleBisswarnung(ctx, z, bild) {
  for (const p of z.schnapper) {
    if (p.zustand !== 'zielt' || !imBild(p, bild)) continue;
    ctx.globalAlpha = 0.6;
    maleFigur(ctx, flaeche(Math.min(STUFEN, Math.floor(((z.schritt - p.ab) / WARNUNG) * (STUFEN + 1)))), p.zx, p.zy);
    ctx.globalAlpha = 1;
    maleWarnkreis(ctx, p.zx, p.zy, BISS);
  }
}

export function maleSchnapper(ctx, z, bild) {
  for (const p of z.schnapper) {
    if (!imBild(p, bild)) continue;
    const seit = z.schritt - p.ab, weit = abstand(p, { x: p.zx, y: p.zy });
    let vor = 0, auf = 0.12 + 0.06 * Math.sin(z.schritt / 22 + p.x);
    if (p.zustand === 'zielt') { const t = seit / WARNUNG; vor = -14 * t; auf = 0.3 + 0.7 * t; }
    if (p.zustand === 'beisst') { vor = weit * Math.min(1, seit / 3); auf = seit < 3 ? 1 : 0; }
    if (p.zustand === 'ruht') { vor = weit * Math.max(0, 1 - seit / 25); auf = 0; }
    const zittern = p.zustand === 'zielt' ? ((z.schritt >> 1) % 2) * PIXEL : 0, x = p.x + p.rx * vor + zittern, y = p.y + p.ry * vor;
    if (vor > 20) for (let n = 0; n < vor - 14; n += 13) maleFigur(ctx, figur('schnapperglied', 9, 9, GLIED), p.x + p.rx * n, p.y + p.ry * n, 3);
    maleSchein(ctx, x, y, 22, 'pink', p.zustand === 'zielt' ? 0.55 : 0.2);
    const n = Math.round(auf * 6) / 6;
    maleFigur(ctx, gedreht(`schnapperkopf/${n}`, 56, { x: p.rx, y: p.ry }, () => kopf(n)), x, y, 4);
  }
}
