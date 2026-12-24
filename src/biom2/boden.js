// Malt Waldboden, Wege, Wasser, Steinplatten und das Blätterdach des Dickichts. Es richtet sich nach welt.waende,
// dazu nach welt.gelaende: { wege, schneisen: [{ halb, punkte }], teiche: [{ x, y, radius }], platten: [{ x, y, b, h }],
// duester, plaetze: [{ x, y, radius }], strassen: wie wege, flecken: [{ x, y, radius, art }] }.
// Alles ist aus streu() gerechnet, dieselbe Stelle sieht also immer gleich aus.
import { PIXEL } from '../kern/pixel/bilder.js';
import { REIHEN, raster, streu, stufe } from '../kern/pixel/farben.js';
import { zurLinie } from './gelaende.js';

const MOOS = ['#07110e', '#0b1a15', '#11261b', '#183424', '#23482e', '#35633b'];
const LILA = ['#0c0a16', '#141024', '#1d1733', '#2a2147', '#3b2f60', '#544480'];
const ERDE = ['#0e0c11', '#18141b', '#241e27', '#332b35', '#463c46', '#5f5359'];
const WASSER = ['#04161c', '#07242c', '#0b3a43', '#10565d', '#1f8685', '#6fe0cf'];
const STEIN = ['#0e1214', '#181e20', '#252d2e', '#353f3d', '#4a5650', '#69766a'];
const LAUB = ['#030808', '#06120f', '#0a1e17', '#102e20', '#1b452b', '#2f663a'];
const LAUB_LILA = ['#060410', '#0d0a1c', '#16112c', '#221a42', '#33285f', '#4d3f86'];
const ASCHE = ['#070608', '#0d0b0f', '#151217', '#1e1a20', '#2a252c', '#3b343c'];         // verdorbener Boden im Dorf
const KACHEL = ['#0b0c10', '#15181c', '#22272b', '#32393c', '#465050', '#62706c'];        // Straßen und Platz im Dorf
const NACHT = '#020606';
// Bodenarten für gelaende.flecken
const FLECKEN = {
  laub: ['#0d0a06', '#1a140b', '#281f11', '#382c18', '#4e4022', '#6c5a33'],
  humus: ['#10060f', '#1c0b1a', '#2b1328', '#3d1d39', '#552a4e', '#743d6b'],
  flechte: ['#0a0c10', '#13171d', '#1e242b', '#2c343c', '#414c54', '#5f6d74'],
  schlamm: ['#0b0f0c', '#131914', '#1e261d', '#2a3428', '#3a4635', '#526049'],
  staub: ['#0c0b07', '#16140c', '#232014', '#322e1e', '#46412c', '#5f583e'],
  brand: ['#060606', '#0d0c0c', '#171414', '#231e1e', '#322a28', '#463b37'],
  leucht: MOOS,
};

const SAUM = 26;
const ZELLE = 34;                                    // in jeder Zelle kann ein Grasbüschel, Farn oder Pilzchen stehen

function rauschen(x, y, s) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (streu(i, j, s) * (1 - a) + streu(i + 1, j, s) * a) * (1 - b) + (streu(i, j + 1, s) * (1 - a) + streu(i + 1, j + 1, s) * a) * b;
}

function inEcken(p, x, y) {
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length];
    if ((b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x) < 0) return false;
  }
  return true;
}

function wandmaske(welt, x0, y0, g) {
  const m = new Uint8Array(g * g), B = welt.breite / PIXEL, H = welt.hoehe / PIXEL;
  for (const w of welt.waende) {
    if (w.tuer || w.x >= (x0 + g) * PIXEL || w.x + w.b <= x0 * PIXEL || w.y >= (y0 + g) * PIXEL || w.y + w.h <= y0 * PIXEL) continue;
    const von = (a, o) => Math.max(0, Math.ceil(a / PIXEL - 0.5) - o), bis = (a, o) => Math.min(g, Math.ceil(a / PIXEL - 0.5) - o);
    for (let j = von(w.y, y0); j < bis(w.y + w.h, y0); j++) {
      for (let i = von(w.x, x0); i < bis(w.x + w.b, x0); i++) if (!w.ecken || inEcken(w.ecken, (x0 + i + 0.5) * PIXEL, (y0 + j + 0.5) * PIXEL)) m[j * g + i] = 1;
    }
  }
  for (let j = 0; j < g; j++) for (let i = 0; i < g; i++) if (x0 + i < 0 || y0 + j < 0 || x0 + i >= B || y0 + j >= H) m[j * g + i] = 1;
  return m;
}

