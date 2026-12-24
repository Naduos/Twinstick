// Einfacher Startbildschirm, Pause, "Run gewonnen" und "Run verloren". Nur zu sehen, wenn kein Bereich
// richtige Menüs anmeldet.
import { system } from './systeme.js';
import { SICHT_B, SICHT_H } from './werte.js';
import { ENDE_AB } from './lauf.js';
import { mitMenue } from './spiel.js';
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

function pausebild(ctx) {
  dunkel(ctx, 0.6);
  maleText(ctx, 'Pause', MITTE, 300, 'gelb', 5);
  maleText(ctx, 'Start oder Esc: weiter', MITTE, 420, 'metall', 2);
}

function endbild(ctx, z, text, reihe) {
  const da = Math.min(1, Math.max(0, (z.still - ENDE_AB / 2) / (ENDE_AB / 2)));
  dunkel(ctx, 0.75 * da);
  if (da < 1) return;
  maleText(ctx, text, MITTE, 300, reihe, 5);
  maleText(ctx, 'A oder Leertaste: neuer Run', MITTE, 420, 'metall', 2);
}

system({
  name: 'bildschirme',
  zeichnen: [{
    ebene: 95, fest: true,
    male(ctx, z) {
      if (mitMenue()) return;
      if (z.phase === 'start') startbild(ctx, z);
      if (z.phase === 'verloren') endbild(ctx, z, 'Run verloren', 'rot');
      if (z.phase === 'gewonnen') endbild(ctx, z, 'Run gewonnen', 'mint');
      if (z.pause?.taste) pausebild(ctx);
    },
  }],
});
