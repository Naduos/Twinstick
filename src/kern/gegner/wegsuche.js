// Findet Wege um Wände und Einrichtung herum. Eine Karte mit Entfernungen zu den Spielern gilt für alle
// Gegner gemeinsam, deshalb kosten viele Gegner kaum mehr als einer.
import { haeltSchuss, imWeg, inWand } from '../kollision.js';

const FELD = 24;           // Kantenlänge eines Feldes in Pixeln
const WEITE = 64;          // Felder in jede Richtung um die Spieler
const BREITE = 2 * WEITE + 1;
const PLATZ = 18;          // so viel Abstand zur Wand braucht ein Weg
const WEIT_WEG = 0x3fffffff;
const NACHBARN = [[1, 0, 10], [-1, 0, 10], [0, 1, 10], [0, -1, 10], [1, 1, 14], [1, -1, 14], [-1, 1, 14], [-1, -1, 14]];

const mitte = (i) => (i + 0.5) * FELD;
const feld = (v) => Math.floor(v / FELD);

// Nur Zwischenspeicher: Alles hier lässt sich jederzeit aus dem Spielstand neu berechnen.
// frei: pro Feld der ganzen Map 0 = noch nicht nachgesehen, 1 = frei, 2 = belegt
const speicher = new WeakMap();
function speicherFuer(z) {
  const { breite, hoehe, waende } = z.welt, { einrichtung } = z;
  let s = speicher.get(z);
  if (s?.waende === waende && s.anzahl === waende.length && s.einrichtung === einrichtung) return s;
  const b = Math.ceil(breite / FELD), h = Math.ceil(hoehe / FELD);
  // Geht eine Tür zu oder ein Fass kaputt, sieht er nur rund um diese Stelle neu nach.
  if (!s || s.breite !== breite || s.hoehe !== hoehe || !vergissUmgebung(s, z)) s = { breite, hoehe, b, h, frei: new Uint8Array(b * h) };
  Object.assign(s, { waende, anzahl: waende.length, einrichtung, schluessel: '', karte: null });
  speicher.set(z, s);
  return s;
}

const HOECHSTENS = 60;     // ändert sich mehr auf einmal, ist es eine andere Map

function unterschied(alt, neu) {
  if (alt === neu) return [];
  const a = new Set(alt), n = new Set(neu);
  return [...alt.filter((o) => !n.has(o)), ...neu.filter((o) => !a.has(o))];
}

function vergissUmgebung(s, z) {
  if (s.waende === z.welt.waende && s.anzahl !== s.waende.length) return false;       // jemand hat eine Wand in dieselbe Liste gelegt
  const waende = unterschied(s.waende, z.welt.waende), dinge = unterschied(s.einrichtung, z.einrichtung);
  if (waende.length + dinge.length > HOECHSTENS) return false;
  const kaesten = [...waende, ...dinge.map((d) => {
    const b = d.b ?? 2 * d.radius, h = d.h ?? 2 * d.radius;
    return { x: d.x - b / 2, y: d.y - h / 2, b, h };
  })];
  const grenze = (v, bis) => Math.max(0, Math.min(bis, v));
  for (const k of kaesten) {
    const i0 = grenze(feld(k.x - PLATZ) - 1, s.b), i1 = grenze(feld(k.x + k.b + PLATZ) + 2, s.b);
    const j0 = grenze(feld(k.y - PLATZ) - 1, s.h), j1 = grenze(feld(k.y + k.h + PLATZ) + 2, s.h);
    for (let j = j0; j < j1; j++) s.frei.fill(0, j * s.b + i0, j * s.b + i1);
  }
  return true;
}

function istFrei(z, s, i, j) {
  if (i < 0 || j < 0 || i >= s.b || j >= s.h) return false;
  const k = j * s.b + i;
  if (!s.frei[k]) {
    const x = mitte(i), y = mitte(j);
    s.frei[k] = x < s.breite && y < s.hoehe && !imWeg(z, x, y, PLATZ) ? 1 : 2;
  }
  return s.frei[k] === 1;
}

// Entfernung zum nächsten Ziel für alle Felder rundherum. Kosten sind höchstens 14, darum reichen 15 Eimer.
const eimer = Array.from({ length: 15 }, () => []);
function berechne(z, s, ziele) {
  const i0 = Math.floor(ziele.reduce((a, t) => a + t.i, 0) / ziele.length) - WEITE;
  const j0 = Math.floor(ziele.reduce((a, t) => a + t.j, 0) / ziele.length) - WEITE;
  const weit = new Int32Array(BREITE * BREITE).fill(WEIT_WEG);
  let offen = 0;
  for (const e of eimer) e.length = 0;
  for (const t of ziele) {
    const a = t.i - i0, b = t.j - j0;
    if (a < 0 || b < 0 || a >= BREITE || b >= BREITE || !weit[b * BREITE + a]) continue;
    weit[b * BREITE + a] = 0; eimer[0].push(b * BREITE + a, 0); offen++;
  }
  for (let w = 0; offen > 0; w++) {
    const e = eimer[w % 15];
    for (let q = 0; q < e.length; q += 2) {
      offen--;
      const n = e[q];
      if (weit[n] !== e[q + 1]) continue;
      const a = n % BREITE, b = (n - a) / BREITE, i = a + i0, j = b + j0;
      const rechts = istFrei(z, s, i + 1, j), links = istFrei(z, s, i - 1, j), unten = istFrei(z, s, i, j + 1), oben = istFrei(z, s, i, j - 1);
      for (let r = 0; r < 8; r++) {
        const di = NACHBARN[r][0], dj = NACHBARN[r][1], kosten = NACHBARN[r][2];
        // Nicht schräg um eine Ecke schneiden.
        if (di && !(di > 0 ? rechts : links)) continue;
        if (dj && !(dj > 0 ? unten : oben)) continue;
        const na = a + di, nb = b + dj;
        if (na < 0 || nb < 0 || na >= BREITE || nb >= BREITE) continue;
        const m = nb * BREITE + na, neu = w + kosten;
        if (neu >= weit[m] || (di && dj && !istFrei(z, s, i + di, j + dj))) continue;
        weit[m] = neu; eimer[neu % 15].push(m, neu); offen++;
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
