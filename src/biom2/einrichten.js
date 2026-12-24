// Verteilt die Raumtypen auf die Lichtungen und stellt hinein, was dazugehört.
//   lichtung    normal: ein paar Pilze, Pflanzen und Gefahren
//   riesig      so groß wie drei bis vier Bildschirme, mit Dickichtinseln und vielen Riesenpilzen
//   pilzkreis   Schatzraum: ein Ring aus Pilzen um die Truhen, immer ein Türraum
//   dorf        düsteres Aliendorf aus Pilzhütten, 1 bis 2 pro Level, mit deutlich mehr Gegnern
//   garten      Alien-Garten mit vielen Schnappern
//   teich       Wasser in der Mitte: nicht befahrbar, aber man schießt darüber
//   ruine       Mauern und Säulen auf Steinplatten
//   sporenfeld  viele Sporenpilze, die versetzt ausstoßen
//   absturz     ein zerbrochenes Raumschiff
import { inWand } from '../kern/kollision.js';
import { ellipse } from '../kern/formen.js';
import { waehle, zufall, zufallGanz } from '../kern/zufall.js';
import { ding, umkreis } from './dinge.js';
import { NORMALE, weitVon } from './plan.js';
import { ZYKLUS } from './sporen.js';

const GASSE = 76;                                    // der größte Gegner ist 62 breit und passt überall durch
const BILD = 1280 * 720;
const RIESEN = ['riesenpilz', 'riesenpilzPink', 'riesenpilzBlau'];

export const bildschirme = (l) => (3.14 * l.rx * l.ry) / BILD;

// Der Schatzraum liegt möglichst in einer Sackgasse. Dörfer brauchen Platz.
export function verteileTypen(q, plan) {
  const ausgang = plan.baeume.find((b) => b.zweck === 'ausgang').raum;
  let offen = plan.lichtungen.filter((l) => l.id !== 0 && !l.riesig);
  const nimm = (typ, l) => { l.typ = typ; offen = offen.filter((o) => o !== l); };
  for (const l of plan.lichtungen) l.typ = l.riesig ? 'riesig' : 'lichtung';
  const frei = offen.filter((l) => l.id !== ausgang), enden = frei.filter((l) => l.tore.length === 1);
  if (!frei.length) return;
  nimm('pilzkreis', waehle(q, enden.length ? enden : frei));
  for (let n = zufallGanz(q, 1, 2); n > 0; n--) {
    const gross = offen.filter((l) => l.id !== ausgang).sort((a, b) => bildschirme(b) - bildschirme(a)).slice(0, 2);
    if (gross.length) nimm('dorf', waehle(q, gross));
  }
  const ruhig = ['teich', 'ruine', 'absturz'], wild = ['garten', 'sporenfeld'];
  for (const typ of [...wild, ...ruhig]) {           // vor dem Ausgang keine Lichtung voller Gefahren
    const liste = offen.filter((l) => l.id !== ausgang || ruhig.includes(typ));
    if (liste.length) nimm(typ, waehle(q, liste));
  }
}

