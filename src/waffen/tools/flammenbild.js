// Das Feuer aus dem Flammenwerfer: viele kleine Flammen, die vorn herausfliegen, größer werden und zu Rauch vergehen.
// Nur fürs Bild, wen es trifft, steht in flammenwerfer.js. Mit Frost sind blaue Flammen dabei, mit Kettenblitz violette Funken.
import { inWand } from '../../kern/kollision.js';
import { PIXEL, maleSchein } from '../../kern/pixel/bilder.js';
import { raster } from '../../kern/pixel/farben.js';
import { maleSchicht, neuesTeil, neueSchicht, zahlen, zwischen, zz } from '../../kern/pixel/schicht.js';
import { flammenweite } from './flammenwerfer.js';
import { SCHULTERN, schultermuendung } from './schulter.js';

const PRO_SCHRITT = 11, BREMSE = 0.92;
const HALB = 0.4;                     // halbe Breite des Kegels in Bogenmaß, etwas schmaler als die Treffer, weil die Flammen dick sind
const LAENGE = 0.86;                  // die Mitte der letzten Flamme, danach kommt noch ihre Dicke
const F = { feuer: zahlen('feuer'), blau: zahlen('blau'), violett: zahlen('violett'), rauch: zahlen('rauch') };

function speie(s, z, sp, slot, f) {
  const m = schultermuendung(sp, slot), weit = (flammenweite(z, f) * LAENGE) / PIXEL;
  for (let i = 0; i < PRO_SCHRITT; i++) {
    const w = zwischen(-HALB, HALB), c = Math.cos(w), si = Math.sin(w), dauer = Math.round(zwischen(18, 26));
    const x = sp.ziel.x * c - sp.ziel.y * si, y = sp.ziel.x * si + sp.ziel.y * c;
    const tempo = (weit * zwischen(0.75, 1) * (1 - BREMSE)) / (1 - BREMSE ** dauer), bunt = zz();
    neuesTeil(s, {
      x: m.x / PIXEL, y: m.y / PIXEL, vx: x * tempo, vy: y * tempo, dauer, dick: zwischen(4, 7.5),
      farbe: f.wirkung.frost && bunt < 0.22 ? 'blau' : f.wirkung.blitz && bunt > 0.9 ? 'violett' : 'feuer',
    });
  }
}

function bewege(s, z) {
  for (const p of s.teile) {
    p.alter++;
    const x = p.x + p.vx, y = p.y + p.vy;
    if (inWand(z, x * PIXEL, y * PIXEL, 2)) { p.vx = p.vy = 0; p.alter += 2; } else { p.x = x; p.y = y; }
    p.vx *= BREMSE; p.vy *= BREMSE;
  }
  s.teile = s.teile.filter((p) => p.alter < p.dauer);
}

function malePunkte(s, setze) {
  for (const p of s.teile) {
    const t = p.alter / p.dauer, r = p.farbe === 'violett' ? 1 : p.dick * (0.25 + 0.75 * Math.min(1, t * 1.7)) * (t > 0.8 ? 1 - (t - 0.8) * 2.5 : 1);
    const cx = Math.round(p.x), cy = Math.round(p.y), n = Math.ceil(r), reihe = t > 0.86 && p.farbe === 'feuer' ? F.rauch : F[p.farbe], dicht = t < 0.45 ? 1 : 1.3 - t * 1.05;
    for (let v = -n; v <= n; v++) {
      for (let u = -n; u <= n; u++) {
        const d = Math.hypot(u, v) / r;
        if (d > 1 || raster(cx + u, cy + v) > dicht) continue;
        const ton = 5.6 - t * 3.6 - d * 1.5 + (raster(cx + u, cy + v) - 0.5) * 0.8;
        setze(cx + u, cy + v, reihe[Math.max(1, Math.min(5, Math.floor(ton)))]);
      }
    }
  }
}

let schicht = null;

// Im Zeitstopp steht z.schritt, die Flammen sollen aber weiterfliegen. Darum zählt hier eine eigene Uhr mit, nur fürs Bild.
let gestanden = 0, zuletzt = 0;
function uhr(z) {
  const seit = z.zeitstopp?.seit ?? 0;
  gestanden += Math.max(0, seit - zuletzt);
  zuletzt = seit;
  return z.schritt + gestanden;
}

// In jedem Bild aufrufen, auch wenn nichts brennt, damit die letzten Flammen vergehen können.
export function maleFlammen(ctx, z, bild) {
  const schritt = uhr(z), an = z.spieler.flatMap((s) => (s.tot ? [] : SCHULTERN.filter((slot) => s.flammen?.[slot]).map((slot) => [s, slot, s.flammen[slot]])));
  schicht ??= neueSchicht();
  if (!an.length && !schicht.teile.length && schicht.gemalt.x1 < 0) return;
  for (const [s, , f] of an) {
    const weit = flammenweite(z, f), flackern = 0.8 + 0.2 * Math.sin(schritt * 0.9);
    for (const [k, r, hell] of [[0.25, 16, 0.5], [0.6, 34, 0.45], [0.9, 44, 0.3]]) maleSchein(ctx, s.x + s.ziel.x * weit * k, s.y + s.ziel.y * weit * k, r, 'feuer', hell * flackern);
  }
  maleSchicht(ctx, { welt: z.welt, schritt }, bild, schicht, (s) => {
    bewege(s, z);
    for (const [sp, slot, f] of an) speie(s, z, sp, slot, f);
  }, malePunkte);
}
