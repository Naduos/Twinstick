// Verteilt die Raumtypen auf die Lichtungen und stellt hinein, was dazugehört.
//   lichtung    normal: ein paar Pilze, Pflanzen und Gefahren
//   riesig      so groß wie drei bis vier Bildschirme, mit Dickichtinseln und vielen Riesenpilzen
//   pilzkreis   Schatzraum: ein Ring aus Pilzen um die Truhen, immer ein Türraum
//   dorf        düsteres Aliendorf, 1 bis 2 pro Level, mit deutlich mehr Gegnern, siehe dorf.js
//   garten      Alien-Garten mit vielen Schnappern
//   teich       Wasser in der Mitte: nicht befahrbar, aber man schießt darüber
//   ruine       Mauern und Säulen auf Steinplatten
//   sporenfeld  viele Sporenpilze, die versetzt ausstoßen
//   absturz     ein zerbrochenes Raumschiff
import { inWand } from '../kern/kollision.js';
import { ellipse } from '../kern/formen.js';
import { waehle, zufall, zufallGanz } from '../kern/zufall.js';
import { ding, umkreis } from './dinge.js';
import { baueDorf } from './dorf.js';
import { NORMALE, weitVon } from './plan.js';
import { ZYKLUS } from './sporen.js';

const GASSE = 76;                                    // der größte Gegner ist 62 breit und passt überall durch
const BILD = 1280 * 720;
// Was zusammen wächst. Jede Lichtung bekommt eine oder zwei dieser Gruppen, dazu den passenden Boden (siehe FLECKEN in boden.js).
const PFLANZEN = {
  leucht: { gross: ['riesenpilz', 'riesenpilzPink', 'riesenpilzBlau'], mittel: ['pilzgruppe', 'pilzgruppe', 'baumstumpf'], klein: ['pilz', 'pilzBlau', 'farn'] },
  laub: { gross: ['farnbaum', 'farnbaum', 'wurzel'], mittel: ['stamm', 'baumstumpf', 'morchel', 'blattpflanze'], klein: ['farn', 'farn', 'blattpflanze', 'alienblume'] },
  humus: { gross: ['tentakel', 'riesenpilz', 'tentakel'], mittel: ['kapsel', 'alienknolle', 'kapsel'], klein: ['alienblume', 'koralle', 'pilz'] },
  flechte: { gross: ['fels', 'schirmpilz', 'fels'], mittel: ['kristall', 'felsKlein', 'kristall'], klein: ['koralle', 'pilzBlau', 'farn'] },
  schlamm: { gross: ['schirmpilz', 'wurzel', 'farnbaum'], mittel: ['trichter', 'morchel', 'trichter'], klein: ['blattpflanze', 'farn', 'pilzBlau'] },
};
const GRUPPEN = Object.keys(PFLANZEN);

export const bildschirme = (l) => (3.14 * l.rx * l.ry) / BILD;