function abstaende(m, g, zu) {
  const d = new Uint8Array(g * g), pruefe = (i, j) => { if (d[j] + 1 < d[i]) d[i] = d[j] + 1; };
  for (let i = 0; i < g * g; i++) d[i] = m[i] === zu ? 0 : 99;
  for (let y = 0; y < g; y++) for (let x = 0; x < g; x++) { const i = y * g + x; if (x) pruefe(i, i - 1); if (y) pruefe(i, i - g); }
  for (let y = g - 1; y >= 0; y--) for (let x = g - 1; x >= 0; x--) { const i = y * g + x; if (x < g - 1) pruefe(i, i + 1); if (y < g - 1) pruefe(i, i + g); }
  return d;
}

// Blätterdach: viele runde Büschel übereinander, dazwischen ab und zu ein leuchtender Pilzhut.
const BUSCH = 13;
function laub(x, y) {
  const I = Math.floor(x / BUSCH), J = Math.floor(y / BUSCH);
  let oben = -1, best = null;
  for (let j = J - 1; j <= J + 1; j++) {
    for (let i = I - 1; i <= I + 1; i++) {
      const hoch = streu(i, j, 1), r = 7 + streu(i, j, 2) * 6, dx = x - (i + 0.5 + (streu(i, j, 3) - 0.5) * 0.8) * BUSCH, dy = y - (j + 0.5 + (streu(i, j, 4) - 0.5) * 0.8) * BUSCH;
      const d = Math.sqrt(dx * dx + dy * dy) / r;
      if (d < 1 && hoch > oben) { oben = hoch; best = { i, j, d, dx: dx / r, dy: dy / r }; }
    }
  }
  if (!best) return { reihe: LAUB, ton: 0.6 };
  const { i, j, d, dx, dy } = best, art = streu(i, j, 5), licht = -(dx * 0.6 + dy * 0.8);
  if (art > 0.955) {                                 // Pilzhut
    const reihe = REIHEN[['mint', 'pink', 'violett'][Math.floor(streu(i, j, 6) * 3)]];
    return { reihe, ton: 1.9 + licht * 1.6 - (d > 0.8 ? 1.2 : 0) + (streu(x >> 1, y >> 1, 7) > 0.86 ? 1.5 : 0), pilz: true };
  }
  const zacken = (streu(x >> 1, y >> 1, 8) - 0.5) * 1.3;
  return { reihe: art < 0.24 ? LAUB_LILA : LAUB, ton: 2.1 + licht * 1.7 - (d > 0.82 ? 1 : 0) + zacken };
}

// Ab und zu ragt im Dickicht etwas Großes heraus: eine Palmenkrone oder ein riesiger Pilzhut.
const KRONE = 40;
function krone(x, y) {
  const I = Math.floor(x / KRONE), J = Math.floor(y / KRONE);
  for (let j = J - 1; j <= J + 1; j++) {
    for (let i = I - 1; i <= I + 1; i++) {
      const art = streu(i, j, 60);
      if (art > 0.5) continue;
      const dx = x - (i + 0.25 + streu(i, j, 61) * 0.5) * KRONE, dy = y - (j + 0.25 + streu(i, j, 62) * 0.5) * KRONE, d = Math.sqrt(dx * dx + dy * dy), licht = -(dx * 0.6 + dy * 0.8);
      if (art < 0.17) {
        const r = 9 + streu(i, j, 63) * 7;
        if (d > r) continue;
        const reihe = REIHEN[['mint', 'pink', 'violett', 'blau', 'orange'][Math.floor(streu(i, j, 64) * 5)]];
        return { reihe, ton: d > r - 1.3 ? 0.4 : 1.6 + (licht / r) * 1.5 + (streu((x - i) >> 2, (y - j) >> 2, 65) > 0.86 ? 1.3 : 0), pilz: true };
      }
      const r = 17 + streu(i, j, 63) * 8, n = 6 + Math.floor(streu(i, j, 66) * 3), w = Math.atan2(dy, dx) * n / 2 + d * 0.05 + streu(i, j, 67) * 6, blatt = Math.abs(Math.cos(w));
      if (d > r * (0.25 + 0.75 * blatt) || (d > 7 && blatt < 0.35 + d * 0.014)) continue;
      return { reihe: art < 0.42 ? LAUB : LAUB_LILA, ton: 2.9 + (licht / r) * 1.3 + (blatt > 0.985 ? -1.4 : 0) + (Math.floor(d / 2) % 2) * 0.7 };
    }
  }
  return null;
}

