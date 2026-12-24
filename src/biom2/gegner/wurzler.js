// Wurzler: gräbt sich ein, wandert unter der Erde zum Spieler und bricht unter ihm hervor. Vorher bebt der Boden.
// Unter der Erde kann ihm nichts etwas anhaben, danach ist er eine Weile leicht zu treffen.
import { bewegeKreis } from '../../kern/kollision.js';
import { verletze } from '../../kern/schaden.js';
import { figur, gedreht, maleFigur, maleSchein } from '../../kern/pixel/bilder.js';
import { maleWarnkreis } from '../../kern/pixel/explosion.js';
import { fahre, jage, wechsle } from '../../kern/gegner/verhalten.js';
import { abstand, richtung, wegZumSpieler } from '../../kern/gegner/wegsuche.js';
import { melde } from '../../kern/systeme.js';
import { FLACH, RUND, horn, imKreis, kreis, vieleck } from '../formteile.js';
import { art } from './art.js';
import { augen, maleKoerper, schrittbild, stacheln, tonVon } from './bild.js';

const AB = 460;                                      // ab hier gräbt er sich ein
const GRAEBT = 30, BEBT = 42, OBEN = 100, HOECHSTENS = 260;           // Schritte
const UNTEN_TEMPO = 330, KLEIN = 12;                 // unter der Erde ist er schmal und passt überall durch
export const AUSBRUCH = 64;                          // Radius

const unten = (g) => g.zustand === 'unten' || g.zustand === 'bebt';

const teile = (g, r, lauf, tief, wild) => {
  const ton = tonVon(g, 2), R = r * (1 - tief * 0.35);
  return [
    ...(tief ? imKreis(11, (c, s, i) => kreis(c * r * 1.05, s * r * 1.05, r * (0.22 + (i % 3) * 0.05), 'kiste', i % 2)) : []),
    ...imKreis(7, (c, s, i, w) => horn(w, R * 0.6, R * (wild ? 1.55 : 1.35), r * 0.25, (lauf ? ((i + lauf) % 2 ? 0.7 : 0.1) : wild ? 0.2 : 0.45), 'kiste', ton, 7), 0.3),
    ...stacheln(g, r * 0.85), kreis(0, 0, R * 0.76, 'kiste', Math.max(0, ton - 1), { rost: 0.6 }), kreis(0, 0, R * 0.66, 'kiste', ton, { rund: true, rost: 0.6 }),
    ...[-0.3, 0.05, 0.36].map((y) => kreis(-R * 0.25, y * R, r * 0.07, 'kiste', 0, FLACH)), kreis(-R * 0.35, -R * 0.38, r * 0.24, 'gruen', 2, RUND), kreis(-R * 0.15, R * 0.42, r * 0.17, 'gruen', 3, RUND), kreis(-R * 0.5, R * 0.18, r * 0.13, 'mint', 4, FLACH),
    kreis(R * 0.42, 0, r * 0.24, 'rauch', 0, FLACH), ...[-1, 1].map((s) => vieleck([[R * 0.36, s * r * 0.2], [R * 0.56, s * r * 0.17], [R * 0.44, 0]], 'metall', 5, FLACH)), ...augen(R * 0.2, r * 0.34, Math.max(0.9, r * 0.13)),
  ];
};

art({
  name: 'wurzler', tarnung: 'farn',
  neu(z, g) { g.voll = g.radius; },
  handle(z, g, lage) {
    if (unten(g)) g.schonBis = z.schritt + 2;
    if (g.zustand === 'jagen') {
      if (lage.weit < AB) { wechsle(z, g, 'graebt', GRAEBT); melde(z, 'geraeusch', { name: 'graben', x: g.x, y: g.y }); } else jage(z, g, lage);
    } else if (g.zustand === 'graebt') {
      if (z.schritt >= g.bis) { g.radius = KLEIN; wechsle(z, g, 'unten', HOECHSTENS); }
    } else if (g.zustand === 'unten') {
      if (lage.weit < 16 || (z.schritt >= g.bis && lage.weit < 500)) { wechsle(z, g, 'bebt', BEBT); melde(z, 'geraeusch', { name: 'beben', x: g.x, y: g.y }); return; }
      g.blick = lage.frei ? richtung(g, lage.ziel) : wegZumSpieler(z, g) ?? richtung(g, lage.ziel);
      fahre(z, g, g.blick, Math.min(UNTEN_TEMPO, lage.weit * 60));
    } else if (g.zustand === 'bebt') {
      if (z.schritt < g.bis) return;
      g.radius = g.voll;
      bewegeKreis(z, g, 0, 0);                       // falls es hier eng ist
      for (const s of lage.spieler) if (abstand(g, s) < AUSBRUCH + s.radius * 0.6) verletze(z, s, g.schaden, g.id);
      melde(z, 'geraeusch', { name: 'ausbruch', x: g.x, y: g.y });
      wechsle(z, g, 'oben', OBEN);
    } else if (z.schritt >= g.bis) wechsle(z, g, 'jagen');
    else g.blick = richtung(g, lage.ziel);
  },
  warne(ctx, z, g, x, y) { if (g.zustand === 'bebt') { maleSchein(ctx, x, y, 26, 'rot', 0.5); maleWarnkreis(ctx, x, y, AUSBRUCH); } },
  male(ctx, z, g, x, y) {
    if (unten(g)) {                                  // nur ein wandernder Erdhügel mit Rissen dahinter
      const bebt = g.zustand === 'bebt', n = Math.floor(z.schritt / 4) % 3, dx = bebt ? ((z.schritt >> 1) % 2) * 6 - 3 : 0;
      if (!bebt) for (let i = 1; i < 5; i++) { ctx.globalAlpha = 0.8 - i * 0.16; maleFigur(ctx, figur(`erdkrume/${(n + i) % 3}`, 16, 16, () => [kreis(0, 0, 4.6 - ((n + i) % 3) * 0.7, 'kiste', 1), kreis(-1, -1, 2, 'kiste', 2, RUND)]), x - g.blick.x * i * 17, y - g.blick.y * i * 17); }
      ctx.globalAlpha = 1;
      maleFigur(ctx, gedreht(`erdhuegel/${n}/${bebt}`, 40, g.blick, () => [
        ...imKreis(9, (c, s, i) => kreis(c * (bebt ? 14 : 9), s * (bebt ? 14 : 9), 3 + ((i + n) % 3), 'kiste', (i + n) % 2)), kreis(0, 0, bebt ? 11 : 8, 'kiste', 1, { rost: 0.8 }), kreis(0, 0, bebt ? 8 : 6, 'kiste', 2, { rund: true, rost: 0.8 }),
        ...(bebt ? imKreis(4, (c, s) => ({ form: 'linie', x: 0, y: 0, x2: c * 9, y2: s * 9, dick: 1.6, farbe: 'rot', ton: 3, flach: true }), 0.4) : []),
      ]), x + dx, y, 1);
      return;
    }
    const tief = g.zustand === 'graebt' ? Math.ceil((1 - (g.bis - z.schritt) / GRAEBT) * 3) / 3 : 0, wild = g.zustand === 'oben' && g.bis - z.schritt > OBEN - 16, lauf = schrittbild(z, g);
    if (wild) maleSchein(ctx, x, y, 34, 'orange', 0.4);
    maleKoerper(ctx, g, x, y, `${tief}/${wild}/${lauf}`, (r) => teile(g, r, lauf, tief, wild), { weit: 1.8 });
  },
});
