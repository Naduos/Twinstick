// Bilder für Gegner, die in Türräumen auftauchen, Bild für Bild gerechnet. Maße in Bildpunkten.
import { REIHEN, UMRISS, raster, streu } from '../../kern/pixel/farben.js';

// farbe(d, u, v, px, py): d = Abstand zur Mitte, u und v = Lage zur Mitte
function runde(g, farbe) {
  const farben = [];
  for (let n = 0; n < g * g; n++) {
    const px = n % g, py = Math.floor(n / g), u = px + 0.5 - g / 2, v = py + 0.5 - g / 2;
    farben.push(farbe(Math.hypot(u, v), u, v, px, py));
  }
  return { b: g, h: g, farben };
}
const winkel = (u, v) => (Math.atan2(v, u) / Math.PI + 1) / 2;      // 0 bis 1 einmal rundherum

// Lichtkreis am Boden: zwei Ringe drehen sich gegeneinander, innen wird es heller. t von 0 bis 1
export const lichtkreis = (r, bild, t) => runde(2 * r + 4, (d, u, v, px, py) => {
  const w = winkel(u, v);
  if (d <= r && d > r - 2) return Math.floor(w * 24 + bild) % 3 < 2 ? REIHEN.mint[bild % 3 ? 4 : 5] : null;
  if (d <= r * 0.62 && d > r * 0.62 - 1.4) return Math.floor(w * 16 - bild + 160) % 4 < 2 ? REIHEN.mint[3] : null;
  if (d < r - 2 && raster(px, py) < 0.12 + t * 0.6 * (1 - d / r) + (streu(px, py + bild * 3, 21) - 0.5) * 0.25) return REIHEN.mint[t > 0.7 ? 4 : 2];
  return null;
});

// Der Gegner ist da: greller Blitz, der nach außen zerfällt
export const blitz = (r, t) => runde(Math.ceil(r * 3.2), (d, u, v, px, py) => {
  const weit = r * (0.9 + 0.65 * t);
  if (Math.abs(d - weit) < 1.4 * (1 - t) + 0.4) return REIHEN.mint[5];
  return d < weit && raster(px, py) < 0.75 * (1 - t * 1.3) ? REIHEN.mint[d < r * 0.6 ? 5 : 4] : null;
});

// Schatten am Boden, der wächst, während jemand von oben kommt. Der rote Rand zeigt, wo es wehtut.
export const fallschatten = (r, t) => runde(2 * r + 4, (d, u, v, px, py) => {
  if (d < r * (0.25 + 0.7 * t) && raster(px, py) < 0.4 + 0.6 * t) return UMRISS;
  if (d <= r && d > r - 1.6) return Math.floor(winkel(u, v) * 36) % 3 < 2 ? REIHEN.rot[4] : null;
  return null;
});

// Dunkler Umriss von oben mit glühenden Düsen, kurz vor der Landung
export const fallend = (r) => runde(2 * r + 2, (d, u, v) => {
  if (d > r) return null;
  if (d > r - 1.2) return UMRISS;
  if (Math.abs(Math.abs(u) - r * 0.5) < r * 0.17 && Math.abs(Math.abs(v) - r * 0.5) < r * 0.17) return REIHEN.feuer[4];
  return REIHEN.kette[u + v < -r * 0.5 ? 3 : u + v > r * 0.6 ? 1 : 2];
});

// Staub rollt nach der Landung nach außen
export const staub = (r, t) => runde(Math.ceil(r * 4), (d, u, v, px, py) => {
  const mitte = r * (0.9 + 0.9 * t), breit = r * 0.38 * (1 - 0.5 * t), beule = (streu(Math.floor(winkel(u, v) * 18), 3, 22) - 0.5) * r * 0.35;
  const nah = 1 - Math.abs(d - mitte - beule) / breit;
  return nah > 0 && raster(px, py) < nah * 1.6 * (1 - t) ? REIHEN.rauch[nah > 0.5 ? 5 : 4] : null;
});

export const LUKE = 34;                              // Kantenlänge einer Bodenluke
// auf = 0 geschlossen bis 1 offen, hoch = 0 bis 1: so weit ist der Aufzug darin oben, r = Größe des Gegners darauf,
// violett = Panzerfarbe ab dem zweiten Abschnitt, wie in gegner/steigerung.js
export function luke(auf, hoch, r, violett = false) {
  const teile = [{ form: 'kasten', b: LUKE - 2, h: LUKE - 2, ecke: 2, farbe: 'metall', ton: 1 }];
  const innen = LUKE - 8, spalt = (innen / 2) * auf;
  teile.push({ form: 'kasten', b: innen, h: innen, farbe: 'kette', ton: 0, flach: true });
  if (hoch > 0) {
    const g = innen * (0.62 + 0.38 * hoch), f = 0.62 + 0.38 * hoch;
    teile.push({ form: 'kasten', b: g, h: g, farbe: 'metall', ton: Math.floor(2 * hoch) });
    teile.push({ form: 'kreis', r: r * f, farbe: violett ? 'violett' : 'gegner', ton: Math.floor((violett ? 2 : 3) * hoch), rund: true });
    teile.push({ form: 'kreis', r: r * f * 0.35, farbe: 'rot', ton: 2 + Math.floor(2 * hoch), flach: true });
  }
  for (const s of [-1, 1]) {                         // zwei Klappen fahren zur Seite in den Rahmen
    const b = innen / 2 - spalt;
    if (b < 0.6) continue;
    const x = s * (innen / 2 - b / 2);
    teile.push({ form: 'kasten', x, b, h: innen, farbe: 'metall', ton: 2, rost: 0.4 });
    if (b > 5) for (const y of [-9, -3, 3, 9]) teile.push({ form: 'kasten', x: s * (innen / 2 - b + 2.2), y, b: 2, h: 3, farbe: 'gelb', ton: 3, flach: true });
  }
  for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    teile.push({ form: 'kasten', x: x * (LUKE / 2 - 3), y: y * (LUKE / 2 - 3), b: 2, h: 2, farbe: auf > 0 ? 'rot' : 'metall', ton: 4, flach: true });
  }
  return teile;
}

// Eine Hälfte einer Raumtür, die Kante zur Mitte ist rechts. zu: rote Lampe, sonst grün.
export function tuerhaelfte(b, zu) {
  const teile = [{ form: 'kasten', b, h: 13, farbe: 'metall', ton: 2, rost: 0.2 }, { form: 'kasten', b: b - 4, h: 4, farbe: 'kette', ton: 0, flach: true }];
  for (let x = b / 2 - 7; x > -b / 2 + 3; x -= 8) teile.push({ form: 'kasten', x, b: 4, h: 4, farbe: 'gelb', ton: 3, flach: true });
  teile.push({ form: 'kasten', x: b / 2 - 0.7, b: 1.4, h: 13, farbe: 'kette', ton: 0, flach: true });
  for (const y of [-4.2, 4.2]) teile.push({ form: 'kasten', x: b / 2 - 5, y, b: 4, h: 1.6, farbe: zu ? 'rot' : 'mint', ton: 4, flach: true });
  return teile;
}
