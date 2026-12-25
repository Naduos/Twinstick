// Raureif: Eiskruste auf Figuren und auf dem Boden.
//
// maleRaureif(ctx, z, bild, name, stellen) in jedem Bild aufrufen, auch mit leerer Liste, damit die Splitter zu Ende fallen.
//   name      für jede Ebene ein eigener
//   stellen   { x, y, radius, voll } in Weltmaßen. voll geht von 0 (kein Eis) bis 1 (ganz zugefroren).
//             Ohne mehr ist es eine Eisfläche am Boden, nebeneinander wachsen sie zusammen.
//             Mit maske { n, drin(a, b) } liegt das Eis als Kruste auf dieser Figur, siehe umriss.js, nr macht jede anders
//             weg: so weit ist sie gerade gefahren, dann bröckelt mehr ab
import { PIXEL, alsZahl, leinwand, maleFigur, maleSchein } from './bilder.js';
import { raster, streu } from './farben.js';
import { bewegeTeile, maleSchicht, neueSchicht, neuesTeil, zahlen, zwischen, zz } from './schicht.js';

const EIS = zahlen('blau'), WEISS = alsZahl('#f4fdff');
const FUNKELN = 16;                                  // Schritte, die ein Glitzern dauert

// Weiches Rauschen, damit das Eis Flecken bildet
function rausch(x, y, s) {
  const X = Math.floor(x / 4), Y = Math.floor(y / 4), u = x / 4 - X, v = y / 4 - Y, misch = (a, b, t) => a + (b - a) * t;
  return misch(misch(streu(X, Y, s), streu(X + 1, Y, s), u), misch(streu(X, Y + 1, s), streu(X + 1, Y + 1, s), u), v);
}

// Für Krusten einmal gerechnet und gemerkt, es gibt 8 verschiedene
const MUSTER = 128, muster = [];
const mustervon = (nr) => (muster[nr & 7] ??= Float32Array.from({ length: MUSTER * MUSTER }, (_, i) => rausch(i % MUSTER, Math.floor(i / MUSTER), nr & 7)));

const farbe = (licht) => (licht > 1.12 ? WEISS : licht > 0.9 ? EIS[5] : licht > 0.58 ? EIS[4] : licht > 0.34 ? EIS[3] : EIS[2]);

// Kreuz, das kurz aufblitzt. t: 0 bis 1
function funkle(setze, x, y, t) {
  const l = Math.round(Math.sin(t * Math.PI) * 2.4);
  for (let i = -l; i <= l; i++) {
    const f = Math.abs(i) === 2 ? EIS[4] : WEISS;
    setze(x + i, y, f); setze(x, y + i, f);
  }
}

// Kruste auf einer Figur: setze(a, b, farbe) in Punkten der Maske
export function kruste(setze, { n, drin }, radius, voll, nr, schritt) {
  const r = radius / PIXEL, schwelle = 1.45 - 0.62 * voll, flecken = mustervon(nr);
  const nah = (a, b) => { for (let y = b - 3; y <= b + 3; y++) for (let x = a - 3; x <= a + 3; x += 1) if (drin(x, y)) return true; return false; };
  for (let b = 0; b < n; b++) {
    for (let a = 0; a < n; a++) {
      const u = a - n / 2, v = b - n / 2;
      if (drin(a, b)) {
        const rand = !drin(a - 1, b) || !drin(a + 1, b) || !drin(a, b - 1) || !drin(a, b + 1);
        const rs = flecken[(b % MUSTER) * MUSTER + (a % MUSTER)], zitter = raster(a, b) - 0.5;
        if (rs * 0.75 + (Math.hypot(u, v) / r) * 0.42 + (v / r) * 0.1 + (rand ? 0.12 : 0) + zitter * 0.14 <= schwelle) continue;
        setze(a, b, farbe(rs * 1.1 - ((u + v) / r) * 0.22 + zitter * 0.25 + (rand ? 0.18 : 0)));
      } else if (voll > 0.5 && nah(a, b)) {                       // kleine Zapfen am Rand
        const w = Math.atan2(v, u), fach = Math.round((w * r) / 2.2);
        const lang = streu(fach, nr, 5) < 0.5 ? 1 + Math.floor(streu(fach, nr, 6) * 3 * voll) : 0, q = (fach / r) * 2.2;
        for (let i = 1; i <= lang; i++) {
          if (!drin(Math.round(a - Math.cos(q) * i), Math.round(b - Math.sin(q) * i))) continue;
          if (Math.abs(w - q) * r < (i === 1 ? 1.1 : 0.7)) setze(a, b, EIS[i === lang ? 5 : 4]);
          break;
        }
      }
    }
  }
  for (let i = 0; i < 3; i++) {                      // glitzert reihum an drei Stellen
    const zeit = schritt + i * 11 + nr * 7, runde = Math.floor(zeit / 34), t = (zeit % 34) / FUNKELN;
    if (t < 1 && voll > 0.5) funkle(setze, Math.round(n / 2 + (streu(runde, nr, i) * 1.8 - 0.9) * r), Math.round(n / 2 + (streu(runde, nr, i + 9) * 1.8 - 0.9) * r), t);
  }
}

