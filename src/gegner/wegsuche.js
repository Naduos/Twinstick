// Findet Wege um Wände und Einrichtung herum. Eine Karte mit Entfernungen zu den Spielern gilt für alle
// Gegner gemeinsam, deshalb kosten viele Gegner kaum mehr als einer.
import { haeltSchuss, imWeg, inWand } from '../kern/kollision.js';

const FELD = 24;           // Kantenlänge eines Feldes in Pixeln
const WEITE = 64;          // Felder in jede Richtung um die Spieler
const BREITE = 2 * WEITE + 1;
const PLATZ = 18;          // so viel Abstand zur Wand braucht ein Weg
const WEIT_WEG = 0x3fffffff;
const NACHBARN = [[1, 0, 10], [-1, 0, 10], [0, 1, 10], [0, -1, 10], [1, 1, 14], [1, -1, 14], [-1, 1, 14], [-1, -1, 14]];

const mitte = (i) => (i + 0.5) * FELD;
const feld = (v) => Math.floor(v / FELD);

// Nur Zwischenspeicher: Alles hier lässt sich jederzeit aus dem Spielstand neu berechnen.
const speicher = new WeakMap();
function speicherFuer(z) {
  let s = speicher.get(z.welt.waende);
  if (s?.einrichtung !== z.einrichtung) speicher.set(z.welt.waende, (s = { einrichtung: z.einrichtung, frei: new Map(), schluessel: '', karte: null }));
  return s;
}

function istFrei(z, s, i, j) {
  const k = i * 100003 + j;
  let f = s.frei.get(k);
  if (f === undefined) {
    const x = mitte(i), y = mitte(j);
    f = x > 0 && y > 0 && x < z.welt.breite && y < z.welt.hoehe && !imWeg(z, x, y, PLATZ);
    s.frei.set(k, f);
  }
  return f;
}

function berechne(z, s, ziele) {
  const i0 = Math.floor(ziele.reduce((a, t) => a + t.i, 0) / ziele.length) - WEITE;
  const j0 = Math.floor(ziele.reduce((a, t) => a + t.j, 0) / ziele.length) - WEITE;
  const weit = new Int32Array(BREITE * BREITE).fill(WEIT_WEG);
  const eimer = Array.from({ length: 15 }, () => []);
  let offen = 0;
  const lege = (i, j, w) => {
    const a = i - i0, b = j - j0;
    if (a < 0 || b < 0 || a >= BREITE || b >= BREITE) return;
    const n = b * BREITE + a;
    if (w >= weit[n]) return;
    weit[n] = w; eimer[w % 15].push(n, w); offen++;
  };
  for (const t of ziele) lege(t.i, t.j, 0);
  for (let w = 0; offen > 0; w++) {
    const e = eimer[w % 15];
    for (let q = 0; q < e.length; q += 2) {
      offen--;
      const n = e[q];
      if (weit[n] !== e[q + 1]) continue;
      const i = (n % BREITE) + i0, j = Math.floor(n / BREITE) + j0;
      for (const [di, dj, kosten] of NACHBARN) {
        if (!istFrei(z, s, i + di, j + dj)) continue;
        // Nicht schräg um eine Ecke schneiden.
        if (di && dj && !(istFrei(z, s, i + di, j) && istFrei(z, s, i, j + dj))) continue;
        lege(i + di, j + dj, w + kosten);
      }
    }
    e.length = 0;
  }
  return { i0, j0, weit };
}

// Merkt sich 6 Mal pro Sekunde, wo die Spieler stehen.
export function merkeZiele(z, spieler) {
  if (z.schritt % 10 && z.gegnerZiele.length) return;
  z.gegnerZiele = spieler.map((s) => ({ i: feld(s.x), j: feld(s.y) }));
}

// Richtung (Länge 1) auf dem kürzesten Weg zum nächsten Spieler, oder null.
export function wegZumSpieler(z, g) {
  if (!z.gegnerZiele.length) return null;
  const s = speicherFuer(z);
  const schluessel = z.gegnerZiele.map((t) => `${t.i},${t.j}`).join(';');
  if (s.schluessel !== schluessel) { s.karte = berechne(z, s, z.gegnerZiele); s.schluessel = schluessel; }
  const { i0, j0, weit } = s.karte;
  const i = feld(g.x), j = feld(g.y);
  let bestes = WEIT_WEG, ziel = null;
  for (const [di, dj, kosten] of NACHBARN) {
    const a = i + di - i0, b = j + dj - j0;
    if (a < 0 || b < 0 || a >= BREITE || b >= BREITE) continue;
    if (di && dj && !(istFrei(z, s, i + di, j) && istFrei(z, s, i, j + dj))) continue;
    const w = weit[b * BREITE + a] + kosten;
    if (w < bestes) { bestes = w; ziel = { x: mitte(i + di), y: mitte(j + dj) }; }
  }
  return ziel && richtung(g, ziel);
}

export function richtung(von, nach) {
  const x = nach.x - von.x, y = nach.y - von.y;
  const l = Math.sqrt(x * x + y * y);
  return l === 0 ? { x: 1, y: 0 } : { x: x / l, y: y / l };
}

export const abstand = (a, b) => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);

function linie(z, a, b, radius, belegt) {
  const d = abstand(a, b);
  const teile = Math.max(1, Math.ceil(d / Math.max(8, radius)));
  for (let n = 1; n <= teile; n++) {
    if (belegt(z, a.x + ((b.x - a.x) * n) / teile, a.y + ((b.y - a.y) * n) / teile, radius)) return false;
  }
  return true;
}

// Passt ein Kreis mit diesem Radius auf gerader Linie von a nach b? Nur Wände zählen.
export const linieFrei = (z, a, b, radius) => linie(z, a, b, radius, inWand);

// Kann man dort geradeaus fahren? Auch Einrichtung steht im Weg.
export const wegFrei = (z, a, b, radius) => linie(z, a, b, radius, imWeg);

// Kommt ein Schuss dort durch? Über niedrige Einrichtung fliegt er hinweg.
export const schussHaelt = (z, x, y, radius) => inWand(z, x, y, radius) || haeltSchuss(z, x, y, radius) !== null;
export const schussFrei = (z, a, b, radius) => linie(z, a, b, radius, schussHaelt);
