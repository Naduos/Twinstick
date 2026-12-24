// Grundriss einer Map: Lichtungen und geschwungene Wege dazwischen. Alles in Pixeln, ohne sin und cos,
// damit online auf jedem Rechner dasselbe herauskommt.
//   lichtungen  { id, mx, my, rx, ry, x, y, b, h, riesig, dorf, tore: [{ seite, x, y, halb, weg | baum }], inseln }
//               x, y, b, h ist das Rechteck außen herum, darin liegt der ganze offene Platz
//   wege        { id, halb, punkte: [{x, y}], enden: [Lichtung, Lichtung], laenge }   halb: halbe Breite
//   baeume      { zweck, raum, seite, x, y, tor }   (x, y) ist die Mitte des hohlen Stamms
import { waehle, zufall, zufallGanz } from '../kern/zufall.js';

export const FELD = 40;
export const STAMM = 110;                            // halbe Seitenlänge der Fläche im hohlen Stamm
export const TOR_BAUM = 60;                          // halbe Breite der Öffnung im Stamm
const RAND = 80;                                     // Luft zwischen dem offenen Platz und dem Rechteck
const ABSTAND = 160;                                 // so weit sind zwei Lichtungen mindestens auseinander
const BREITEN = [60, 60, 75, 95, 120, 150];
export const NORMALE = [{ x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }, { x: 0, y: -1 }];      // 0 rechts, 1 unten, 2 links, 3 oben

const aufs = (v) => Math.round(v / FELD) * FELD;
const zwischen = (q, a, b) => a + zufall(q) * (b - a);
export const weitVon = (a, b) => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
const zumRechteck = (r, p) => {
  const dx = Math.max(r.x - p.x, 0, p.x - r.x - r.b), dy = Math.max(r.y - p.y, 0, p.y - r.y - r.h);
  return Math.sqrt(dx * dx + dy * dy);
};
const beruehren = (a, b, luft) => a.x < b.x + b.b + luft && b.x < a.x + a.b + luft && a.y < b.y + b.h + luft && b.y < a.y + a.h + luft;

function neueLichtung(q, id, riesig, dorf) {
  const rx = riesig ? zwischen(q, 1080, 1250) : dorf ? zwischen(q, 720, 800) : zwischen(q, 430, 720);
  const ry = riesig ? zwischen(q, 820, 960) : dorf ? zwischen(q, 600, 660) : zwischen(q, Math.max(340, rx * 0.6), Math.min(600, rx * 0.95));
  const [a, b] = zufall(q) < 0.35 ? [ry, rx] : [rx, ry];
  return { id, riesig, dorf, rx: Math.round(a), ry: Math.round(b), b: 2 * aufs(a + RAND), h: 2 * aufs(b + RAND), tore: [], inseln: [] };
}

function setzeMitte(l, x, y) {
  l.mx = aufs(x); l.my = aufs(y); l.x = l.mx - l.b / 2; l.y = l.my - l.h / 2;
}

// Ein Platz für ein Tor auf einer Seite, nicht zu nah an einem anderen Tor. (x, y) liegt auf dem Rand des Rechtecks.
function neuesTor(q, l, seite, halb) {
  const n = NORMALE[seite], quer = seite % 2, spiel = (quer ? l.rx : l.ry) * 0.45;
  for (let versuch = 0; versuch < 8; versuch++) {
    const neben = aufs(zwischen(q, -spiel, spiel));
    const t = { seite, halb, x: l.mx + (quer ? neben : (n.x * l.b) / 2), y: l.my + (quer ? (n.y * l.h) / 2 : neben) };
    if (l.tore.every((o) => o.seite !== seite || Math.abs(quer ? o.x - t.x : o.y - t.y) > o.halb + halb + 140)) return t;
  }
  return null;
}

