// Stellt Gruppen in einem Raum auf: an die Wand, frei oder in die Mitte.
// Zwischen zwei Gruppen passt immer der größte Gegner durch, und Türen bleiben frei.
import { zufall, zufallGanz } from '../kern/zufall.js';
import { imWeg, inWand } from '../kern/kollision.js';
import { FELD } from './raster.js';
import { ding } from './dinge.js';
import { dreh } from './gruppen.js';

export const GASSE = 76;           // so breit ist der Weg zwischen zwei Gruppen mindestens, der größte Gegner ist 62 breit
const VOR_TUER = 130, NEBEN_TUER = 20;
const DICK = 31;                   // Radius des größten Gegners
const BILD = 1280 * 720;
export const HINTEN = [{ x: 0, y: -1 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }];   // dort ist die Wand bei viertel 0 bis 3

const beruehrt = (a, b, luft = 0) => a.x < b.x + b.b + luft && b.x < a.x + a.b + luft && a.y < b.y + b.h + luft && b.y < a.y + a.h + luft;
export const kasten = (x, y, b, h) => ({ x: x - b / 2, y: y - h / 2, b, h });

// Ist im Rechteck nirgends Wand?
export function ohneWand(welt, r) {
  const nb = Math.max(1, Math.ceil((r.b - 16) / 16)), nh = Math.max(1, Math.ceil((r.h - 16) / 16));
  for (let j = 0; j <= nh; j++) {
    for (let i = 0; i <= nb; i++) {
      if (inWand({ welt }, r.x + 8 + ((r.b - 16) * i) / nb, r.y + 8 + ((r.h - 16) * j) / nh, 7.9)) return false;
    }
  }
  return true;
}

// Platz vor einer Tür, der frei bleibt. seite wie bei raum.tueren.
function vorTuer({ x, y, b, h, seite }) {
  const [dx, dy] = [[-1, 0], [0, -1], [1, 0], [0, 1]][seite];
  return {
    x: x + Math.min(0, dx * VOR_TUER) - (dx ? 0 : NEBEN_TUER), b: b + (dx ? VOR_TUER : 2 * NEBEN_TUER),
    y: y + Math.min(0, dy * VOR_TUER) - (dy ? 0 : NEBEN_TUER), h: h + (dy ? VOR_TUER : 2 * NEBEN_TUER),
  };
}

