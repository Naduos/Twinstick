// Notfallkern: überlebt einmal pro Station (Level oder Arena) einen tödlichen Treffer.
// v.station: dort hat er zuletzt ausgelöst, v.am: in diesem Schritt
import { verbesserung } from '../../kern/verbesserungen.js';
import { figurAus, maleFigur, maleSchein } from '../../kern/pixel/bilder.js';
import { REIHEN, raster } from '../../kern/pixel/farben.js';

export const LEBEN = 25, SCHUTZ = 120;       // so viele Leben bleiben, so viele Schritte ist man unverwundbar
const WELLE = 30;                            // Schritte, die man den Lichtring sieht

verbesserung('notfallkern', {
  name: 'Notfallkern', farbe: 'gelb',
  text: 'Einmal pro Level überlebst du einen tödlichen Treffer mit 25 Leben und bist 2 Sekunden unverwundbar.',
  bild: () => [
    { form: 'kreis', r: 11, farbe: 'metall', ton: 1 },
    { form: 'ring', r: 9.5, dick: 2, farbe: 'metall', ton: 3 },
    { form: 'kasten', y: -10, b: 5, h: 3, farbe: 'metall', ton: 4 },
    { form: 'kasten', y: 10, b: 5, h: 3, farbe: 'metall', ton: 4 },
    { form: 'kreis', r: 6.5, farbe: 'gelb', ton: 2, flach: true },
    { form: 'vieleck', punkte: [[1.5, -6], [-4, 1], [-0.5, 1], [-1.5, 6], [4, -1], [0.5, -1]], farbe: 'gelb', ton: 5, flach: true },
  ],
  einstecken(z, s, v, menge) {
    if (v.station === z.run.nummer || menge < s.leben + (s.schild?.rest ?? 0)) return menge;
    v.station = z.run.nummer;
    v.am = z.schritt;
    s.leben = Math.min(LEBEN, s.maxLeben);
    s.schonBis = z.schritt + SCHUTZ;
    return 0;
  },
  // Jeden Schritt neu, denn wer selbst trifft, verliert sonst den langen Schutz.
  schritt(z, s, v) {
    if (v.am !== undefined && z.schritt < v.am + SCHUTZ) s.schonBis = Math.max(s.schonBis, v.am + SCHUTZ);
  },
});

function ring(r) {
  const g = 2 * r + 2, farben = [];
  for (let i = 0; i < g * g; i++) {
    const px = i % g, py = Math.floor(i / g), d = Math.hypot(px + 0.5 - g / 2, py + 0.5 - g / 2);
    farben.push(d > r || d < r - 4 ? null : d > r - 2 ? REIHEN.gelb[5] : raster(px, py) < 0.5 ? REIHEN.gelb[4] : null);
  }
  return { b: g, h: g, farben };
}

export function maleNotfall(ctx, z, bild) {
  for (const s of z.spieler) {
    const v = s.verbesserungen.find((k) => k.sorte === 'notfallkern'), alter = v?.am === undefined ? SCHUTZ : z.schritt - v.am;
    if (s.tot || alter >= SCHUTZ) continue;
    const { x, y } = bild.pos(s);
    maleSchein(ctx, x, y, 24, 'gelb', 0.6 * (1 - alter / SCHUTZ));
    if (alter >= WELLE) continue;
    const r = 8 + Math.floor(alter / 2) * 3;
    ctx.globalAlpha = 1 - alter / WELLE;
    maleFigur(ctx, figurAus(`notfallring/${r}`, () => ring(r)), x, y);
    ctx.globalAlpha = 1;
  }
}