// Weg von Tor zu Tor: erst ein Stück geradeaus, dann ein weicher Bogen.
const STUMMEL = 90;
function bogen(a, b) {
  const na = NORMALE[a.seite], nb = NORMALE[b.seite];
  const p0 = { x: a.x + na.x * STUMMEL, y: a.y + na.y * STUMMEL }, p3 = { x: b.x + nb.x * STUMMEL, y: b.y + nb.y * STUMMEL };
  const k = Math.max(100, Math.min(420, weitVon(p0, p3) * 0.5));
  const p1 = { x: p0.x + na.x * k, y: p0.y + na.y * k }, p2 = { x: p3.x + nb.x * k, y: p3.y + nb.y * k };
  const teile = Math.max(4, Math.ceil(weitVon(p0, p3) / 50)), punkte = [{ x: a.x, y: a.y }];
  for (let i = 0; i <= teile; i++) {
    const t = i / teile, s = 1 - t, w = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t];
    punkte.push({ x: Math.round(w[0] * p0.x + w[1] * p1.x + w[2] * p2.x + w[3] * p3.x), y: Math.round(w[0] * p0.y + w[1] * p1.y + w[2] * p2.y + w[3] * p3.y) });
  }
  punkte.push({ x: b.x, y: b.y });
  return punkte;
}

const LUFT = 70;                                     // so viel Dickicht bleibt zwischen einem Weg und allem anderen
function passtWeg(plan, punkte, halb, von, nach) {
  for (let i = 1; i < punkte.length - 1; i++) {
    const p = punkte[i];
    for (const l of plan.lichtungen) {
      const eigen = l === von || l === nach;
      if (zumRechteck(l, p) < (eigen ? Math.min(halb + 20, STUMMEL - 1) : halb + LUFT)) return false;
    }
    for (const b of plan.baeume) if (weitVon(b, p) < halb + 260) return false;
    for (const w of plan.wege) if (w.punkte.some((o) => weitVon(o, p) < halb + w.halb + LUFT)) return false;
  }
  return true;
}

function verbinde(q, plan, von, nach, seiteVon, seiteNach) {
  const halb = waehle(q, BREITEN), a = neuesTor(q, von, seiteVon, halb), b = neuesTor(q, nach, seiteNach, halb);
  if (!a || !b) return false;
  const punkte = bogen(a, b);
  if (!passtWeg(plan, punkte, halb, von, nach)) return false;
  let laenge = 0;
  for (let i = 1; i < punkte.length; i++) laenge += weitVon(punkte[i - 1], punkte[i]);
  if (laenge > 1700) return false;
  const id = plan.wege.length;
  a.weg = b.weg = id;
  von.tore.push(a); nach.tore.push(b);
  plan.wege.push({ id, halb, punkte, enden: [von.id, nach.id], laenge: Math.round(laenge) });
  return true;
}

function haengeAn(q, plan, von, l) {
  for (let versuch = 0; versuch < 30; versuch++) {
    const seite = zufallGanz(q, 0, 3), n = NORMALE[seite], quer = seite % 2;
    const raus = (quer ? von.h + l.h : von.b + l.b) / 2 + zwischen(q, 260, 460), neben = zwischen(q, -1, 1) * (quer ? von.b : von.h) * 0.6;
    setzeMitte(l, von.mx + n.x * raus + (quer ? neben : 0), von.my + n.y * raus + (quer ? 0 : neben));
    if (plan.lichtungen.some((o) => beruehren(o, l, ABSTAND)) || plan.wege.some((w) => w.punkte.some((p) => zumRechteck(l, p) < w.halb + LUFT))) continue;
    plan.lichtungen.push(l);
    // Meist kommt der Weg gegenüber an, manchmal um die Ecke.
    const herum = (seite + 2) % 4, ecke = quer ? (l.mx > von.mx ? 2 : 0) : (l.my > von.my ? 3 : 1);
    if (verbinde(q, plan, von, l, seite, zufall(q) < 0.3 ? ecke : herum)) return true;
    plan.lichtungen.pop();
  }
  return false;
}

// Ein zweiter Weg zwischen zwei nahen Lichtungen, damit man nicht immer umkehren muss
function rundweg(q, plan) {
  const a = waehle(q, plan.lichtungen), b = waehle(q, plan.lichtungen);
  if (a === b || plan.wege.some((w) => w.enden.includes(a.id) && w.enden.includes(b.id))) return false;
  const dx = b.mx - a.mx, dy = b.my - a.my, s = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : dy > 0 ? 1 : 3;
  return verbinde(q, plan, a, b, s, (s + 2) % 4);
}

