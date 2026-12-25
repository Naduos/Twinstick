// Der Sandwurm. Der Körper besteht aus einzelnen Panzerringen, die vom Kopf bis zum Loch übereinanderliegen.
import { UMRISS, streu, stufe } from '../../kern/pixel/farben.js';
import { PIXEL, maleFigur, maleSchein } from '../../kern/pixel/bilder.js';
import { AUFTRITT, LOCH, PARASITEN } from '../zahlen.js';
import { kampf } from '../zustand.js';
import { wundstelle } from '../parasiten.js';
import { F, FLACH, R, RUND, TAU, bild, blatt, kasten, kreis, lege, linie, rauschen, stempel, vieleck, winkelNr, zit } from './grundlage.js';
import { maleOpfer } from './mutterbild.js';

const RING = 17, DREHUNGEN = 64, DUNKEL = 5;

// Ein Ring, zeigt in Richtung n. r: halbe Breite, dunkel: 0 bis 5, so tief steckt er im Loch
function ring(n, r, dunkel, art) {
  const g = 2 * r + 30, w = (n / DREHUNGEN) * TAU, c = Math.cos(w), s = Math.sin(w);
  return bild(`ring/${n}/${r}/${dunkel}/${art}`, g, g, (f) => {
    for (const e of dunkel < 4 ? [-1, 1] : []) f.teil(40, [vieleck([[-5, -4], [r * 0.2 + 9, 0], [-5, 4]], F.knochen, dunkel > 1 ? 1 : 3)], -s * e * r * 0.97 - c * 3, c * e * r * 0.97 - s * 3, Math.atan2(c * e, -s * e) + e * 0.45);
    f.male((x, y) => {
      const a = x * c + y * s, v = (y * c - x * s) / r, u = a + 7 * v * v + 5;
      if (Math.abs(v) > 1.03 || u > RING || u < -14) return null;
      if (Math.abs(v) > 0.985) return UMRISS;
      const q = u / RING, platte = Math.abs(v) < 0.42, laengs = a + art * 40 + 99, quer = v * r + 99;
      let t = 1.5 + Math.sqrt(1 - v * v) * 1.7 - (-v * s * 0.6 + v * c * 0.8) * 1.7;
      t += q < 0.13 ? -2 : q < 0.3 ? -0.5 : q > 0.86 ? 0.9 : 0.1;
      t += (rauschen(laengs / 5, quer / 5, 401) - 0.5) * 1.1 - (streu(Math.floor(laengs), Math.floor(quer), 402) < 0.03 ? 1 : 0);
      if (Math.abs(Math.abs(v) - 0.42) < 1.1 / r) t -= 1.1;
      if (!platte) t += 0.7;
      return dunkel >= DUNKEL ? R.bau[stufe(0.6 + zit(x + 99, y + 99))] : R[platte ? 'wurm' : 'fleisch'][stufe(t - dunkel * 0.95 + zit(x + 99, y + 99) * 0.8)];
    });
  });
}

// Trichter aus Zahnringen. w: Blickrichtung, kipp: 1 = genau von vorn, kleiner = schräg
function maul(f, mx, my, r0, w, kipp) {
  const c = Math.cos(w), s = Math.sin(w);
  f.male((px, py) => {
    const i = px - mx, j = py - my;
    if (i * i + j * j > (r0 * 1.12) ** 2) return null;
    const a = (i * c + j * s) / kipp, e = j * c - i * s, t = Math.atan2(e, a), x = px + 200, y = py + 200;
    const r = Math.hypot(a, e) / r0 / (1 + 0.045 * Math.sin(t * 12) + 0.02 * Math.sin(t * 5 + 1));
    if (r > 1) return r < 1 + 1.4 / r0 ? UMRISS : null;
    if (r > 0.86) {
      const u = (r - 0.93) / 0.07, l = -(i * 0.6 + j * 0.8) / r0;
      return R.fleisch[stufe(3.4 + l * u * 1.6 + (1 - u * u) * 0.7 + (Math.sin(t * 48) > 0.55 ? -1 : 0) + zit(x, y) * 0.6)];
    }
    const tief = Math.log(0.86 / Math.max(r, 0.02)) / Math.log(1.36), nr = Math.floor(tief), u = tief - nr, n = 30 - nr * 2, stelle = (((t / TAU + 1) * n + nr * 0.5) % 1) - 0.5, hell = 1 - nr * 0.13;
    if (Math.abs(stelle) * 2 < 0.86 * (1 - u * 1.02) && nr < 7) return R.knochen[stufe((5 - u * 1.6 + (stelle > 0 ? -0.7 : 0.6)) * hell + zit(x, y) * 0.4)];
    return R.rot[stufe(Math.max(0, (u < 0.12 ? 2.6 : 1.7 - u) * hell - 0.1) + zit(x, y) * 0.5)];
  });
}
function kopfbild(n, r, kipp) {
  const w = (n / DREHUNGEN) * TAU, c = Math.cos(w), s = Math.sin(w), g = 2 * r + 60;
  return bild(`kopf/${n}/${r}/${kipp}`, g, g, (f) => {
    for (const e of [-1.05, -0.55, 0.55, 1.05, 0]) {
      const a = w + e * 1.25, lang = r * 0.36 + 12;
      f.teil(66, [vieleck([[-16, -11], [6, -9], [lang, 0], [6, 9], [-16, 11]], F.wurm, 3), linie(-10, 0, r * 0.3 + 6, 0, 1.2, F.wurm, 5, FLACH)], -c * 4 + Math.cos(a) * r * 0.86, -s * 4 + Math.sin(a) * r * 0.86, a);
    }
    maul(f, c * 5, s * 5, r, w, kipp);
  });
}

