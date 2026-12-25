// Malt die Flächen aus flaechen.js am Boden: heller Rand, wandernde Striche und Glut, in der Farbe des Spielers.
import { system } from './systeme.js';
import { PIXEL, figurAus, maleFigur, maleSchein } from './pixel/bilder.js';
import { REIHEN, SPIELERREIHE, raster, streu } from './pixel/farben.js';

const BILDER = 16, TEMPO = 4;          // so viele Bilder hat eine Runde, jedes ist 4 Schritte zu sehen
const WACHSEN = 9, VERGEHEN = 36;      // Schritte am Anfang und am Ende
const VIELE = 3;                       // ab der vierten Fläche werden alle durchsichtiger, höchstens bis zur Hälfte
const FOLGE = 0.6;                     // so blass sind die Flächen aus einem Nachbeben

function flaechenbild(r, reihe, nr) {
  const g = 2 * r + 2, farben = new Array(g * g).fill(null), F = REIHEN[reihe], um = (nr / BILDER) * 2 * Math.PI;
  const striche = 2 * Math.round((r * Math.PI) / 5);
  for (let i = 0; i < g * g; i++) {
    const px = i % g, py = Math.floor(i / g), dx = px + 0.5 - g / 2, dy = py + 0.5 - g / 2, d = Math.hypot(dx, dy);
    if (d > r) continue;
    if (d > r - 1.6) { farben[i] = F[4]; continue; }
    if (d > r - 4.2) {
      if (Math.floor((Math.atan2(dy, dx) / (2 * Math.PI) + 0.5) * striche + (nr / BILDER) * 2) & 1) farben[i] = F[3];
      continue;
    }
    const welle = Math.sin(d * 0.42 - um) + Math.sin(dx * 0.3 + um) * 0.5 + Math.sin(dy * 0.27 - um) * 0.5;
    if (raster(px, py) < 0.3 + 0.17 * welle) farben[i] = F[welle > 1.05 ? 4 : welle > 0.2 ? 3 : 2];
  }
  for (let i = 0; i < 16; i++) {       // aufsteigende Funken
    const p = (nr / BILDER + streu(i, 1, r)) % 1, w = streu(i, 2, r) * 2 * Math.PI, d = Math.sqrt(streu(i, 3, r)) * Math.max(0, r - 8);
    const x = Math.floor(g / 2 + Math.cos(w) * d), y = Math.floor(g / 2 + Math.sin(w) * d - p * 6), n = p < 0.5 ? 2 : 1;
    for (let k = 0; k < n * n; k++) { const j = (y + Math.floor(k / n)) * g + x + (k % n); if (farben[j] !== undefined) farben[j] = F[p < 0.6 ? 5 : 4]; }
  }
  return { b: g, h: g, farben };
}

function maleFlaechen(ctx, z) {
  const viele = Math.max(0.5, Math.min(1, VIELE / z.flaechen.length));
  for (const f of z.flaechen) {
    const alter = z.schritt - f.ab, rest = f.bis - z.schritt, voll = Math.round(f.radius / PIXEL);
    const r = Math.max(6, Math.round(voll * Math.min(1, Math.ceil(((alter + 1) / WACHSEN) * 3) / 3)));
    const reihe = SPIELERREIHE[z.spieler.find((s) => s.id === f.von)?.platz] ?? 'rot', nr = Math.floor(z.schritt / TEMPO + f.id) % BILDER;
    const stark = Math.min(1, (rest + 1) / VERGEHEN) * (f.folge ? FOLGE : 1) * viele;
    maleSchein(ctx, f.x, f.y, r + 8, reihe, 0.35 * stark);
    ctx.globalAlpha = stark;
    maleFigur(ctx, figurAus(`flaeche/${r}/${reihe}/${nr}`, () => flaechenbild(r, reihe, nr)), f.x, f.y);
    ctx.globalAlpha = 1;
  }
}

system({ name: 'flaechenbild', zeichnen: [{ ebene: 17, male: maleFlaechen }] });