// Der Schatzraum liegt möglichst in einer Sackgasse. Wo Dörfer liegen, legt plan.js fest, sie brauchen mehr Platz.
export function verteileTypen(q, plan) {
  const ausgang = plan.baeume.find((b) => b.zweck === 'ausgang').raum;
  let offen = plan.lichtungen.filter((l) => l.id !== 0 && !l.riesig && !l.dorf);
  const nimm = (typ, l) => { l.typ = typ; offen = offen.filter((o) => o !== l); };
  for (const l of plan.lichtungen) l.typ = l.riesig ? 'riesig' : l.dorf ? 'dorf' : 'lichtung';
  const frei = offen.filter((l) => l.id !== ausgang), enden = frei.filter((l) => l.tore.length === 1);
  if (!frei.length) return;
  nimm('pilzkreis', waehle(q, enden.length ? enden : frei));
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
  const platz = (x, y, r, abstand = GASSE, wand = GASSE) => drin(x, y) && !inWand({ welt }, x, y, r + wand) && gestellt.every((g) => weitVon(g, { x, y }) > g.r + r + abstand);
  const frei = (x, y, r, abstand, wand) => tore.every((t) => weitVon(t, { x, y }) > t.r + r) && platz(x, y, r, abstand, wand);
  const flecken = [];                                // { x, y, radius, art }: Boden und was darauf wächst
  const e = {
    q, l, welt, gelaende, frei, platz,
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
    // Legt n Bodenflecken an, der erste liegt in der Mitte. Zwei Nachbarn sind nie gleich.
    grund(n, arten = GRUPPEN) {
      for (let i = 0, art = null; i < n; i++) {
        art = waehle(q, arten.length > 1 ? arten.filter((a) => a !== art) : arten);
        const w = l.riesig ? 0.62 : 0.55, fleck = { art, x: Math.round(l.mx + (i ? (zufall(q) * 2 - 1) * l.rx * w : 0)), y: Math.round(l.my + (i ? (zufall(q) * 2 - 1) * l.ry * w : 0)), radius: Math.round((l.riesig ? 0.55 : i ? 0.62 : 1) * Math.max(l.rx, l.ry)) };
        flecken.push(fleck);
        gelaende.flecken.push(fleck);
      }
    },
    // Was an dieser Stelle wächst: die Gruppe des nächsten Flecks
    waechst(groesse, x, y) {
      const f = flecken.reduce((a, b) => (weitVon(b, { x, y }) / b.radius <= weitVon(a, { x, y }) / a.radius ? b : a));
      return waehle(q, (PFLANZEN[f.art] ?? PFLANZEN.leucht)[groesse]);
    },
    streue(anzahl, groesse, abstand) {
      for (let v = 0, n = Math.round(anzahl); v < 80 && n > 0; v++) {
        const x = l.x + zufall(q) * l.b, y = l.y + zufall(q) * l.h;
        if (e.versuche(e.waechst(groesse, x, y), x, y, zufallGanz(q, 0, 3), abstand)) n--;
      }
    },
    // Dicht am Dickicht: von der Mitte aus nach außen, bis es am Rand anstößt. Ohne arten wächst, was zum Boden passt.
    amRand(anzahl, arten) {
      for (let v = 0, n = Math.round(anzahl); v < 3 * anzahl + 30 && n > 0; v++) {
        const dx = zufall(q) * 2 - 1, dy = zufall(q) * 2 - 1, w = Math.sqrt(dx * dx + dy * dy) || 1;
        let x = l.mx, y = l.my;
        while (drin(x, y) && !inWand({ welt }, x, y, 24)) { x += (dx / w) * 8; y += (dy / w) * 8; }
        const art = arten ? waehle(q, arten) : e.waechst(zufall(q) < 0.6 ? 'klein' : 'mittel', x, y), r = umkreis(art), zurueck = Math.max(0, r * 0.7 - 24);
        x -= (dx / w) * zurueck; y -= (dy / w) * zurueck;
        if (frei(x, y, r, 30, -r)) { e.stelle(art, x, y, zufallGanz(q, 0, 3)); n--; }
      }
    },
    natur(viel = 1) {
      const a = bildschirme(l) * viel;
      e.streue(2 * a, 'gross');
      e.streue(2.6 * a, 'mittel');
      e.streue(3 * a, 'klein');
      e.amRand(8 * a);
    },
    gefahren(schnapper, sporen) { e.irgendwo(sporen, ['sporenpilz']); e.irgendwo(schnapper, ['schnapper']); },
  };
  return e;
}

