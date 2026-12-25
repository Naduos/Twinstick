// Der Weg eines Strahls: ein Geschoss, das in einem einzigen Schritt bis zur Wand kommt.
// Er geht durch alle Gegner. Hohe Einrichtung stoppt ihn, mit durchschlag geht er durch so viele Dinge hindurch.
// Mit verfolgen biegt er sich genauso zum Gegner wie ein Geschoss mit demselben tempo.
// Fertige Strahlen stehen in z.strahlen, nur fürs Bild:
//   { id, ab, farbe, breite, aussehen, brennen, frost, splitter, blitz,
//     punkte: Ecken des Wegs, treffer: wo er jemanden trifft, ende: wo er aufhört, außerhalb des Kampfbereichs null }
import { abprallrichtung, haeltSchuss, inWand } from './kollision.js';
import { beschaedige } from './einrichtung.js';
import { neueId } from './schaden.js';

export const STRAHLDAUER = 14;        // Schritte, die man ihn sieht
const STUECK = 8;                     // Pixel, in denen er vorrückt
const MITTE = 4;                      // nur dieser Teil stößt an Wände, damit breite Strahlen nicht hängen bleiben
const HOECHSTENS = 500;               // Stücke, reicht mehrmals über den Bildschirm
const NEUE_SUCHE = 6;                 // Stücke bis zur nächsten Suche, wenn gerade kein Ziel zu sehen ist

const istVorn = (g, o) => (o.x - g.x) * g.richtung.x + (o.y - g.y) * g.richtung.y > 0;

export function dreheZu(g, o, f) {
  const dx = o.x - g.x, dy = o.y - g.y, d = Math.sqrt(dx * dx + dy * dy);
  if (d < 1) return;
  const x = g.richtung.x + (dx / d - g.richtung.x) * f, y = g.richtung.y + (dy / d - g.richtung.y) * f, l = Math.sqrt(x * x + y * y);
  g.richtung = { x: x / l, y: y / l };
}

function zurStrecke(o, a, b) {
  const x = b.x - a.x, y = b.y - a.y, lang = x * x + y * y;
  const t = lang ? Math.max(0, Math.min(1, ((o.x - a.x) * x + (o.y - a.y) * y) / lang)) : 0;
  return Math.sqrt((a.x + x * t - o.x) ** 2 + (a.y + y * t - o.y) ** 2);
}

// Schiebt g bis ans Ende und beschädigt unterwegs Einrichtung. Wer getroffen wird, bekommt noch keinen Schaden.
// ziele: wen er treffen kann, suche(): zu wem er sich biegt, nochDa(g): ist er noch im Kampfbereich?
// Gibt { punkte, treffer: [{ ziel, x, y, richtung, durchDing, aussen }], ende } zurück.
// durchDing: erst hinter Einrichtung getroffen, aussen: nur weil er breiter als g.grundbreite ist
export function verfolgeStrahl(z, g, { ziele, suche, nochDa }) {
  const punkte = [{ x: g.x, y: g.y }], treffer = [], durch = [];
  let ziel = null, sucheAb = 0, ende = null, vorher = { x: g.x, y: g.y };
  for (let i = 0; i < HOECHSTENS && nochDa(g); i++) {
    if (!g.durchWaende) {
      if (inWand(z, g.x, g.y, MITTE)) {
        if (g.abprallen <= 0) { ende = vorher; break; }
        g.abprallen--;
        g.richtung = abprallrichtung(z, g.x, g.y, MITTE, g.richtung);
        g.x = vorher.x; g.y = vorher.y;
        punkte.push(vorher);
      }
      const ding = haeltSchuss(z, g.x, g.y, MITTE);
      if (ding && !durch.includes(ding.id)) {
        beschaedige(z, ding, g);
        if (durch.length >= g.durchschlag) { ende = vorher; break; }
        durch.push(ding.id);
      }
    }
    for (const o of ziele) {
      if (o.tot || g.schon.includes(o.id) || (o.x - g.x) ** 2 + (o.y - g.y) ** 2 >= (g.strahl + o.radius) ** 2) continue;
      g.schon.push(o.id);
      treffer.push({ ziel: o, x: g.x, y: g.y, richtung: g.richtung, durchDing: durch.length > 0, aussen: false });
    }
    if (g.verfolgen > 0) {
      if (ziel && (g.schon.includes(ziel.id) || !istVorn(g, ziel))) { ziel = null; sucheAb = i; }
      if (!ziel && i >= sucheAb) { ziel = suche(); sucheAb = i + NEUE_SUCHE; }
      if (ziel) { dreheZu(g, ziel, Math.min(1, (g.verfolgen * STUECK) / g.tempo)); punkte.push({ x: g.x, y: g.y }); }
    }
    vorher = { x: g.x, y: g.y };
    g.x += g.richtung.x * STUECK; g.y += g.richtung.y * STUECK;
  }
  g.x = vorher.x; g.y = vorher.y;
  punkte.push(vorher);
  if (g.grundbreite < g.strahl) for (const t of treffer) t.aussen = !punkte.some((p, i) => i && zurStrecke(t.ziel, punkte[i - 1], p) < g.grundbreite + t.ziel.radius);
  return { punkte, treffer, ende };
}

export function merkeStrahl(z, g, { punkte, treffer, ende }) {
  z.strahlen.push({
    id: neueId(z), ab: z.schritt, farbe: g.farbe, breite: g.strahl, aussehen: g.aussehen,
    brennen: !!g.brennen, frost: !!g.frost, splitter: !!g.splitter, blitz: !!g.blitz,
    punkte, treffer: treffer.map(({ x, y }) => ({ x, y })), ende,
  });
}

export function rechneStrahlen(z) {
  if (z.strahlen.length) z.strahlen = z.strahlen.filter((s) => z.schritt < s.ab + STRAHLDAUER);
}
