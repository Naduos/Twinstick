// Unter einem Drittel der Leben platzt er immer wieder auf, und Parasiten jagen die Spieler.
import { lebende, neuerGegner, verletze } from '../kern/schaden.js';
import { zufall, zufallGanz } from '../kern/zufall.js';
import { innen } from './arena.js';
import { lebt, ton } from './hilfen.js';
import { PARASITEN } from './zahlen.js';
import { PARASIT, abstand, drehe, mische, richtung } from './zustand.js';

const SICHTBAR = ['schlaege', 'schwanz', 'zunge'];
export const parasiten = (z) => z.gegner.filter((g) => g.art === PARASIT && !g.tot);
export const wundstelle = (b) => mische(b.loch, b.kopf, 0.36);

function platze(z, b) {
  const ort = wundstelle(b);
  ton(z, 'platzt', ort);
  b.spritzer.push({ x: ort.x, y: ort.y, ab: z.schritt, gross: true });
  for (const s of lebende(z.spieler)) {
    const n = zufallGanz(z.zufall, PARASITEN.von, PARASITEN.bis), r = richtung(ort, s);
    for (let i = 0; i < n; i++) {
      const quer = ((i + 0.5) / n - 0.5) * 4 + (zufall(z.zufall) - 0.5) * 0.5, x = r.x - r.y * quer, y = r.y + r.x * quer, l = Math.sqrt(x * x + y * y);
      neuerGegner(z, {
        art: PARASIT, x: ort.x + (x / l) * 40, y: ort.y + (y / l) * 40, radius: PARASITEN.radius, leben: PARASITEN.leben,
        blick: { x: x / l, y: y / l }, ziel: s.id, ab: z.schritt, anteil: 0.2, heilungschance: 1 / 60,
      });
    }
  }
}

export function rechneParasiten(z, b) {
  if (b.wunde !== null && (!b.kopf || !SICHTBAR.includes(b.zustand))) b.wunde = null;
  if (b.phase === 3 && b.kopf && SICHTBAR.includes(b.zustand)) {
    if (b.wunde === null && z.schritt >= b.parasitenAb) { b.wunde = z.schritt; ton(z, 'schwillt', b.kopf); }
    if (b.wunde !== null && z.schritt - b.wunde >= PARASITEN.schwillt) { platze(z, b); b.wunde = null; b.parasitenAb = z.schritt + PARASITEN.alle - PARASITEN.schwillt; }
  }
  for (const g of parasiten(z)) {
    const s = lebt(z, g.ziel) ?? lebende(z.spieler)[0], jung = z.schritt - g.ab < 14;
    if (s) g.blick = drehe(g.blick, richtung(g, s, g.blick), PARASITEN.lenkt);
    const tempo = PARASITEN.tempo * (jung ? 1.7 : 1);
    g.x += g.blick.x * tempo; g.y += g.blick.y * tempo;
    const opfer = lebende(z.spieler).find((o) => abstand(o, g) < o.radius + g.radius - 4);
    if (opfer) verletze(z, opfer, PARASITEN.schaden, g.id);
    if (!opfer && innen(g, -6) && z.schritt - g.ab < PARASITEN.lebt) continue;
    g.tot = true;                              // zerplatzt am Spieler, an der Wand oder von selbst
    b.spritzer.push({ x: g.x, y: g.y, ab: z.schritt });
    ton(z, 'klatsch', g);
  }
}
export function raeumeParasiten(z, b) {
  for (const g of parasiten(z)) { g.tot = true; b.spritzer.push({ x: g.x, y: g.y, ab: z.schritt }); }
}
