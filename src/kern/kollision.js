// Kreise gegen Wände: Rechtecke {x, y, b, h} (x/y = linke obere Ecke)
// oder schräge Wände mit ecken, gebaut mit eckwand() aus formen.js.
const FELD = 256;
const raster = new WeakMap();   // nur Zwischenspeicher, gehört nicht zum Spielzustand

function rasterFuer(waende) {
  let r = raster.get(waende);
  if (r && r.anzahl === waende.length) return r.felder;
  r = { anzahl: waende.length, felder: new Map() };
  for (const w of waende) {
    for (let i = Math.floor(w.x / FELD); i <= Math.floor((w.x + w.b) / FELD); i++) {
      for (let j = Math.floor(w.y / FELD); j <= Math.floor((w.y + w.h) / FELD); j++) {
        const k = `${i},${j}`;
        if (!r.felder.has(k)) r.felder.set(k, []);
        r.felder.get(k).push(w);
      }
    }
  }
  raster.set(waende, r);
  return r.felder;
}

// Alle Wände in der Nähe. Für neue Wände immer ein neues Array in z.welt.waende setzen.
export function waendeNahe(waende, x, y, radius) {
  const felder = rasterFuer(waende);
  const treffer = new Set();
  for (let i = Math.floor((x - radius) / FELD); i <= Math.floor((x + radius) / FELD); i++) {
    for (let j = Math.floor((y - radius) / FELD); j <= Math.floor((y + radius) / FELD); j++) {
      for (const w of felder.get(`${i},${j}`) ?? []) treffer.add(w);
    }
  }
  return treffer;
}

// Nächster Punkt am Rand einer Eckwand, und ob (x, y) in ihr liegt.
function naheAnEckwand(x, y, ecken) {
  let innen = true, best = null;
  for (let i = 0; i < ecken.length; i++) {
    const p = ecken[i], q = ecken[(i + 1) % ecken.length];
    const kx = q.x - p.x, ky = q.y - p.y, l2 = kx * kx + ky * ky;
    if (l2 === 0) continue;
    if (kx * (y - p.y) - ky * (x - p.x) < 0) innen = false;
    const t = Math.max(0, Math.min(1, ((x - p.x) * kx + (y - p.y) * ky) / l2));
    const dx = x - (p.x + kx * t), dy = y - (p.y + ky * t), d2 = dx * dx + dy * dy;
    if (!best || d2 < best.d2) best = { d2, dx, dy, kx, ky, l2 };
  }
  return { innen, ...best };
}

export function kreisTrifftWand(x, y, radius, w) {
  if (w.ecken) {
    if (x + radius <= w.x || x - radius >= w.x + w.b || y + radius <= w.y || y - radius >= w.y + w.h) return false;
    const n = naheAnEckwand(x, y, w.ecken);
    return n.innen || n.d2 < radius * radius;
  }
  const dx = x - Math.max(w.x, Math.min(x, w.x + w.b));
  const dy = y - Math.max(w.y, Math.min(y, w.y + w.h));
  return dx * dx + dy * dy < radius * radius;
}

export const kreiseTreffen = (a, b) =>
  (a.x - b.x) ** 2 + (a.y - b.y) ** 2 < (a.radius + b.radius) ** 2;

export function inWand(z, x, y, radius) {
  for (const w of waendeNahe(z.welt.waende, x, y, radius)) if (kreisTrifftWand(x, y, radius, w)) return true;
  return false;
}

function schiebeAusEckwand(k, w) {
  const n = naheAnEckwand(k.x, k.y, w.ecken);
  const d = Math.sqrt(n.d2);
  if (d > 1e-6) {                     // von außen weg vom Rand, von innen über den Rand hinaus
    const f = (n.innen ? -(k.radius + d + 0.001) : k.radius - d + 0.001) / d;
    k.x += n.dx * f; k.y += n.dy * f;
  } else {                            // genau auf dem Rand: senkrecht zur Kante nach außen
    const f = (k.radius + 0.001) / Math.sqrt(n.l2);
    k.x += n.ky * f; k.y -= n.kx * f;
  }
}

function schiebeRaus(z, k) {
  let beruehrt = false;
  for (let runde = 0; runde < 8; runde++) {
    let frei = true;
    for (const w of waendeNahe(z.welt.waende, k.x, k.y, k.radius)) {
      if (!kreisTrifftWand(k.x, k.y, k.radius, w)) continue;
      beruehrt = true; frei = false;
      if (w.ecken) { schiebeAusEckwand(k, w); continue; }
      const dx = k.x - Math.max(w.x, Math.min(k.x, w.x + w.b));
      const dy = k.y - Math.max(w.y, Math.min(k.y, w.y + w.h));
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d > 0) {
        const f = (k.radius - d + 0.001) / d;
        k.x += dx * f; k.y += dy * f;
      } else {                        // Mittelpunkt liegt in der Wand: kürzester Weg nach außen
        const l = k.x - w.x, r = w.x + w.b - k.x, o = k.y - w.y, u = w.y + w.h - k.y;
        const m = Math.min(l, r, o, u);
        if (m === l) k.x = w.x - k.radius - 0.001;
        else if (m === r) k.x = w.x + w.b + k.radius + 0.001;
        else if (m === o) k.y = w.y - k.radius - 0.001;
        else k.y = w.y + w.h + k.radius + 0.001;
      }
    }
    if (frei) break;
  }
  return beruehrt;
}

// Bewegt einen Kreis {x, y, radius}. Er gleitet an Wänden entlang.
// Gibt true zurück, wenn er eine Wand berührt hat.
export function bewegeKreis(z, k, dx, dy) {
  const teile = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / (k.radius * 0.5)));
  let beruehrt = false;
  for (let i = 0; i < teile; i++) {
    const { x, y } = k;
    k.x += dx / teile; k.y += dy / teile;
    if (!schiebeRaus(z, k)) continue;
    beruehrt = true;
    // In spitzen Ecken ist kein Platz: dort stehen bleiben, statt in die Wand zu rutschen.
    if (inWand(z, k.x, k.y, k.radius) && !inWand(z, x, y, k.radius)) { k.x = x; k.y = y; break; }
  }
  return beruehrt;
}
