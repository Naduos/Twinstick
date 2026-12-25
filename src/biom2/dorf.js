// Das Aliendorf: in der Mitte ein Platz mit dem Schrein, ringsum Häuser, deren Eingänge zum Platz zeigen.
// Straßen verbinden jeden Eingang und jedes Tor mit dem Platz. An den Toren wachen Augen,
// ringsum wächst ein Pflanzenwall, und zwischen den Häusern geht der Wald weiter.
import { ellipse } from '../kern/formen.js';
import { inWand } from '../kern/kollision.js';
import { waehle, zufall, zufallGanz } from '../kern/zufall.js';
import { zurLinie } from './gelaende.js';
import { umkreis } from './dinge.js';
import { NORMALE, weitVon } from './plan.js';

const PLATZ = 185;                                   // Radius des Platzes
const HAEUSER = ['pilzhaus', 'wabenhaus', 'pilzhaus', 'spiralhaus', 'pilzhaus', 'wabenhaus', 'pilzhaus', 'spiralhaus'];

// Richtung von p zur Mitte als Viertel: 0 rechts, 1 unten, 2 links, 3 oben
function zurMitte(p, m) {
  const dx = m.x - p.x, dy = m.y - p.y;
  return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : dy > 0 ? 1 : 3;
}

function gemischt(q, liste) {
  const l = [...liste];
  for (let i = l.length - 1; i > 0; i--) { const j = zufallGanz(q, 0, i); [l[i], l[j]] = [l[j], l[i]]; }
  return l;
}

export function baueDorf(e) {
  const { q, l, gelaende } = e, mitte = { x: l.mx, y: l.my }, strassen = [];
  const strasse = (halb, punkte) => { const s = { halb, punkte: punkte.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y) })) }; strassen.push(s); gelaende.strassen.push(s); };
  const ab = (p, r) => strassen.every((s) => s.punkte.slice(1).every((b, i) => zurLinie(p, s.punkte[i], b) > s.halb + r));
  gelaende.duester.push({ ...mitte, radius: Math.max(l.rx, l.ry) + 60 });
  gelaende.plaetze.push({ ...mitte, radius: PLATZ });
  e.stelle('schrein', mitte.x, mitte.y);
  for (const t of l.tore) {
    const n = NORMALE[t.seite];
    strasse(52, [{ x: t.x, y: t.y }, { x: t.x - n.x * 190, y: t.y - n.y * 190 }, mitte]);
  }

  const setzeHaus = (art, p, luft) => {
    const r = umkreis(art), v = zurMitte(p, mitte), n = NORMALE[v];
    if (weitVon(p, mitte) < PLATZ + r + 36 || !ab(p, r + 4) || !e.frei(p.x, p.y, r, luft, 26)) return false;
    e.stelle(art, p.x, p.y, v);
    strasse(30, [{ x: p.x + n.x * r, y: p.y + n.y * r }, { x: p.x + n.x * (r + 70), y: p.y + n.y * (r + 70) }, mitte]);
    return true;
  };
  const orte = [0.6, 0.74, 0.5].flatMap((f) => gemischt(q, ellipse(mitte.x, mitte.y, l.rx * f, l.ry * f, 8)));
  let haeuser = 0;
  for (const p of orte) if (haeuser < HAEUSER.length && setzeHaus(HAEUSER[haeuser], p, 64)) haeuser++;
  for (let v = 0, n = 4; v < 200 && n > 0; v++) if (setzeHaus('pilzhausKlein', { x: l.x + zufall(q) * l.b, y: l.y + zufall(q) * l.h }, 62)) n--;

  // Was zum Leben im Dorf gehört, alles neben den Straßen
  const daneben = (art, p, viertel = 0, luft = 66, wand = 20) => ab(p, umkreis(art) + 4) && weitVon(p, mitte) > umkreis(art) + 175 && e.frei(p.x, p.y, umkreis(art), luft, wand) && Boolean(e.stelle(art, p.x, p.y, viertel));
  const irgendwo = (art, anzahl, viertel = () => 0) => {
    for (let v = 0, n = anzahl; v < 50 && n > 0; v++) if (daneben(art, { x: l.x + zufall(q) * l.b, y: l.y + zufall(q) * l.h }, viertel())) n--;
  };
  for (const t of l.tore) {
    const n = NORMALE[t.seite], x = t.x - n.x * 175, y = t.y - n.y * 175, w = Math.min(t.halb, 80) + 50;
    for (const s of [-1, 1]) {
      const p = { x: x + n.y * s * w, y: y + n.x * s * w };
      if (e.platz(p.x, p.y, umkreis('wachauge'), 66, 4)) e.stelle('wachauge', p.x, p.y);
    }
  }
  // Pflanzenwall: von der Mitte aus in viele Richtungen bis kurz vor das Dickicht, dicht an dicht, nur die Tore bleiben offen
  const wall = [], r = umkreis('wall');
  for (const p of ellipse(0, 0, 1, 1, 48)) {
    let w = 150;
    while (w < 1200 && !inWand({ welt: e.welt }, mitte.x + p.x * w, mitte.y + p.y * w, r * 0.6)) w += 8;
    const o = { x: mitte.x + p.x * w, y: mitte.y + p.y * w };
    if (!ab(o, r + 14) || l.tore.some((t) => weitVon(t, o) < t.halb + r + 60) || wall.some((v) => weitVon(v, o) < 62) || !e.platz(o.x, o.y, r - 12, -20, -r)) continue;
    wall.push(o);
    e.stelle(waehle(q, ['wall', 'wall', 'wallBluete', 'wallDornen']), o.x, o.y, zufallGanz(q, 0, 3));
  }
  irgendwo('kessel', 2);
  irgendwo('brutbeet', 3, () => zufallGanz(q, 0, 1));
  for (const s of strassen) {                        // Laternen links und rechts der Straßen
    const [a, b] = s.punkte.slice(-2), w = weitVon(a, b) || 1, nx = -(b.y - a.y) / w, ny = (b.x - a.x) / w;
    for (let d = 40, k = 0; d < w - PLATZ; d += 130, k++) {
      const seite = (k % 2 ? 1 : -1) * (s.halb + 26);
      daneben('laterne', { x: a.x + ((b.x - a.x) * d) / w + nx * seite, y: a.y + ((b.y - a.y) * d) / w + ny * seite }, 0, 40);
    }
  }
  irgendwo('pfahl', 3);
  irgendwo('knochen', 2);
  irgendwo('farnbaum', 2);
  for (const art of ['pilzgruppe', 'baumstumpf', 'riesenpilz', 'farn', 'blattpflanze', 'farn', 'alienblume', 'pilzBlau', 'koralle', 'farn', 'blattpflanze', 'pilz']) irgendwo(art, 1, () => zufallGanz(q, 0, 3));
}
