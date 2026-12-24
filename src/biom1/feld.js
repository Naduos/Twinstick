// Aus einem Bauplan (Liste von Formen) wird ein Feld: Zahlen auf einem Gitter, die sagen, wie weit es bis zum Rand ist.
// Unter 0 ist Boden, über 0 ist Wand. Daraus entstehen Wände, Gebiete und später das Bild, also passt alles zusammen.
//
// Bauplan: { breite, hoehe, saat, weich, formen: [...], inseln: [...], seiten }
//   weich    so rund wachsen Formen ineinander, 0 = gar nicht
//   formen   Boden: { art: 'kasten', x, y, b, h }, { art: 'oval', x, y, rx, ry } (x/y = Mitte)
//            oder { art: 'weg', punkte: [[x, y, r], ...] }. Dazu gebiet (Name) und rau (wie weit der Rand wackelt)
//            naht: true deckt nur die Fuge zwischen zwei Formen zu und gehört zu keinem Gebiet
//   inseln   Fels mitten im Boden, dieselben Formen
//   seiten   nur Level 1: { gebiet: [rechts, unten, links, oben] }, true = Wand der Station: gerade, ohne Wackeln
import { eckwand } from '../kern/formen.js';
import { rauschen } from './rauschen.js';

export const ZELLE = 40;                             // Abstand der Gitterpunkte, zugleich ein Feld der Minimap
const FERN = 400;                                    // weiter weg muss niemand genau rechnen

const wurzel = (x, y) => Math.sqrt(x * x + y * y);

function zurStrecke(x, y, [ax, ay, ar], [bx, by, br]) {
  const u = bx - ax, v = by - ay, l = u * u + v * v;
  const t = l === 0 ? 0 : Math.max(0, Math.min(1, ((x - ax) * u + (y - ay) * v) / l));
  return wurzel(x - ax - t * u, y - ay - t * v) - (ar + (br - ar) * t);
}

const ABSTAND = {
  kasten(f, x, y) {
    const a = Math.max(f.x - x, x - f.x - f.b), b = Math.max(f.y - y, y - f.y - f.h);
    return a > 0 && b > 0 ? wurzel(a, b) : Math.max(a, b);
  },
  oval: (f, x, y) => (wurzel((x - f.x) / f.rx, (y - f.y) / f.ry) - 1) * Math.min(f.rx, f.ry),
  weg(f, x, y) {
    let d = Infinity;
    for (let i = 1; i < f.punkte.length; i++) d = Math.min(d, zurStrecke(x, y, f.punkte[i - 1], f.punkte[i]));
    return d;
  },
};
export const abstandZurForm = (f, x, y) => ABSTAND[f.art](f, x, y);

// Rechteck um eine Form
export function kastenUm(f) {
  if (f.art === 'kasten') return { x0: f.x, y0: f.y, x1: f.x + f.b, y1: f.y + f.h };
  if (f.art === 'oval') return { x0: f.x - f.rx, y0: f.y - f.ry, x1: f.x + f.rx, y1: f.y + f.ry };
  return {
    x0: Math.min(...f.punkte.map(([x, , r]) => x - r)), y0: Math.min(...f.punkte.map(([, y, r]) => y - r)),
    x1: Math.max(...f.punkte.map(([x, , r]) => x + r)), y1: Math.max(...f.punkte.map(([, y, r]) => y + r)),
  };
}

function weichesMinimum(a, b, k) {
  if (!k) return Math.min(a, b);
  const h = Math.max(0, k - Math.abs(a - b)) / k;
  return Math.min(a, b) - (h * h * k) / 4;
}

