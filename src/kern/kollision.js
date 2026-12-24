// Kreise gegen Wände: Rechtecke {x, y, b, h} (x/y = linke obere Ecke)
// oder schräge Wände mit ecken, gebaut mit eckwand() aus formen.js.
// Einrichtung (siehe einrichtung.js) steht genauso im Weg wie eine Wand, Runde wie Eckige.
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

// Einrichtung in derselben Form wie Wände. Nur Zwischenspeicher: Ändert sich etwas, gibt es ein neues Array.
const formen = new WeakMap();
function hindernisse(z) {
  if (!z.einrichtung?.length) return [];
  let f = formen.get(z.einrichtung);
  if (!f) {
    f = z.einrichtung.map((ding) => {
      const { x, y, radius } = ding, b = ding.b ?? 2 * radius, h = ding.h ?? 2 * radius;
      return { x: x - b / 2, y: y - h / 2, b, h, kreis: radius ? { x, y, radius } : null, ding };
    });
    formen.set(z.einrichtung, f);
  }
  return f;
}
const einrichtungNahe = (z, x, y, radius) => {
  const alle = hindernisse(z);
  return alle.length ? waendeNahe(alle, x, y, radius) : alle;
};

// Der Punkt eines Dings, der am nächsten an (x, y) liegt.
export function naechsterPunkt(d, x, y) {
  if (!d.radius) return { x: Math.max(d.x - d.b / 2, Math.min(x, d.x + d.b / 2)), y: Math.max(d.y - d.h / 2, Math.min(y, d.y + d.h / 2)) };
  const dx = x - d.x, dy = y - d.y, l = Math.sqrt(dx * dx + dy * dy);
  return l <= d.radius ? { x, y } : { x: d.x + (dx * d.radius) / l, y: d.y + (dy * d.radius) / l };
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
  if (w.kreis) return (x - w.kreis.x) ** 2 + (y - w.kreis.y) ** 2 < (radius + w.kreis.radius) ** 2;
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

// Nur Wände, ohne Einrichtung.
export function inWand(z, x, y, radius) {
  for (const w of waendeNahe(z.welt.waende, x, y, radius)) if (kreisTrifftWand(x, y, radius, w)) return true;
  return false;
}

// Richtung (Länge 1), in die die nächste Wand einen Kreis abprallen lässt, der sich in Richtung v bewegt.
export function abprallrichtung(z, x, y, radius, v) {
  let best = null;
  for (const w of waendeNahe(z.welt.waende, x, y, radius)) {
    if (!kreisTrifftWand(x, y, radius, w)) continue;
    let dx, dy, innen = false;
    if (w.ecken) ({ dx, dy, innen } = naheAnEckwand(x, y, w.ecken));
    else { dx = x - Math.max(w.x, Math.min(x, w.x + w.b)); dy = y - Math.max(w.y, Math.min(y, w.y + w.h)); }
    if (innen) { dx = -dx; dy = -dy; }
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d < 1e-6 || dx * v.x + dy * v.y >= 0) continue;     // von dieser Wand fliegt er schon weg
    if (!best || d < best.d) best = { d, x: dx / d, y: dy / d };
  }
  if (!best) return { x: -v.x, y: -v.y };
  const s = 2 * (v.x * best.x + v.y * best.y), nx = v.x - s * best.x, ny = v.y - s * best.y, l = Math.sqrt(nx * nx + ny * ny);
  return { x: nx / l, y: ny / l };
}

// Wände und Einrichtung: Hier kommt niemand durch.
export function imWeg(z, x, y, radius) {
  if (inWand(z, x, y, radius)) return true;
  for (const w of einrichtungNahe(z, x, y, radius)) if (kreisTrifftWand(x, y, radius, w)) return true;
  return false;
}

// Das hohe Ding, das hier einen Schuss aufhält, oder null.
export function haeltSchuss(z, x, y, radius) {
  for (const w of einrichtungNahe(z, x, y, radius)) if (w.ding.hoch && kreisTrifftWand(x, y, radius, w)) return w.ding;
  return null;
}

function schiebeAusKreis(k, { x, y, radius }) {
  const dx = k.x - x, dy = k.y - y, d = Math.sqrt(dx * dx + dy * dy), soll = k.radius + radius + 0.001;
  if (d > 1e-6) { k.x = x + (dx * soll) / d; k.y = y + (dy * soll) / d; }
  else k.x = x + soll;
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
    for (const w of [...waendeNahe(z.welt.waende, k.x, k.y, k.radius), ...einrichtungNahe(z, k.x, k.y, k.radius)]) {
      if (!kreisTrifftWand(k.x, k.y, k.radius, w)) continue;
      beruehrt = true; frei = false;
      if (w.kreis) { schiebeAusKreis(k, w.kreis); continue; }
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

// Bewegt einen Kreis {x, y, radius}. Er gleitet an Wänden und Einrichtung entlang.
// Gibt true zurück, wenn er etwas davon berührt hat.
export function bewegeKreis(z, k, dx, dy) {
  const teile = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / (k.radius * 0.5)));
  let beruehrt = false;
  for (let i = 0; i < teile; i++) {
    const { x, y } = k;
    k.x += dx / teile; k.y += dy / teile;
    if (!schiebeRaus(z, k)) continue;
    beruehrt = true;
    // In spitzen Ecken ist kein Platz: dort stehen bleiben, statt in die Wand zu rutschen.
    if (imWeg(z, k.x, k.y, k.radius) && !imWeg(z, x, y, k.radius)) { k.x = x; k.y = y; break; }
  }
  return beruehrt;
}