// Sechseckige Schuppen, aus denen Straßen und Platz im Dorf gewachsen sind
function schuppe(x, y) {
  const B = 11, H = 9.5, j = Math.floor(y / H), nah = [];
  for (let b = j - 1; b <= j + 1; b++) for (let a = Math.floor(x / B) - 1; a <= Math.floor(x / B) + 1; a++) { const u = (a + 0.5 + (b & 1) * 0.5) * B, v = (b + 0.5) * H; nah.push([(x - u) ** 2 + (y - v) ** 2, a, b]); }
  nah.sort((p, q) => p[0] - q[0]);
  const fuge = Math.sqrt(nah[1][0]) - Math.sqrt(nah[0][0]) < 1.5, wert = streu(nah[0][1], nah[0][2], 70);
  return { fuge, glut: wert > 0.93, ton: 2.6 + (wert - 0.5) * 1.5 };
}

// Kleines am Boden, nur Deko. Gibt { farbe } oder einen Lichtwert zurück.
function kleinkram(x, y, amWasser) {
  const I = Math.floor(x / ZELLE), J = Math.floor(y / ZELLE);
  let licht = 0, reiheL = null, farbe = null;
  for (let j = J - 1; j <= J + 1; j++) {
    for (let i = I - 1; i <= I + 1; i++) {
      const art = streu(i, j, 20);
      const u = Math.round(x - (i + 0.2 + streu(i, j, 21) * 0.6) * ZELLE), v = Math.round(y - (j + 0.2 + streu(i, j, 22) * 0.6) * ZELLE);
      if (art < 0.13) {                              // Leuchtpilzchen in kleinen Gruppen
        const reihe = REIHEN[['mint', 'pink', 'mint', 'violett'][Math.floor(streu(i, j, 23) * 4)]], d = Math.sqrt(u * u + v * v);
        if (d < 17) { const l = (1 - d / 17) ** 2; if (l > licht) { licht = l; reiheL = reihe; } }
        for (const [a, b, r] of [[0, 0, 2.6], [5, 2, 1.7], [-3, 5, 1.5]]) {
          const e = Math.sqrt((u - a) ** 2 + (v - b) ** 2);
          if (e < r) farbe = reihe[e < r - 1.2 && u - a <= 0 && v - b <= 0 ? 5 : v - b > 0 ? 3 : 4];
        }
      } else if (art < 0.3) {                        // Farn
        const l = 5 + streu(i, j, 24) * 5, a = Math.abs(u), hoch = -v;
        if (a < l && hoch > -3 && hoch < 9 && (Math.abs(hoch - a * 0.55) < 1.1 || (a < l - 2 && Math.abs(hoch - 3 - a * 0.2) < 0.9 && a % 2 === 0) || (a < 1 && hoch < 7))) farbe ??= (amWasser ? WASSER : MOOS)[a > l * 0.6 ? 5 : 4];
      } else if (Math.abs(u) < 4 && v > -5 && v < 1 && art < 0.6 && (u === 0 || (Math.abs(u) === 2 && v > -4 + (i & 1)) || (Math.abs(u) === 3 && v < -1))) farbe ??= MOOS[v < -2 ? 5 : 4];      // Gras
      else if (art > 0.6 && art < 0.7) {             // Kiesel
        for (const [a, b, r] of [[0, 0, 2.7], [5, 1, 1.9], [2, 4, 1.5]]) { const e = Math.sqrt((u - a) ** 2 + (v - b) ** 2); if (e < r) farbe ??= STEIN[v - b < 0 ? 4 : 2]; }
      } else if (art > 0.7 && art < 0.8) {           // Blattrosette
        const d = Math.sqrt(u * u + v * v), w = Math.abs(Math.cos(Math.atan2(v, u) * 2.5 + i));
        if (d < 7 * w + 1) farbe ??= d < 1.5 ? REIHEN.pink[3] : MOOS[w > 0.95 ? 3 : v < 0 ? 5 : 4];
      } else if (art > 0.8 && art < 0.86) {          // Wurzelranke
        if (Math.abs(u) < 13 && Math.abs(v - Math.round(Math.sin(u / 4 + i) * 2.5)) < 1) farbe ??= FLECKEN.laub[4];
      } else if (art > 0.86 && art < 0.9) {          // Schneckenhaus
        const d = Math.sqrt(u * u + v * v);
        if (d < 3.6) farbe ??= STEIN[Math.floor(d + Math.atan2(v, u) / 6.3 + 4) % 2 ? 5 : 3];
      }
    }
  }
  return { licht, reiheL, farbe };
}

