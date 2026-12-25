// Macht aus dem Grundriss offenen Boden mit unregelmäßigem Rand und daraus Wände.
// An jeder Ecke eines Rasters steht eine Zahl: über 0 ist offen, darunter Dickicht. Wo sie wechselt, ist der Rand.
import { eckwand } from '../kern/formen.js';
import { zufall } from '../kern/zufall.js';
import { FELD, NORMALE, STAMM, TOR_BAUM } from './plan.js';

const AUSSEN = 200;                                  // so viel Dickicht liegt um die ganze Map
const WELLE = 170, ZACKEN = 62;                      // Größe und Tiefe der Buchten am Rand einer Lichtung
const ZACKEN_WEG = 14;

// Weiche Hügel aus Zufallszahlen, -1 bis 1
function neueHuegel(q, breite, hoehe) {
  const b = Math.ceil(breite / WELLE) + 2, h = Math.ceil(hoehe / WELLE) + 2, werte = Array.from({ length: b * h }, () => zufall(q) * 2 - 1);
  return (x, y) => {
    const u = x / WELLE, v = y / WELLE, i = Math.floor(u), j = Math.floor(v), n = j * b + i, s = u - i, t = v - j;
    const a = s * s * (3 - 2 * s), c = t * t * (3 - 2 * t);
    return (werte[n] * (1 - a) + werte[n + 1] * a) * (1 - c) + (werte[n + b] * (1 - a) + werte[n + b + 1] * a) * c;
  };
}

export function zurLinie(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2));
  return Math.sqrt((p.x - a.x - t * dx) ** 2 + (p.y - a.y - t * dy) ** 2);
}

// Verschiebt den ganzen Plan so, dass er bei AUSSEN beginnt. Gibt die Größe der Map zurück.
export function schiebePlan(plan) {
  const kasten = [...plan.lichtungen, ...plan.baeume.map((a) => ({ x: a.x - 200, y: a.y - 200, b: 400, h: 400 })),
    ...plan.wege.flatMap((w) => w.punkte.map((p) => ({ x: p.x - w.halb, y: p.y - w.halb, b: 2 * w.halb, h: 2 * w.halb })))];
  const auf = (v) => Math.floor(v / FELD) * FELD;
  const dx = AUSSEN - auf(Math.min(...kasten.map((k) => k.x))), dy = AUSSEN - auf(Math.min(...kasten.map((k) => k.y)));
  const schiebe = (o) => { o.x += dx; o.y += dy; };
  for (const l of plan.lichtungen) { schiebe(l); l.mx += dx; l.my += dy; l.tore.forEach(schiebe); l.inseln.forEach(schiebe); }
  for (const w of plan.wege) w.punkte.forEach(schiebe);
  plan.baeume.forEach(schiebe);
  const ende = (v) => (Math.ceil(v / FELD) * FELD) + AUSSEN;
  return { breite: ende(Math.max(...kasten.map((k) => k.x + k.b)) + dx), hoehe: ende(Math.max(...kasten.map((k) => k.y + k.h)) + dy) };
}