// Punkte alle RING Bildpunkte, vom Kopf aus gezählt. So wandern die Platten mit dem Kopf mit.
function ringe(punkte) {
  const weg = [];
  for (let i = 0; i < punkte.length - 1; i++) {
    const a = punkte[i - 1] ?? punkte[i], c = punkte[i], d = punkte[i + 1], e = punkte[i + 2] ?? d;
    for (let k = 0; k < 24; k++) {
      const t = k / 24, q = (n) => 0.5 * (2 * c[n] + (d[n] - a[n]) * t + (2 * a[n] - 5 * c[n] + 4 * d[n] - e[n]) * t * t + (3 * c[n] - a[n] - 3 * d[n] + e[n]) * t ** 3);
      weg.push({ x: q('x'), y: q('y') - q('hoch') * 0.6, hoch: Math.max(0, q('hoch')) });
    }
  }
  const letzter = punkte.at(-1);
  weg.push({ x: letzter.x, y: letzter.y - letzter.hoch * 0.6, hoch: letzter.hoch });
  weg.reverse();
  const aus = [{ ...weg[0], s: 0 }];
  let s = 0, naechster = RING * PIXEL;
  for (let i = 1; i < weg.length; i++) {
    const p = weg[i - 1], q = weg[i], l = Math.hypot(q.x - p.x, q.y - p.y);
    while (l > 0 && s + l >= naechster) {
      const t = (naechster - s) / l;
      aus.push({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t, hoch: p.hoch + (q.hoch - p.hoch) * t, s: naechster });
      naechster += RING * PIXEL;
    }
    s += l;
  }
  return aus.map((p, i) => {
    const vor = aus[i - 1] ?? p, nach = aus[i + 1] ?? p;
    return { ...p, bisLoch: s - p.s, r: { x: vor.x - nach.x || 0.01, y: vor.y - nach.y } };
  });
}
const breite = (b, hoch) => 2 * Math.round(((b.haelfte ? 44 : 37) + Math.min(5, hoch * 0.035)) / 2);

// Solange die Insektenmutter kämpft, entsteht in jedem Bild eine der häufigen Ansichten, damit beim Wurm nichts ruckelt.
const RUHIG = 38, SCHRAEG = 0.74;
const vorrat = { kopf: 0, ring: 0 };
export function legeVorratAn(_, z) {
  const b = kampf(z);
  if (!b || b.wurm || b.zustand === 'wartet') return;
  if (z.schritt % 3 === 0 && vorrat.kopf < DREHUNGEN) { kopfbild(vorrat.kopf++, RUHIG + 3, SCHRAEG); return; }
  const runde = Math.floor(vorrat.ring / DREHUNGEN), n = vorrat.ring % DREHUNGEN;
  if (runde >= 3 + DUNKEL - 1) return;
  vorrat.ring++;
  if (runde < 3) ring(n, RUHIG, 0, runde); else ring(n, RUHIG, runde - 2, 0);
}