function neuerEinrichter(q, welt, l, gelaende) {
  const gestellt = [];                               // { x, y, r, art }
  const tore = l.tore.map((t) => { const n = NORMALE[t.seite]; return [60, 170, 280].map((w) => ({ x: t.x - n.x * w, y: t.y - n.y * w, r: t.halb + 45 })); }).flat();
  const drin = (x, y) => x > l.x && y > l.y && x < l.x + l.b && y < l.y + l.h;
  // abstand: so viel Platz bleibt zu anderen Dingen, wand: so viel bis zum Dickicht
  const frei = (x, y, r, abstand = GASSE, wand = GASSE) => drin(x, y) && !inWand({ welt }, x, y, r + wand)
    && tore.every((t) => weitVon(t, { x, y }) > t.r + r) && gestellt.every((g) => weitVon(g, { x, y }) > g.r + r + abstand);
  const e = {
    q, l, welt, gelaende, frei,
    sperre: ({ x, y, radius }) => gestellt.push({ x, y, r: radius }),
    stelle(art, x, y, viertel = 0) {
      const d = ding(art, x, y, viertel);
      if (art === 'sporenpilz') d.takt = zufallGanz(q, 0, ZYKLUS - 1);
      gestellt.push({ x, y, r: umkreis(art), art });
      welt.einrichtung.push(d);
      return d;
    },
    versuche: (art, x, y, viertel = 0, abstand = GASSE) => (frei(x, y, umkreis(art), abstand) ? e.stelle(art, x, y, viertel) : null),
    irgendwo(anzahl, arten, mehr = {}) {
      let n = Math.floor(anzahl) + (zufall(q) < anzahl % 1 ? 1 : 0);
      for (let v = 0; v < 60 && n > 0; v++) {
        const x = l.x + zufall(q) * l.b, y = l.y + zufall(q) * l.h, art = waehle(q, arten);
        if (e.versuche(art, x, y, zufallGanz(q, 0, 3), mehr.abstand)) n--;
      }
    },
    // Dicht am Dickicht: von der Mitte aus nach außen, bis es am Rand anstößt
    amRand(anzahl, arten) {
      for (let v = 0, n = Math.round(anzahl); v < 40 && n > 0; v++) {
        const dx = zufall(q) * 2 - 1, dy = zufall(q) * 2 - 1, w = Math.sqrt(dx * dx + dy * dy) || 1, art = waehle(q, arten), r = umkreis(art);
        let x = l.mx, y = l.my;
        while (drin(x, y) && !inWand({ welt }, x, y, r * 0.7)) { x += (dx / w) * 8; y += (dy / w) * 8; }
        if (frei(x, y, r, GASSE, -r)) { e.stelle(art, x, y, zufallGanz(q, 0, 3)); n--; }
      }
    },
    natur(viel = 1) {
      const a = bildschirme(l) * viel;
      e.irgendwo(1.6 * a, RIESEN);
      e.irgendwo(1.6 * a, ['pilzgruppe', 'alienknolle', 'stamm']);
      e.irgendwo(1.5 * a, ['pilz', 'pilzBlau', 'alienblume']);
      e.amRand(4 * a, ['pilz', 'pilzBlau', 'alienblume', 'pilzgruppe', 'alienknolle']);
    },
    gefahren(schnapper, sporen) { e.irgendwo(sporen, ['sporenpilz']); e.irgendwo(schnapper, ['schnapper']); },
  };
  return e;
}