function platte(x, y) {                              // Steinplatten einer Ruine, manche fehlen
  const X = Math.floor(x / 22), Y = Math.floor(y / 22), u = x - X * 22, v = y - Y * 22, art = streu(X, Y, 30);
  if (art < 0.24) return null;
  if (u === 0 || v === 0) return 0.6;
  if (art > 0.8 && Math.abs(u - v + (streu(X, y >> 2, 31) - 0.5) * 5) < 1) return 0.8;                     // Sprung
  return 2.4 + (art - 0.6) * 1.8 + (u === 1 || v === 1 ? 0.8 : 0);
}

export function boden(welt, x0, y0, g) {
  const s = g + 2 * SAUM, ox = x0 - SAUM, oy = y0 - SAUM, m = wandmaske(welt, ox, oy, s), zumRaum = abstaende(m, s, 0), zurWand = abstaende(m, s, 1);
  const { wege = [], schneisen = [], teiche = [], platten = [], duester = [], strassen = [], plaetze = [], flecken = [] } = welt.gelaende ?? {}, luft = 60;
  const nah = (x, y, r) => x + r > x0 * PIXEL - luft && x - r < (x0 + g) * PIXEL + luft && y + r > y0 * PIXEL - luft && y - r < (y0 + g) * PIXEL + luft;
  const alsStrecken = (liste) => liste.flatMap((w) => w.punkte.slice(1).map((b, i) => ({ a: w.punkte[i], b, halb: w.halb })))
    .filter(({ a, b, halb }) => nah((a.x + b.x) / 2, (a.y + b.y) / 2, Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) / 2 + halb));
  const strecken = alsStrecken([...wege, ...schneisen]), gassen = alsStrecken(strassen);
  const flicken = flecken.filter((f) => nah(f.x, f.y, f.radius * 1.2)), platz = plaetze.filter((p) => nah(p.x, p.y, p.radius));
  const wasser = teiche.filter((t) => nah(t.x, t.y, t.radius));
  const steine = platten.filter((p) => nah(p.x + p.b / 2, p.y + p.h / 2, Math.max(p.b, p.h) / 2));
  const dorf = duester.filter((d) => nah(d.x, d.y, d.radius));
  const farben = new Array(g * g);
  for (let j = 0; j < g; j++) {
    for (let i = 0; i < g; i++) {
      const x = x0 + i, y = y0 + j, k = (j + SAUM) * s + i + SAUM, zitter = raster(x, y) - 0.5, n = j * g + i;
      if (m[k]) {
        const d = zumRaum[k];
        if (d === 1 && !m[k + s]) { farben[n] = NACHT; continue; }
        if (d > 24) { farben[n] = raster(x, y) > 0.96 ? LAUB[1] : NACHT; continue; }
        const l = krone(x, y) ?? laub(x, y), rand = d <= 3 && (!m[k - 3 * s] || !m[k - 3]) ? 1.1 : 0;
        farben[n] = l.reihe[stufe(l.ton + rand - Math.max(0, d - (l.pilz ? 12 : 7)) * 0.16 + zitter * 0.8)];
        continue;
      }
      const wx = (x + 0.5) * PIXEL, wy = (y + 0.5) * PIXEL;
      let schatten = 0;
      for (let q = 1; q <= 9 && !schatten; q++) if (m[k - q * s - Math.round(q * 0.75)]) schatten = 1.6 - q * 0.08;
      if (zurWand[k] < 6) schatten += (6 - zurWand[k]) * 0.12;

      if (wasser.length) {
        let tief = -99;
        for (const t of wasser) tief = Math.max(tief, t.radius - Math.sqrt((wx - t.x) ** 2 + (wy - t.y) ** 2));
        tief = tief / PIXEL + (rauschen(x / 9, y / 9, 12) - 0.5) * 4;
        if (tief > 0) { farben[n] = teichfarbe(x, y, tief, zitter); continue; }
        if (tief > -5) { farben[n] = ERDE[stufe(2.6 + tief * 0.25 + zitter)]; continue; }
      }
      const kram = kleinkram(x, y, false), glanz = kram.licht;
      if (steine.some((p) => wx > p.x && wy > p.y && wx < p.x + p.b && wy < p.y + p.h)) {
        const t = platte(x, y), moos = rauschen(x / 15, y / 15, 13);
        if (t !== null && moos < 0.62) { farben[n] = STEIN[stufe(t - schatten + (rauschen(x / 4, y / 4, 14) - 0.5) * 1.2 + zitter * 0.7)]; continue; }
      }
      let faul = 0;
      for (const d of dorf) faul = Math.max(faul, Math.min(1, (d.radius - Math.sqrt((wx - d.x) ** 2 + (wy - d.y) ** 2)) / 160));
      if (gassen.length || platz.length) {
        let innen = -99;
        for (const w of gassen) innen = Math.max(innen, w.halb - zurLinie({ x: wx, y: wy }, w.a, w.b));
        for (const p of platz) innen = Math.max(innen, p.radius - Math.sqrt((wx - p.x) ** 2 + (wy - p.y) ** 2));
        innen = innen / PIXEL + (rauschen(x / 5, y / 5, 71) - 0.5) * 5;
        if (innen > 0 && rauschen(x / 10, y / 10, 72) + (innen < 8 ? 0.16 - innen * 0.02 : 0) < 0.63) {
          const h = schuppe(x, y), ring = platz.some((p) => Math.abs(Math.sqrt((wx - p.x) ** 2 + (wy - p.y) ** 2) - p.radius * 0.8) < 7);
          farben[n] = h.fuge ? (h.glut || ring ? REIHEN.mint[1] : MOOS[1]) : KACHEL[stufe(h.ton - schatten + (innen < 3 ? -0.8 : 0) + (rauschen(x / 4, y / 4, 14) - 0.5) + zitter * 0.7)];
          continue;
        }
      }
      if (faul + (rauschen(x / 12, y / 12, 17) - 0.5) * 0.9 > 0.95 + zitter * 0.3) {
        const riss = Math.abs(rauschen(x / 13, y / 13, 18) - 0.5) < 0.02 && faul > 0.5;
        farben[n] = riss ? REIHEN.gruen[1] : ASCHE[stufe(2.3 + (rauschen(x / 6, y / 6, 8) - 0.5) * 1.8 - schatten + zitter)];
        continue;
      }
      if (kram.farbe && zurWand[k] > 2) { farben[n] = kram.farbe; continue; }
      let ton = 2.55 + (rauschen(x / 60, y / 60, 7) - 0.5) * 1.4 + (rauschen(x / 7, y / 7, 8) - 0.5) * 1.3 + (streu(x, y, 9) > 0.93 ? 0.9 : 0) - schatten;
      let reihe = rauschen(x / 85, y / 85, 10) * 0.7 + rauschen(x / 11, y / 11, 11) * 0.3 + zitter * 0.1 > 0.57 ? LILA : MOOS;
      let fleck = null, stark = 0.16 + zitter * 0.1;
      for (const f of flicken) {
        const wert = 1 - Math.sqrt((wx - f.x) ** 2 + (wy - f.y) ** 2) / f.radius + (rauschen(x / 26, y / 26, f.x + f.radius) - 0.5) * 0.55 + (rauschen(x / 6, y / 6, f.y + f.radius) - 0.5) * 0.16 + (f.art === 'brand' ? 0.35 : 0);
        if (wert > stark) { stark = wert; fleck = f.art; }
      }
      if (fleck) {
        const muster = fleckmuster(fleck, x, y);
        if (muster.farbe) { farben[n] = muster.farbe; continue; }
        if (fleck !== 'leucht' || reihe === MOOS) reihe = FLECKEN[fleck];
        ton += muster.ton;
      }
      let pfad = -99;
      for (const w of strecken) pfad = Math.max(pfad, w.halb * 0.62 - zurLinie({ x: wx, y: wy }, w.a, w.b));
      pfad = pfad / PIXEL + (rauschen(x / 8, y / 8, 15) - 0.5) * 14;
      if (pfad > zitter * 5) { reihe = ERDE; ton += 0.35 - (streu(x >> 1, y >> 1, 16) > 0.95 ? 1.4 : 0); }
      if (glanz > 0.08 + (zitter + 0.5) * 0.5) { farben[n] = kram.reiheL[glanz > 0.45 ? 2 : 1]; continue; }
      farben[n] = reihe[stufe(ton + glanz * 1.5 + zitter * 0.9)];
    }
  }
  return farben;
}