function rechneFeld(q, plan, breite, hoehe) {
  const b = breite / FELD + 1, h = hoehe / FELD + 1, feld = new Float64Array(b * h).fill(-FELD), huegel = neueHuegel(q, breite, hoehe);
  // Rechnet nur im Kasten um (x0, y0) bis (x1, y1).
  const jede = (x0, y0, x1, y1, tu) => {
    for (let j = Math.max(0, Math.floor(y0 / FELD)); j <= Math.min(h - 1, Math.ceil(y1 / FELD)); j++) {
      for (let i = Math.max(0, Math.floor(x0 / FELD)); i <= Math.min(b - 1, Math.ceil(x1 / FELD)); i++) tu(j * b + i, i * FELD, j * FELD);
    }
  };
  const oeffne = (n, wert) => { if (wert > feld[n]) feld[n] = wert; };
  const strecke = (a, c, halb, zacken = 0) => jede(Math.min(a.x, c.x) - halb - FELD, Math.min(a.y, c.y) - halb - FELD, Math.max(a.x, c.x) + halb + FELD, Math.max(a.y, c.y) + halb + FELD,
    (n, x, y) => oeffne(n, halb - zurLinie({ x, y }, a, c) + zacken * huegel(x * 1, y * 1)));
  const nachInnen = (l, t) => { const e = NORMALE[t.seite], tief = (t.seite % 2 ? l.h : l.b) * 0.3; return { x: t.x - e.x * tief, y: t.y - e.y * tief }; };

  for (const l of plan.lichtungen) {
    const klein = Math.min(l.rx, l.ry);
    jede(l.x, l.y, l.x + l.b, l.y + l.h, (n, x, y) => {
      const u = (x - l.mx) / l.rx, v = (y - l.my) / l.ry, rand = Math.min(x - l.x, y - l.y, l.x + l.b - x, l.y + l.h - y);
      oeffne(n, Math.min((1 - Math.sqrt(u * u + v * v)) * klein + huegel(x, y) * ZACKEN, rand - 30));
    });
    for (const i of l.inseln) {
      jede(i.x - i.r - 80, i.y - i.r - 80, i.x + i.r + 80, i.y + i.r + 80, (n, x, y) => {
        feld[n] = Math.min(feld[n], Math.sqrt((x - i.x) ** 2 + (y - i.y) ** 2) - i.r + huegel(y, x) * 34);
      });
    }
    for (const t of l.tore) strecke(t, nachInnen(l, t), t.halb);
  }
  for (const w of plan.wege) for (let i = 1; i < w.punkte.length; i++) strecke(w.punkte[i - 1], w.punkte[i], w.halb, i > 1 && i < w.punkte.length - 1 ? ZACKEN_WEG : 0);
  for (const a of plan.baeume) {
    strecke(a, a.tor, TOR_BAUM);
    strecke(a, { x: a.x, y: a.y }, STAMM + 14);
  }
  return { b, h, feld };
}

// Der Teil eines Rasterfelds, der Dickicht ist, als Vielecke. Die Ecken gehen im Uhrzeigersinn herum.
function stuecke(x, y, w) {
  const ecken = [[x, y], [x + FELD, y], [x + FELD, y + FELD], [x, y + FELD]], zu = w.map((v) => v <= 0);
  const schnitt = (i) => {                           // wo der Rand die Kante nach Ecke i kreuzt
    const j = (i + 1) % 4, t = Math.max(0.12, Math.min(0.88, w[i] / (w[i] - w[j])));
    return { x: Math.round(ecken[i][0] + (ecken[j][0] - ecken[i][0]) * t), y: Math.round(ecken[i][1] + (ecken[j][1] - ecken[i][1]) * t) };
  };
  const ecke = (i) => ({ x: ecken[i][0], y: ecken[i][1] });
  if (zu[0] === zu[2] && zu[1] === zu[3]) {          // zwei gegenüberliegende Ecken: zwei Dreiecke
    return [0, 1, 2, 3].filter((i) => zu[i]).map((i) => [schnitt((i + 3) % 4), ecke(i), schnitt(i)]);
  }
  const p = [];
  for (let i = 0; i < 4; i++) {
    if (zu[i]) p.push(ecke(i));
    if (zu[i] !== zu[(i + 1) % 4]) p.push(schnitt(i));
  }
  return [p];
}

export function baueGelaende(q, plan, breite, hoehe) {
  const { b, h, feld } = rechneFeld(q, plan, breite, hoehe), waende = [];
  let offen = new Map();                             // volle Felder, zu großen Rechtecken zusammengefasst
  for (let j = 0; j < h; j++) {
    const reihe = new Map();
    for (let i = 0; i < b - 1 && j < h - 1; i++) {
      const n = j * b + i, w = [feld[n], feld[n + 1], feld[n + b + 1], feld[n + b]];
      if (w.some((v) => v > 0)) {
        if (w.some((v) => v <= 0)) waende.push(...stuecke(i * FELD, j * FELD, w).map(eckwand));
        continue;
      }
      const von = i, voll = (k) => k < b - 1 && feld[j * b + k] <= 0 && feld[j * b + k + 1] <= 0 && feld[(j + 1) * b + k] <= 0 && feld[(j + 1) * b + k + 1] <= 0;
      while (voll(i + 1)) i++;
      const k = `${von},${i}`, r = offen.get(k) ?? { x: von * FELD, y: j * FELD, b: (i + 1 - von) * FELD, h: 0 };
      offen.delete(k);
      r.h += FELD; reihe.set(k, r);
    }
    waende.push(...offen.values());
    offen = reihe;
  }
  return waende;
}