const TYPEN = {
  lichtung(e) { e.gefahren(0.8, 0.8); e.natur(); },
  riesig(e) { e.gefahren(2.4, 2.4); e.natur(0.9); },
  pilzkreis(e) {
    const { mx, my } = e.l, punkte = ellipse(mx, my, 185, 170, 2);
    for (const [x, y] of [[-66, -40], [66, -40], [0, 50]]) e.stelle('truhe', mx + x, my + y);
    punkte.forEach((p, i) => e.stelle(i % 2 ? 'pilz' : 'pilzBlau', p.x, p.y));
    e.amRand(2, ['truhe']);
    e.natur(0.7);
  },
  dorf(e) {
    const { q, l, gelaende } = e, mitte = { x: l.mx, y: l.my };
    gelaende.duester.push({ ...mitte, radius: Math.max(l.rx, l.ry) + 60 });
    e.stelle('feuerstelle', l.mx, l.my);
    const huetten = zufallGanz(q, 4, 5);
    let n = 0;
    for (let v = 0; v < 120 && n < huetten; v++) {
      const x = l.x + zufall(q) * l.b, y = l.y + zufall(q) * l.h;
      if (weitVon({ x, y }, mitte) > 230 && e.versuche('huette', x, y)) n++;
    }
    for (const p of ellipse(l.mx, l.my, 125, 125, 1)) if (zufall(q) < 0.6) e.stelle('pfahl', p.x, p.y);
    e.irgendwo(3, ['pfahl']);
    e.irgendwo(2, ['knochen']);
    e.amRand(5, ['pfahl', 'knochen', 'alienknolle']);
  },
  garten(e) {
    const a = bildschirme(e.l);
    e.irgendwo(3 + 2.5 * a, ['schnapper']);
    e.irgendwo(3 + 2 * a, ['alienblume', 'alienknolle']);
    e.irgendwo(1, RIESEN);
    e.amRand(7, ['alienblume', 'alienknolle', 'alienblume']);
  },
  teich(e) {
    const { q, l, gelaende, welt } = e, klein = Math.min(l.rx, l.ry), kreise = [{ x: l.mx, y: l.my, radius: klein * 0.36 }];
    for (let v = 0; v < 30 && kreise.length < 5; v++) {
      const v0 = waehle(q, kreise), t = { x: v0.x + (zufall(q) - 0.5) * klein, y: v0.y + (zufall(q) - 0.5) * klein * 0.7, radius: klein * (0.18 + zufall(q) * 0.12) };
      const w = weitVon(v0, t);
      if (w > v0.radius * 0.4 && w < v0.radius + t.radius * 0.4 && !inWand({ welt }, t.x, t.y, t.radius + 110) && e.frei(t.x, t.y, t.radius, -999, 0)) kreise.push(t);
    }
    for (const k of kreise) {
      const t = { x: Math.round(k.x), y: Math.round(k.y), radius: Math.round(k.radius) };
      gelaende.teiche.push(t);
      welt.einrichtung.push({ art: 'teich', ...t, hoch: false });
      e.sperre(t);
    }
    e.gefahren(0.6, 0.4);
    e.amRand(9, ['pilz', 'pilzBlau', 'alienblume', 'pilzgruppe']);
    e.irgendwo(1, ['stamm', 'pilzgruppe']);
  },
  ruine(e) {
    const { q, l, gelaende } = e, S = 128, nb = Math.max(2, Math.min(4, Math.floor((l.rx * 1.15) / S))), nh = Math.max(2, Math.min(3, Math.floor((l.ry * 1.1) / S)));
    const x0 = l.mx - (nb * S) / 2, y0 = l.my - (nh * S) / 2;
    gelaende.platten.push({ x: x0 - 50, y: y0 - 50, b: nb * S + 100, h: nh * S + 100 });
    // Die Mauern stehen auf dem Rand eines Rechtecks, höchstens zwei Stücke hängen zusammen.
    const seite = (n, ort, viertel) => { let reihe = 0; for (let i = 0; i < n; i++) { if (reihe < 2 && zufall(q) < 0.62) { reihe++; const p = ort(i); if (e.frei(p.x, p.y, 64, -999, 40)) e.stelle('mauer', p.x, p.y, viertel); } else reihe = 0; } };
    for (const y of [y0, y0 + nh * S]) seite(nb, (i) => ({ x: x0 + (i + 0.5) * S, y }), 0);
    for (const x of [x0, x0 + nb * S]) seite(nh, (i) => ({ x, y: y0 + (i + 0.5) * S }), 1);
    for (const [u, v] of [[0.27, 0.3], [0.73, 0.3], [0.27, 0.7], [0.73, 0.7]]) if (zufall(q) < 0.75) e.versuche('saeule', x0 + u * nb * S, y0 + v * nh * S, 0, 78);
    e.gefahren(0.7, 0.4);
    e.irgendwo(2, ['pilzgruppe', 'pilz', 'alienknolle']);
    e.amRand(6, ['pilz', 'pilzBlau', 'alienblume', 'saeule']);
  },
  sporenfeld(e) {
    const a = bildschirme(e.l);
    e.irgendwo(5 + 4 * a, ['sporenpilz'], { abstand: 95 });
    e.irgendwo(2, ['pilzgruppe', 'stamm']);
    e.amRand(6, ['pilz', 'pilzBlau', 'alienblume']);
  },
  absturz(e) {
    const { q, l, gelaende } = e, r = zufall(q) < 0.5 ? 1 : -1;
    e.stelle('rumpf', l.mx - 40 * r, l.my, r > 0 ? 0 : 2);
    e.versuche('triebwerk', l.mx + 260 * r, l.my + 60, r > 0 ? 0 : 2);
    e.versuche('triebwerk', l.mx + 130 * r, l.my - 210, 1);
    gelaende.schneisen.push({ halb: 105, punkte: [{ x: l.mx - l.rx * 0.8 * r, y: l.my - 40 }, { x: l.mx, y: l.my }, { x: l.mx + l.rx * 0.6 * r, y: l.my + 40 }] });
    e.gefahren(0.7, 0.7);
    e.natur(0.6);
  },
};

// Stellt alles auf und trägt es in welt.einrichtung ein.
export function richteEin(q, welt, plan) {
  for (const l of plan.lichtungen) {
    const e = neuerEinrichter(q, welt, l, welt.gelaende);
    TYPEN[l.typ](e);
  }
}