function eisboden(setze, o, schritt) {
  const cx = Math.round(o.x / PIXEL), cy = Math.round(o.y / PIXEL), r = o.radius / PIXEL;
  for (let v = -Math.ceil(r); v <= r; v++) {
    for (let u = -Math.ceil(r); u <= r; u++) {
      const d = Math.hypot(u, v) / r, x = cx + u, y = cy + v;
      if (d > 1) continue;
      const rs = rausch(x, y, 3), zitter = raster(x, y) - 0.5;
      if (rs * 0.8 + (1 - d) * 0.5 + zitter * 0.2 > 1.25 - 0.85 * o.voll) setze(x, y, farbe(rs * 1.05 + zitter * 0.3 - 0.05));
    }
  }
  const zeit = schritt + cx * 7 + cy * 3, t = (((zeit % 40) + 40) % 40) / FUNKELN;
  if (t < 1 && o.voll > 0.4) funkle(setze, cx + Math.round((streu(cx, cy, 1) - 0.5) * r), cy + Math.round((streu(cx, cy, 2) - 0.5) * r), t);
}

const schichten = new Map();                         // name => { s, krusten: nr => Bild }

// Bleibt die Maske dieselbe, gilt das Bild 2 Schritte lang.
function krustenbild(krusten, o, schritt) {
  const { maske } = o, { n } = maske, nr = o.nr ?? 0;
  let k = krusten.get(nr);
  if (k?.b !== n) {
    const bild = leinwand(n, n), x = bild.getContext('2d'), daten = x.createImageData(n, n);
    krusten.set(nr, (k = { b: n, h: n, bild, x, daten, farben: new Uint32Array(daten.data.buffer), maske: null }));
  }
  if (k.maske === maske && schritt >= k.ab && schritt < k.ab + 2) return k;
  k.maske = maske; k.ab = schritt;
  k.farben.fill(0);
  kruste((a, b, f) => { if (a >= 0 && b >= 0 && a < n && b < n) k.farben[b * n + a] = f; }, maske, o.radius, o.voll, nr, schritt);
  k.x.putImageData(k.daten, 0, 0);
  return k;
}

export function maleRaureif(ctx, z, bild, name, stellen) {
  if (!schichten.has(name)) schichten.set(name, { s: neueSchicht(), krusten: new Map() });
  const { s, krusten } = schichten.get(name);
  for (const nr of krusten.keys()) if (!stellen.some((o) => o.maske && (o.nr ?? 0) === nr)) krusten.delete(nr);
  for (const o of stellen) {
    maleSchein(ctx, o.x, o.y, Math.round(o.radius / PIXEL) + 7, 'blau', (o.maske ? 0.28 : 0.15) * o.voll);
    if (o.maske) maleFigur(ctx, krustenbild(krusten, o, z.schritt), o.x, o.y);
  }
  maleSchicht(ctx, z, bild, s, () => {
    bewegeTeile(s);
    for (const o of stellen) {
      if (zz() > (0.04 + (o.weg ?? 0) * 0.05) * o.voll) continue;
      const w = zwischen(0, 2 * Math.PI), r = o.radius / PIXEL;
      neuesTeil(s, { x: o.x / PIXEL + Math.cos(w) * r, y: o.y / PIXEL + Math.sin(w) * r, vx: Math.cos(w) * 0.25, vy: zwischen(-0.3, 0), fall: 0.035, dauer: zwischen(22, 38), gross: zz() < 0.4 });
    }
  }, (_, setze) => {
    for (const o of stellen) if (!o.maske) eisboden(setze, o, z.schritt);
    for (const p of s.teile) {
      const t = p.alter / p.dauer;
      setze(p.x, p.y, EIS[t < 0.5 ? 5 : t < 0.8 ? 4 : 3]);
      if (p.gross && t < 0.6) setze(Math.round(p.x) + 1, p.y, EIS[4]);
    }
  });
}