export function neuerEinrichter(q, welt, r) {
  const sperren = r.tueren.map(vorTuer);
  const gestellt = [];             // { x, y, b, h, dinge, baender }
  const drin = (k) => k.x >= r.x - 1 && k.y >= r.y - 1 && k.x + k.b <= r.x + r.b + 1 && k.y + k.h <= r.y + r.h + 1;
  const frei = (k) => drin(k) && !sperren.some((s) => beruehrt(k, s)) && !gestellt.some((g) => beruehrt(k, g, GASSE));

  function stelle(g, x, y, viertel) {
    const k = { ...kasten(x, y, viertel % 2 ? g.h : g.b, viertel % 2 ? g.b : g.h), dinge: [], baender: [] };
    for (const t of g.teile) {
      const p = dreh(t.x, t.y, viertel), v = (t.viertel + viertel) % 4;
      if (t.art === 'foerderband') k.baender.push({ x: x + p.x, y: y + p.y, viertel: v });
      else k.dinge.push(ding(t.art, x + p.x, y + p.y, v));
    }
    gestellt.push(k);
    return k;
  }

  const e = {
    q, raum: r, welt, gestellt, sperren,
    groesse: r.flaeche / BILD,     // in Bildschirmen, 0,5 bis 2

    // Mit dem Rücken an eine Wand. Gibt null zurück, wenn kein Platz ist.
    anWand(g, versuche = 30) {
      for (let n = 0; n < versuche; n++) {
        const viertel = zufallGanz(q, 0, 3), { x: dx, y: dy } = HINTEN[viertel];
        const b = viertel % 2 ? g.h : g.b, h = viertel % 2 ? g.b : g.h;
        if (b > r.b || h > r.h) continue;
        let x = r.x + b / 2 + Math.round(zufall(q) * (r.b - b)), y = r.y + h / 2 + Math.round(zufall(q) * (r.h - h));
        const passt = () => { const k = kasten(x, y, b, h); return drin(k) && ohneWand(welt, k); };
        if (!passt()) continue;
        for (const weite of [FELD, 8, 1]) {          // bis an die Wand schieben
          while (passt()) { x += dx * weite; y += dy * weite; }
          x -= dx * weite; y -= dy * weite;
        }
        const k = kasten(x, y, b, h);
        if (!frei(k) || !inWand({ welt }, x + (dx * b) / 2, y + (dy * h) / 2, 40)) continue;
        return stelle(g, x, y, viertel);
      }
      return null;
    },

    // Mitten im Raum, rundherum kommt man vorbei. nah: so nah wie möglich an der Raummitte.
    frei(g, versuche = 30, nah = false) {
      for (let n = 0; n < versuche; n++) {
        const viertel = zufallGanz(q, 0, 3), weite = nah ? n / versuche : 1;
        const b = viertel % 2 ? g.h : g.b, h = viertel % 2 ? g.b : g.h;
        const x = Math.round(r.x + r.b / 2 + (zufall(q) - 0.5) * weite * r.b), y = Math.round(r.y + r.h / 2 + (zufall(q) - 0.5) * weite * r.h);
        const k = kasten(x, y, b, h);
        if (!frei(k) || !ohneWand(welt, kasten(x, y, b + 2 * GASSE, h + 2 * GASSE))) continue;
        return stelle(g, x, y, viertel);
      }
      return null;
    },
    inDieMitte: (g) => e.frei(g, 80, true),

    // Genau hier, ohne Abstand zur Wand zu prüfen
    genau(g, x, y, viertel) {
      const k = kasten(x, y, viertel % 2 ? g.h : g.b, viertel % 2 ? g.b : g.h);
      return frei(k) && ohneWand(welt, k) ? stelle(g, x, y, viertel) : null;
    },
    // Ohne jede Prüfung, zum Beispiel für Fenster in der Wand und Zellen
    fest: stelle,

    // mache() liefert jedes Mal eine neue Gruppe
    mehrmals(anzahl, wie, mache) { for (let n = Math.round(anzahl); n > 0; n--) e[wie](mache()); },
  };
  return e;
}

// Wie viele freie Stellen erreicht der größte Gegner von der ersten Tür aus nicht?
function unerreichbar(welt, r, einrichtung) {
  const S = 20, b = Math.floor(r.b / S) + 1, h = Math.floor(r.h / S) + 1, z = { welt, einrichtung };
  const frei = new Uint8Array(b * h);
  const { x: tx, y: ty, b: tb, h: th } = r.tueren[0], zurTuer = (x, y) => (x - tx - tb / 2) ** 2 + (y - ty - th / 2) ** 2;
  let anzahl = 0, start = 0, nah = Infinity;
  for (let n = 0; n < frei.length; n++) {
    const x = r.x + (n % b) * S, y = r.y + Math.floor(n / b) * S;
    if (imWeg(z, x, y, DICK)) continue;
    frei[n] = 1; anzahl++;
    if (zurTuer(x, y) < nah) { nah = zurTuer(x, y); start = n; }
  }
  const schlange = [start];
  frei[start] = 0;
  for (let i = 0; i < schlange.length; i++) {
    const n = schlange[i], x = n % b;
    for (const m of [x > 0 ? n - 1 : -1, x < b - 1 ? n + 1 : -1, n - b, n + b]) if (frei[m]) { frei[m] = 0; schlange.push(m); }
  }
  return anzahl - schlange.length;
}

// Trägt alles in die Map ein. Was den Weg versperrt, kommt vorher weg.
export function uebernimm(e, pruefe = true) {
  let { gestellt } = e;
  const dinge = (liste) => liste.flatMap((k) => k.dinge);
  if (pruefe) {
    const vorher = unerreichbar(e.welt, e.raum, []);         // enge Ecken gibt es manchmal auch im leeren Raum
    const passt = (liste) => unerreichbar(e.welt, e.raum, dinge(liste)) <= vorher;
    if (!passt(gestellt)) {
      gestellt = [];
      for (const k of e.gestellt) if (passt([...gestellt, k])) gestellt.push(k);
    }
  }
  e.welt.einrichtung.push(...dinge(gestellt));
  e.welt.foerderbaender.push(...gestellt.flatMap((k) => k.baender));
}