// Zu welchem Raum eine Stelle in Level 1 gehört, und ob sie auf dessen Stationsseite liegt
export function neueStation(plan) {
  const raeume = plan.formen.filter((f) => f.raum).map((f) => ({ f, k: kastenUm(f) }));
  return (x, y) => {
    let best = null, nah = Infinity;
    for (const r of raeume) {
      if (Math.max(r.k.x0 - x, x - r.k.x1, r.k.y0 - y, y - r.k.y1) >= nah) continue;
      const d = abstandZurForm(r.f, x, y);
      if (d < nah) { nah = d; best = r; }
    }
    const { k } = best, u = (x - (k.x0 + k.x1) / 2) / (k.x1 - k.x0), v = (y - (k.y0 + k.y1) / 2) / (k.y1 - k.y0);
    const ax = Math.max(k.x0 - x, x - k.x1), ay = Math.max(k.y0 - y, y - k.y1);        // außen zählt, wohin es weiter ist
    const quer = ax > 0 || ay > 0 ? ax > ay : Math.abs(u) > Math.abs(v);
    return plan.seiten[best.f.gebiet][quer ? (u > 0 ? 0 : 2) : (v > 0 ? 1 : 3)];
  };
}

export function neuesFeld(plan) {
  const { breite, hoehe, saat, weich, formen, inseln = [] } = plan;
  const b = Math.round(breite / ZELLE), h = Math.round(hoehe / ZELLE), nb = b + 1;
  const werte = new Float64Array(nb * (h + 1)), kaesten = [...formen, ...inseln].map(kastenUm);
  const station = plan.seiten ? neueStation(plan) : null;
  const fern = (k, x, y) => Math.max(k.x0 - x, x - k.x1, k.y0 - y, y - k.y1);
  for (let j = 0; j <= h; j++) {
    for (let i = 0; i <= b; i++) {
      const x = i * ZELLE, y = j * ZELLE, wackel = (rauschen(x / 190, y / 190, saat) - 0.5) * 2 + (rauschen(x / 80, y / 80, saat + 1) - 0.5) * 0.9;
      let d = FERN, glatt = null;
      for (let n = 0; n < formen.length; n++) {
        if (fern(kaesten[n], x, y) > FERN) continue;
        const f = formen[n];
        let e = abstandZurForm(f, x, y);
        if (e > -120 && f.rau) { glatt ??= station ? station(x, y) : false; if (!glatt) e += wackel * f.rau; }
        d = weichesMinimum(d, e, f.hart ? 0 : weich);
      }
      for (let n = 0; n < inseln.length; n++) {
        if (fern(kaesten[formen.length + n], x, y) > FERN) continue;
        d = Math.max(d, -(abstandZurForm(inseln[n], x, y) + wackel * inseln[n].rau));
      }
      werte[j * nb + i] = i && j && i < b && j < h ? d : Math.max(d, 1);              // rundherum ist immer zu
    }
  }
  return { b, h, nb, werte };
}

// Wert zwischen den Gitterpunkten, x und y in der Welt
export function wertBei({ b, h, nb, werte }, x, y) {
  const u = Math.max(0, Math.min(b - 1e-6, x / ZELLE)), v = Math.max(0, Math.min(h - 1e-6, y / ZELLE));
  const i = Math.floor(u), j = Math.floor(v), s = u - i, t = v - j, n = j * nb + i;
  return (werte[n] * (1 - s) + werte[n + 1] * s) * (1 - t) + (werte[n + nb] * (1 - s) + werte[n + nb + 1] * s) * t;
}

// Fasst Zellen mit demselben Namen zu möglichst wenigen Rechtecken zusammen. name(i, j) gibt null, wenn dort nichts ist.
export function rechtecke(b, h, name) {
  const fertig = [];
  let offen = new Map();
  for (let j = 0; j <= h; j++) {
    const reihe = new Map();
    for (let i = 0; j < h && i < b;) {
      const n = name(i, j), von = i++;
      while (i < b && name(i, j) === n) i++;
      if (n === null) continue;
      const k = `${n}/${von}/${i}`, r = offen.get(k) ?? { name: n, x: von * ZELLE, y: j * ZELLE, b: (i - von) * ZELLE, h: 0 };
      offen.delete(k);
      r.h += ZELLE;
      reihe.set(k, r);
    }
    fertig.push(...offen.values());
    offen = reihe;
  }
  return fertig;
}