const TYPEN = {
  lichtung(e) { e.grund(2); e.gefahren(0.8, 0.8); e.natur(); },
  riesig(e) { e.grund(5); e.gefahren(2.4, 2.4); e.natur(0.9); },
  pilzkreis(e) {
    const { mx, my } = e.l, punkte = ellipse(mx, my, 185, 170, 2);
    e.grund(1, ['leucht']);
    for (const [x, y] of [[-66, -40], [66, -40], [0, 50]]) e.stelle('truhe', mx + x, my + y);
    punkte.forEach((p, i) => e.stelle(i % 2 ? 'pilz' : 'pilzBlau', p.x, p.y));
    e.amRand(2, ['truhe']);
    e.natur(0.7);
  },
  dorf: baueDorf,
  garten(e) {
    const a = bildschirme(e.l);
    e.grund(1, ['humus']);
    e.irgendwo(3 + 2.5 * a, ['schnapper']);
    e.irgendwo(1.4 * a, ['tentakel']);
    e.irgendwo(3 + 3 * a, ['alienblume', 'alienknolle', 'kapsel', 'koralle', 'blattpflanze']);
    e.amRand(11 * a, ['alienblume', 'alienknolle', 'koralle', 'blattpflanze', 'kapsel']);
  },
  teich(e) {
    const { q, l, gelaende, welt } = e, klein = Math.min(l.rx, l.ry), kreise = [{ x: l.mx, y: l.my, radius: klein * 0.36 }];
    e.grund(1, ['schlamm']);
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
    for (const k of kreise) for (const p of ellipse(k.x, k.y, k.radius + 34, k.radius + 34, 3)) if (zufall(q) < 0.45) e.versuche('schilf', p.x, p.y, 0, 4);
    e.gefahren(0.6, 0.4);
    e.irgendwo(3, ['stamm', 'trichter', 'morchel']);
    e.amRand(14, ['pilzBlau', 'blattpflanze', 'farn', 'trichter', 'schilf']);
  },
  ruine(e) {
    const { q, l, gelaende } = e, S = 128, nb = Math.max(2, Math.min(4, Math.floor((l.rx * 1.15) / S))), nh = Math.max(2, Math.min(3, Math.floor((l.ry * 1.1) / S)));
    const x0 = l.mx - (nb * S) / 2, y0 = l.my - (nh * S) / 2;
    e.grund(1, ['laub']);
    gelaende.platten.push({ x: x0 - 50, y: y0 - 50, b: nb * S + 100, h: nh * S + 100 });
    // Die Mauern stehen auf dem Rand eines Rechtecks, höchstens zwei Stücke hängen zusammen.
    const seite = (n, ort, viertel) => { let reihe = 0; for (let i = 0; i < n; i++) { if (reihe < 2 && zufall(q) < 0.62) { reihe++; const p = ort(i); if (e.frei(p.x, p.y, 64, -999, 40)) e.stelle('mauer', p.x, p.y, viertel); } else reihe = 0; } };
    for (const y of [y0, y0 + nh * S]) seite(nb, (i) => ({ x: x0 + (i + 0.5) * S, y }), 0);
    for (const x of [x0, x0 + nb * S]) seite(nh, (i) => ({ x, y: y0 + (i + 0.5) * S }), 1);
    for (const [u, v] of [[0.27, 0.3], [0.73, 0.3], [0.27, 0.7], [0.73, 0.7]]) if (zufall(q) < 0.75) e.versuche('saeule', x0 + u * nb * S, y0 + v * nh * S, 0, 78);
    e.gefahren(0.7, 0.4);
    e.irgendwo(4, ['farn', 'wurzel', 'blattpflanze', 'baumstumpf', 'felsKlein']);
    e.amRand(12, ['farn', 'blattpflanze', 'saeule', 'felsKlein', 'alienblume']);
  },
  sporenfeld(e) {
    const a = bildschirme(e.l);
    e.grund(1, ['staub']);
    e.irgendwo(5 + 4 * a, ['sporenpilz'], { abstand: 95 });
    e.irgendwo(4, ['morchel', 'baumstumpf', 'stamm', 'trichter']);
    e.amRand(12, ['morchel', 'pilz', 'farn', 'koralle']);
  },
  absturz(e) {
    const { q, l, gelaende } = e, r = zufall(q) < 0.5 ? 1 : -1;
    e.stelle('rumpf', l.mx - 40 * r, l.my, r > 0 ? 0 : 2);
    e.versuche('triebwerk', l.mx + 260 * r, l.my + 60, r > 0 ? 0 : 2);
    e.versuche('triebwerk', l.mx + 130 * r, l.my - 210, 1);
    gelaende.schneisen.push({ halb: 105, punkte: [{ x: l.mx - l.rx * 0.8 * r, y: l.my - 40 }, { x: l.mx, y: l.my }, { x: l.mx + l.rx * 0.6 * r, y: l.my + 40 }] });
    gelaende.flecken.push({ art: 'brand', x: l.mx, y: l.my, radius: Math.round(Math.min(l.rx, l.ry) * 0.95) });
    e.grund(1, ['flechte', 'laub']);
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