const inDerLuft = (b) => b.durchlaessig || b.zustand === 'zieht' || (b.kopf?.hoch ?? 0) > 62;
function maleWurm(ctx, z, oben) {
  const b = kampf(z);
  if (!b?.wurm || (!b.koerper.length && !b.kopf) || inDerLuft(b) !== oben) return;
  const liste = b.koerper.length ? ringe(b.koerper) : [], imBoden = !b.kopf, zittert = b.zustand === 'stirbt' && z.schritt % 4 < 2 ? 3 : 0;
  const tiefe = (p) => { const weit = Math.min(p.bisLoch, imBoden ? p.s : Infinity) / PIXEL; return weit > 34 ? 0 : Math.min(DUNKEL, Math.floor((1 - weit / 34) * 6)); };
  const stuecke = liste.map((p, i) => ({ p, f: ring(winkelNr(p.r, DREHUNGEN), breite(b, p.hoch), tiefe(p), tiefe(p) ? 0 : i % 3) }));
  let kopf = null;
  if (b.kopf) {
    const k = b.kopf, kipp = b.haelfte ? 0.56 : k.hoch > 50 ? 0.86 : SCHRAEG;
    kopf = { x: k.x, y: k.y - k.hoch * 0.6, hoch: k.hoch, f: kopfbild(winkelNr(b.blick, DREHUNGEN), breite(b, k.hoch) + 3, kipp) };
  }
  // Erst alle Schatten auf ein Blatt, damit sie sich nicht gegenseitig verdunkeln
  const s = blatt('schatten'), faellt = (f, p) => stempel(s, f.schatten, p.x + 18 + p.hoch * 0.55, p.y + 24 + p.hoch * 1.1);
  for (const { p, f } of stuecke) if (tiefe(p) < 4) faellt(f, p);
  if (kopf) faellt(kopf.f, kopf);
  ctx.globalAlpha = 0.45; lege(ctx, s); ctx.globalAlpha = 1;
  const blitzt = kopf && z.schritt - (b.getroffenAm ?? -9) < 3 && b.zustand !== 'stirbt';
  for (const { p, f } of stuecke) maleFigur(ctx, f, p.x + zittert, p.y);
  if (b.zustand === 'stirbt') maleBeulen(ctx, z, b, stuecke);
  if (!kopf) return;
  maleFigur(ctx, kopf.f, kopf.x + zittert, kopf.y);
  if (b.wunde !== null) maleWunde(ctx, z, b);
  if (blitzt) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.28; maleFigur(ctx, kopf.f, kopf.x, kopf.y); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
}
export const maleUnten = (ctx, z) => maleWurm(ctx, z, false);
export const maleOben = (ctx, z) => maleWurm(ctx, z, true);

const beule = (r) => bild(`beule/${r}`, 2 * r + 8, 2 * r + 8, (f) => f.teil(2 * r + 6, [kreis(0, 0, r + 2, F.fleisch, 4), kreis(0, 0, r, 'gruen', 2), kreis(0, 0, r - 1, 'gruen', 3, RUND), kreis(-r * 0.3, -r * 0.35, r * 0.25, 'gruen', 5, FLACH)], 0, 0));
function maleWunde(ctx, z, b) {
  const t = Math.min(1, (z.schritt - b.wunde) / PARASITEN.schwillt), p = wundstelle(b), y = p.y - b.kopf.hoch * 0.3, r = 3 + Math.floor(t * 14 + (z.schritt % 8 < 4 ? 1 : 0));
  maleFigur(ctx, beule(r), p.x, y);
  maleSchein(ctx, p.x, y, 34, 'gruen', 0.3 + t * 0.4);
}
// Kurz bevor er platzt, schwillt er überall an.
function maleBeulen(ctx, z, b, stuecke) {
  const t = (z.schritt - b.seit - 58) / 75;
  if (t <= 0) return;
  stuecke.forEach(({ p }, i) => {
    const wann = streu(i, 71) * 0.6;
    if (t > wann) maleFigur(ctx, beule(2 + Math.floor((t - wann) * 16)), p.x + (streu(i, 72) - 0.5) * 110, p.y + (streu(i, 73) - 0.5) * 90);
  });
}