// Was eine Bodenart außer der Farbe besonders macht
function fleckmuster(art, x, y) {
  if (art === 'laub') {                              // einzelne Blätter
    const Z = 7, i = Math.floor(x / Z), j = Math.floor(y / Z), w = streu(i, j, 82) * 6.3, u = x - (i + 0.5) * Z, v = y - (j + 0.5) * Z, a = u * Math.cos(w) + v * Math.sin(w), b = v * Math.cos(w) - u * Math.sin(w);
    if (streu(i, j, 83) < 0.5 && a * a / 10 + b * b / 2.6 < 1) return { ton: Math.abs(b) < 0.5 ? 0.2 : 0.7 + streu(i, j, 84) * 0.9 };
    return { ton: -0.3 };
  }
  if (art === 'humus') return Math.abs(rauschen(x / 19, y / 19, 85) - 0.5) < 0.018 ? { farbe: REIHEN.pink[1] } : { ton: 0 };
  if (art === 'flechte') { const r = rauschen(x / 6, y / 6, 86); return r > 0.8 ? { farbe: REIHEN[rauschen(x / 40, y / 40, 91) > 0.5 ? 'blau' : 'mint'][1] } : { ton: r > 0.74 ? 1.1 : r > 0.69 ? -0.8 : 0 }; }
  if (art === 'schlamm') { const r = rauschen(x / 14, y / 9, 87); return r > 0.8 ? { farbe: WASSER[r > 0.84 ? 2 : 3] } : { ton: r > 0.74 ? -0.9 : 0 }; }
  if (art === 'staub') return { ton: streu(x, y, 88) > 0.9 ? 1 : 0 };
  if (art === 'brand') return streu(x >> 1, y >> 1, 89) > 0.994 ? { farbe: REIHEN.orange[2] } : { ton: 0 };
  return streu(x, y, 90) > 0.988 ? { farbe: REIHEN.mint[3] } : { ton: 0 };
}