// Wie weit es vom Start bis zu jeder Lichtung ist, über die Wege gemessen
export function entfernungen(plan) {
  const weit = plan.lichtungen.map((l) => (l.id === 0 ? 0 : Infinity));
  for (let geaendert = true; geaendert;) {
    geaendert = false;
    for (const { enden: [a, b], laenge } of plan.wege) {
      const durch = (i) => (plan.lichtungen[i].b + plan.lichtungen[i].h) / 4;
      for (const [von, nach] of [[a, b], [b, a]]) {
        const w = weit[von] + durch(von) + laenge + durch(nach);
        if (w < weit[nach]) { weit[nach] = w; geaendert = true; }
      }
    }
  }
  return weit;
}

// Der hohle Stamm steht direkt an einer Lichtung. Die Öffnung ist ein Feld tief.
function setzeBaum(q, plan, l, zweck) {
  for (let versuch = 0; versuch < 20; versuch++) {
    const seite = zufallGanz(q, 0, 3), n = NORMALE[seite], tor = neuesTor(q, l, seite, TOR_BAUM);
    if (!tor) continue;
    const m = { x: tor.x + n.x * (FELD + STAMM), y: tor.y + n.y * (FELD + STAMM) }, platz = { x: m.x - 190, y: m.y - 190, b: 380, h: 380 };
    if (plan.lichtungen.some((o) => o !== l && beruehren(o, platz, 40)) || plan.wege.some((w) => w.punkte.some((p) => zumRechteck(platz, p) < w.halb + LUFT))) continue;
    if (plan.baeume.some((o) => weitVon(o, m) < 500)) continue;
    tor.baum = zweck;
    l.tore.push(tor);
    plan.baeume.push({ zweck, raum: l.id, seite, ...m, tor });
    return true;
  }
  return false;
}

// Dickichtinseln in riesigen Lichtungen, weg von den Toren und mit breiten Wegen dazwischen
function setzeInseln(q, l) {
  const anzahl = zufallGanz(q, 4, 6);
  for (let versuch = 0; versuch < 200 && l.inseln.length < anzahl; versuch++) {
    const i = { x: Math.round(l.mx + zwischen(q, -0.62, 0.62) * l.rx), y: Math.round(l.my + zwischen(q, -0.62, 0.62) * l.ry), r: zufallGanz(q, 75, 150) };
    const u = (i.x - l.mx) / (l.rx - i.r - 170), v = (i.y - l.my) / (l.ry - i.r - 170);
    if (u * u + v * v > 1 || l.inseln.some((o) => weitVon(o, i) < o.r + i.r + 230)) continue;
    l.inseln.push(i);
  }
}

// Gibt null zurück, wenn es nicht aufgeht.
export function neuerPlan(q) {
  const plan = { lichtungen: [], wege: [], baeume: [] };
  const anzahl = zufallGanz(q, 10, 11), haupt = zufallGanz(q, 6, 7), riesige = new Set([zufallGanz(q, 2, haupt - 2)]);
  if (zufall(q) < 0.5) riesige.add(zufallGanz(q, 2, anzahl - 1));
  const doerfer = new Set();
  for (let n = zufallGanz(q, 1, 2), v = 0; doerfer.size < n && v < 40; v++) { const i = zufallGanz(q, 1, anzahl - 1); if (!riesige.has(i)) doerfer.add(i); }
  for (let i = 0; i < anzahl; i++) {
    const l = neueLichtung(q, i, riesige.has(i), doerfer.has(i));
    if (i === 0) {
      setzeMitte(l, 0, 0);
      plan.lichtungen.push(l);
      if (!setzeBaum(q, plan, l, 'start')) return null;
      continue;
    }
    let klappt = false;
    for (let v = 0; v < 6 && !klappt; v++) klappt = haengeAn(q, plan, i < haupt ? plan.lichtungen[i - 1] : waehle(q, plan.lichtungen), l);
    if (!klappt) return null;
  }
  for (let n = zufallGanz(q, 1, 2), v = 0; n > 0 && v < 40; v++) if (rundweg(q, plan)) n--;
  const weit = entfernungen(plan), letzte = plan.lichtungen[weit.indexOf(Math.max(...weit))];
  if (letzte.riesig || letzte.dorf || !setzeBaum(q, plan, letzte, 'ausgang')) return null;
  for (const l of plan.lichtungen) if (l.riesig) setzeInseln(q, l);
  return plan;
}