const RUNDUM = [[0, 0], [1, 0], [1, 1], [0, 1]];

// Volle Zellen werden Rechtecke, am Rand wird jede Zelle dort abgeschnitten, wo das Feld durch 0 geht.
export function waendeAus({ b, h, nb, werte }) {
  const ecken = (i, j) => RUNDUM.map(([a, c]) => werte[(j + c) * nb + i + a]);
  const voll = rechtecke(b, h, (i, j) => (ecken(i, j).every((w) => w > 0) ? 'wand' : null)).map(({ name, ...r }) => r);
  const rand = [];
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < b; i++) {
      const w = ecken(i, j), zu = w.filter((v) => v > 0).length;
      if (zu === 0 || zu === 4) continue;
      const teile = zu === 2 && (w[0] > 0) === (w[2] > 0) ? (w[0] > 0 ? [[0], [2]] : [[1], [3]]) : [[0, 1, 2, 3]];     // zwei Ecken schräg gegenüber
      for (const nur of teile) {
        const punkte = [];
        const setze = (x, y) => { const p = { x: Math.round((i + x) * ZELLE), y: Math.round((j + y) * ZELLE) }, l = punkte.at(-1); if (!l || l.x !== p.x || l.y !== p.y) punkte.push(p); };
        const kante = (k, m) => {
          if ((w[k] > 0) === (w[m] > 0)) return;
          const t = w[k] / (w[k] - w[m]), [ax, ay] = RUNDUM[k], [bx, by] = RUNDUM[m];
          setze(ax + (bx - ax) * t, ay + (by - ay) * t);
        };
        for (let k = 0; k < 4; k++) {
          if (nur.length === 1) { if (k === nur[0]) { kante((k + 3) % 4, k); setze(...RUNDUM[k]); kante(k, (k + 1) % 4); } continue; }
          if (w[k] > 0) setze(...RUNDUM[k]);
          kante(k, (k + 1) % 4);
        }
        while (punkte.length > 1 && punkte[0].x === punkte.at(-1).x && punkte[0].y === punkte.at(-1).y) punkte.pop();
        const flaeche = punkte.reduce((s, p, n) => { const q = punkte[(n + 1) % punkte.length]; return s + p.x * q.y - q.x * p.y; }, 0);
        if (punkte.length > 2 && Math.abs(flaeche) > 2) rand.push(eckwand(punkte));
      }
    }
  }
  return [...voll, ...rand];
}

// Jede Zelle mit Boden gehört zu genau einem Gebiet, dem der nächsten Form. Formen ohne gebiet (Ankunft, Ausgang) lassen eine Lücke.
export function gebieteAus({ b, h, nb, werte }, formen) {
  const boden = (i, j) => RUNDUM.some(([a, c]) => werte[(j + c) * nb + i + a] <= 0);
  const wem = new Array(b * h).fill(null), kaesten = formen.map(kastenUm);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < b; i++) {
      if (!boden(i, j)) continue;
      const x = (i + 0.5) * ZELLE, y = (j + 0.5) * ZELLE;
      let nah = Infinity;
      formen.forEach((f, n) => {
        const k = kaesten[n];
        if (f.naht) return;
        if (Math.max(k.x0 - x, x - k.x1, k.y0 - y, y - k.y1) > nah) return;
        const d = abstandZurForm(f, x, y) - (f.vorrang ?? 0);
        if (d < nah) { nah = d; wem[j * b + i] = f.gebiet ?? null; }
      });
    }
  }
  const gebiete = {};
  for (const { name, ...r } of rechtecke(b, h, (i, j) => wem[j * b + i])) (gebiete[name] ??= []).push(r);
  return gebiete;
}