function teichfarbe(x, y, tief, zitter) {
  if (tief < 1.3) return WASSER[4];
  if (tief > 9) {                                    // Seerosen mit Kerbe, manche blühen
    const Z = 30, I = Math.floor(x / Z), J = Math.floor(y / Z);
    if (streu(I, J, 40) < 0.4) {
      const r = 5 + streu(I, J, 41) * 4, u = x - (I + 0.5) * Z - (streu(I, J, 42) - 0.5) * 9, v = y - (J + 0.5) * Z - (streu(I, J, 43) - 0.5) * 9, d = Math.sqrt(u * u + v * v);
      if (d < 2.6 && streu(I, J, 44) < 0.45) return REIHEN.pink[d < 1.2 ? 5 : 4];
      if (d < r && !(u > 0 && Math.abs(v) < u * 0.45)) return MOOS[d > r - 1.2 ? 4 : 5];
      if (d < r + 1.2) return WASSER[0];
    }
  }
  const welle = rauschen(x / 16, y / 5, 45);
  if (welle > 0.8) return WASSER[4];
  return WASSER[stufe(3.1 - Math.min(1.6, tief * 0.07) + (welle - 0.5) * 1.4 + zitter * 0.8)];
}

// Blick durch das Loch in der Wand: ein Pfad in den Wald, links und rechts Dickicht
export function ausblick(px, breite, hoehe) {
  const mitte = (y) => breite / 2 + Math.sin(y / 17) * 7, welt = {
    breite: breite * PIXEL, hoehe: hoehe * PIXEL, gelaende: { wege: [{ halb: 34, punkte: [0, 30, 60, 90].map((y) => ({ x: mitte(y) * PIXEL, y: y * PIXEL })) }] },
    waende: Array.from({ length: 30 }, (_, i) => i * 3).flatMap((y) => { const l = mitte(y) - 17 - streu(y, 1) * 5, r = mitte(y) + 17 + streu(y, 2) * 5; return [{ x: 0, y, b: l, h: 3 }, { x: r, y, b: breite - r, h: 3 }]; })
      .map((w) => ({ x: w.x * PIXEL, y: w.y * PIXEL, b: w.b * PIXEL, h: w.h * PIXEL })),
  };
  const g = Math.max(breite, hoehe), farben = boden(welt, 0, 0, g);
  for (let y = 0; y < hoehe; y++) for (let x = 0; x < breite; x++) px(x, y, 1, 1, farben[y * g + x]);
}
