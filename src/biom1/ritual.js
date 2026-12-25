// Kultkammern: Die Kultisten opfern auf dem Altar einen Roboter. Das Ritual beginnt, sobald ein Spieler die Kammer betritt.
// Je mehr Kultisten leben, desto schneller läuft es: mit fünf 20 Sekunden, mit einem 100. Sind alle besiegt, ist es vorbei.
// Sonst steht der geopferte Roboter als starker Gegner wieder auf.
//   z.biom1.rituale: { raum, x, y, radius, wer: [ids der Kultisten], stand: 0 bis 1, zustand: 'wartet' | 'laeuft' | 'gestoppt' | 'fertig' }
import { imGebiet } from '../kern/gebiete.js';
import { bebe } from '../kern/kamera.js';
import { imWeg } from '../kern/kollision.js';
import { ellipse } from '../kern/formen.js';
import { PIXEL, maleSchein } from '../kern/pixel/bilder.js';
import { lebende } from '../kern/schaden.js';
import { melde } from '../kern/systeme.js';
import { maleZeichen, schlageEin } from './gegner/magie.js';
import { punkt } from './gegner/bild.js';
import { imBild } from './zustand.js';

const KULTIST = 'biom1-kultist', ERWECKTER = 'biom1-erweckter';
const PRO_SCHRITT = 1 / 6000;          // so viel schafft ein Kultist in einem Schritt
const AM_ALTAR = 260, PLATZ = 36;
const RUNDUM = ellipse(0, 0, 1, 1, 4);

const altarVon = (z, r) => z.einrichtung.find((d) => d.art === 'biom1-altar' && imGebiet(r, d));

// Läuft, wenn ein Level beginnt und alle Gegner stehen
export function beginneRituale(z) {
  z.biom1.rituale = [];
  for (const r of z.welt.raeume.filter((o) => o.art === 'kult')) {
    const altar = altarVon(z, r);
    if (!altar) continue;
    const wer = z.gegner.filter((g) => g.art === KULTIST && (g.x - altar.x) ** 2 + (g.y - altar.y) ** 2 < AM_ALTAR ** 2);
    if (!wer.length) continue;
    for (const g of wer) g.altar = { x: altar.x, y: altar.y };
    z.biom1.rituale.push({ raum: r.id, x: altar.x, y: altar.y, radius: altar.radius, wer: wer.map((g) => g.id), stand: 0, zustand: 'wartet' });
  }
}

// Ein freier Platz neben dem Altar, zu den Spielern hin
function neben(z, r) {
  const da = lebende(z.spieler)[0] ?? r, stellen = RUNDUM.map((p) => ({ x: r.x + p.x * (r.radius + PLATZ + 8), y: r.y + p.y * (r.radius + PLATZ + 8) }));
  const frei = stellen.filter((p) => !imWeg(z, p.x, p.y, PLATZ)), weit = (p) => (p.x - da.x) ** 2 + (p.y - da.y) ** 2;
  return (frei.length ? frei : stellen).reduce((a, b) => (weit(b) < weit(a) ? b : a));
}

function erwecke(z, r) {
  schlageEin(z, r.x, r.y, 190);
  bebe(z, 9, 40);
  melde(z, 'geraeusch', { name: 'biom1-erwachen', x: r.x, y: r.y });
  const p = neben(z, r);
  melde(z, 'stelleGegnerAuf', { ...p, art: ERWECKTER, staerke: 'zaeh' });
  z.gegner.at(-1).wach = true;
}

export function rechneRituale(z) {
  for (const r of z.biom1.rituale) {
    if (r.zustand !== 'wartet' && r.zustand !== 'laeuft') continue;
    const da = z.gegner.filter((g) => !g.tot && r.wer.includes(g.id));
    if (!da.length) {
      if (r.zustand === 'laeuft') melde(z, 'geraeusch', { name: 'biom1-ritualende', x: r.x, y: r.y });
      r.zustand = 'gestoppt';
      continue;
    }
    if (r.zustand === 'wartet') {
      const raum = z.welt.raeume.find((o) => o.id === r.raum);
      if (!lebende(z.spieler).some((s) => imGebiet(raum, s))) continue;
      r.zustand = 'laeuft';
      da.forEach((g, i) => { g.wach = true; g.bis = z.schritt + 40 + i * 45; });      // sie zaubern nacheinander
      melde(z, 'geraeusch', { name: 'biom1-ritual', x: r.x, y: r.y });
    }
    const vorher = r.stand;
    r.stand = Math.min(1, r.stand + da.length * PRO_SCHRITT);
    if (Math.floor(r.stand * 10) > Math.floor(vorher * 10)) melde(z, 'geraeusch', { name: 'biom1-puls', x: r.x, y: r.y });
    if (r.stand < 1) continue;
    r.zustand = 'fertig';
    for (const g of da) g.altar = null;
    erwecke(z, r);
  }
}

// Liegt der Roboter noch auf dem Altar? Nach dem Ritual ist er weg.
export const liegtNoch = (z, altar) => !z.biom1.rituale.some((r) => r.zustand === 'fertig' && r.x === altar.x && r.y === altar.y);

// Zuckende Fäden von jedem Kultisten zum Altar. Der Ring um den Altar füllt sich, dazu leuchtet er immer heller.
export function maleRituale(ctx, z, bild) {
  for (const r of z.biom1.rituale) {
    if (r.zustand !== 'laeuft' || !imBild(bild, r, 300)) continue;
    const puls = 0.5 + 0.5 * Math.sin((z.schritt * (1 + r.stand * 3)) / 14);
    ctx.globalAlpha = 0.25 + 0.75 * r.stand;
    maleZeichen(ctx, r.x, r.y, r.radius + 24);
    ctx.globalAlpha = 1;
    maleSchein(ctx, r.x, r.y, Math.round(30 + 60 * r.stand), 'pink', (0.15 + 0.6 * r.stand) * (0.6 + 0.4 * puls));
    for (let w = 0; w < r.stand * 2 * Math.PI; w += 0.03) for (const d of [0, PIXEL]) punkt(ctx, r.x + Math.sin(w) * (r.radius + 32 + d), r.y - Math.cos(w) * (r.radius + 32 + d), 'pink', d ? 4 : 5);
    for (const g of z.gegner) {
      if (g.tot || !r.wer.includes(g.id)) continue;
      const dx = r.x - g.x, dy = r.y - g.y, l = Math.sqrt(dx * dx + dy * dy) || 1;
      for (let d = 46; d < l - 20; d += PIXEL) {
        const q = Math.sin(d / 9 - z.schritt / 4 + g.id) * 5;
        if ((d + z.schritt * 3) % 26 < 17) punkt(ctx, g.x + (dx * d - dy * q) / l, g.y + (dy * d + dx * q) / l, 'pink', d % 8 < 4 ? 5 : 4, 1, 2);
      }
    }
  }
}