// Aufgebrochener Boden: dunkles Loch, hochgedrückter Rand, Risse und Brocken. zu: 0 offen bis 3 fast geschlossen
function lochbild(klein, s, zu) {
  const k = [1, 0.78, 0.52, 0.28][zu], rx = Math.round((klein ? 14 : 47) * k), ry = Math.round((klein ? 12 : 42) * k), g = klein ? 60 : 170;
  return bild(`loch/${klein}/${s}/${zu}`, g, g, (f) => {
    for (let n = 0; n < 9; n++) {
      let w = (n / 9) * TAU + streu(n, s) * 0.5;
      const lang = 6 + streu(n, s, 2) * rx * 0.5;
      for (let r = 0; r < lang; r += 0.5) {
        w += (streu(n, r * 2, s) - 0.5) * 0.06;
        const x = Math.cos(w) * (rx + r), y = Math.sin(w) * (ry + r * 0.8);
        f.setze(x, y, R.bau[0]); f.setze(x, y + 1, R.chitin[5]);
      }
    }
    f.male((x, y) => {
      const w = Math.atan2(y / ry, x / rx), d = (Math.hypot(x / rx, y / ry) - 1) * Math.min(rx, ry) + (rauschen(w * 3 + 20, s, 5) - 0.5) * (klein ? 3 : 7) + (streu(Math.floor((w + 4) * 5), s, 6) - 0.5) * 3, h = -(Math.cos(w) * 0.6 + Math.sin(w) * 0.8), q = zit(x + 200, y + 200);
      if (d < 0) return R.bau[stufe(Math.max(0, 1.8 + d / 5) + q)];
      if (d < (klein ? 4 : 6)) return R.schleim[stufe(3 + (d > 3 ? h : -h) * 1.6 + q * 0.8)];
      return d < 7 ? '#00000070' : null;
    });
    for (let n = 0; n < 16; n++) {
      const w = streu(n, s, 11) * TAU, r = 1.12 + streu(n, s, 12) * 0.45, d = (1.5 + streu(n, s, 13) * 3) * (klein ? 0.6 : 1);
      f.teil(14, [kasten(0, 0, d * 2, d * 1.6, F.schleim, 3, { ecke: 1, dreh: w })], Math.cos(w) * rx * r, Math.sin(w) * ry * r);
    }
  });
}
export function maleLoecher(ctx, z) {
  for (const l of kampf(z)?.loecher ?? []) {
    const rest = l.bis === null ? 99 : l.bis - z.schritt, zu = Math.max(0, Math.min(3, 3 - Math.floor(rest / 7)));
    maleFigur(ctx, lochbild(l.radius < LOCH.gross, 1 + (Math.abs(Math.round(l.x + l.y)) % 4), rest > 27 ? 0 : zu), l.x, l.y);
  }
}

// Unter der Insektenmutter öffnet sich das riesige Maul und schließt sich über ihr.
const maulbild = (r) => bild(`schlund/${r}`, 2 * r + 12, 2 * r + 12, (f) => maul(f, 0, 0, r, 0, 1));
const zaehne = (r, n) => bild(`zaehne/${r}/${n}`, 2 * r + 30, 2 * r + 30, (f) => {
  for (let i = 0; i < 26; i++) {
    const w = (i / 26) * TAU + 0.1, lang = r * (0.14 + streu(i, 3) * 0.12 + n * 0.19), dick = 5 - n * 0.6;
    f.teil(2 * Math.ceil(lang) + 24, [vieleck([[8, -dick], [-lang, 0], [8, dick]], F.knochen, 4)], Math.cos(w) * r * 0.86, Math.sin(w) * r * 0.86, w);
  }
});
export function maleFressen(ctx, z) {
  const b = kampf(z);
  if (b?.zustand !== 'frisst') return;
  const seit = z.schritt - b.seit, zu = Math.max(0, seit - (AUFTRITT.frisst - 26)), { x, y } = b.loch;
  const r = [26, 38, 48, 55][Math.min(3, Math.floor(seit / 4))] - (zu > 12 ? Math.floor((zu - 12) / 4) * 9 : 0);
  maleFigur(ctx, maulbild(Math.max(12, r)), x, y);
  if (zu < 14) maleOpfer(ctx, { x, y }, b.blick, Math.min(1, seit / (AUFTRITT.frisst - 12)));
  maleFigur(ctx, zaehne(Math.max(12, r), Math.min(4, Math.floor(zu / 2.5))), x, y);
}

// Schwanzspitze, die aus dem Boden sticht. hoch: 1 bis 3
export const schwanzbild = (links, hoch) => bild(`schwanz/${links}/${hoch}`, 80, 80, (f) => {
  const s = links ? -1 : 1, n = 3 + hoch * 2;
  const ort = (i) => ({ x: s * (i * i * 0.36), y: 6 - i * 4.6 });
  const t = [];
  for (let i = 0; i < n; i++) { const p = ort(i), r = 10.5 - i * (8 / 9); t.push(kreis(p.x, p.y, r, i % 2 ? F.wurm : F.fleisch, i ? 3 : 1, RUND)); if (i % 2) t.push(vieleck([[p.x + r - 1, p.y - 2], [p.x + r + 5, p.y - 5], [p.x + r - 1, p.y + 2]], F.knochen, 4), vieleck([[p.x - r + 1, p.y - 2], [p.x - r - 5, p.y - 5], [p.x - r + 1, p.y + 2]], F.knochen, 4)); }
  const p = ort(n), q = ort(n + 2.6);
  t.push(vieleck([[p.x - 4, p.y + 4], [q.x, q.y], [p.x + 4, p.y + 4]], F.knochen, 4));
  f.teil(80, t, 0, 0);
});
