// Einfacher Startbildschirm und "Run verloren". Ein richtiges Startmenü und ein
// richtiger Endscreen kommen in einer späteren Phase.
import { system } from './systeme.js';
import { SICHT_B, SICHT_H } from './werte.js';
import { VERLOREN_AB } from './lauf.js';
import { SPIELERREIHE, UMRISS } from './pixel/farben.js';
import { maleText } from './pixel/schrift.js';

const MITTE = SICHT_B / 2;

function dunkel(ctx, wieviel) {
  ctx.globalAlpha = wieviel;
  ctx.fillStyle = UMRISS;
  ctx.fillRect(0, 0, SICHT_B, SICHT_H);
  ctx.globalAlpha = 1;
}

function startbild(ctx, z) {
  dunkel(ctx, 0.6);
  maleText(ctx, 'TWINSTICK', MITTE, 150, 'mint', 5);
  SPIELERREIHE.forEach((reihe, i) => {
    const x = MITTE + (i ? 300 : -300), dabei = z.spieler.some((s) => s.platz === i);
    maleText(ctx, `Spieler ${i + 1}`, x, 480, reihe, 2);
    maleText(ctx, dabei ? 'Dabei' : 'A oder Leertaste', x, 530, dabei ? 'mint' : 'metall', 2);
  });
  if (z.spieler.length) maleText(ctx, 'Start oder Enter: Run beginnen', MITTE, 620, 'gelb', 2);
}

function verlorenbild(ctx, z) {
  const da = Math.min(1, Math.max(0, (z.still - VERLOREN_AB / 2) / (VERLOREN_AB / 2)));
  dunkel(ctx, 0.75 * da);
  if (da < 1) return;
  maleText(ctx, 'Run verloren', MITTE, 300, 'rot', 5);
  maleText(ctx, 'A oder Leertaste: neuer Run', MITTE, 420, 'metall', 2);
}

system({
  name: 'bildschirme',
  zeichnen: [{
    ebene: 95, fest: true,
    male(ctx, z) {
      if (z.phase === 'start') startbild(ctx, z);
      if (z.phase === 'verloren') verlorenbild(ctx, z);
    },
  }],
});
