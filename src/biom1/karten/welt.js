// Macht aus einem Bauplan eine fertige Map im Format aus level/LIESMICH.md, noch ohne Einrichtung und Gegner.
import { inWand } from '../../kern/kollision.js';
import { gebieteAus, kastenUm, neuesFeld, waendeAus } from '../feld.js';

const RAND = 280;                      // so viel Wand steht rund um die Map

const schiebeForm = (f, dx, dy) => (f.art === 'weg'
  ? { ...f, punkte: f.punkte.map(([x, y, r]) => [Math.round(x + dx), Math.round(y + dy), Math.round(r)]) }
  : { ...f, x: f.x + dx, y: f.y + dy });

// Rückt den ganzen Plan so, dass links und oben RAND frei ist. dazu: weitere Dinge mit x und y, auch in Listen
export function rueckeZurecht({ formen, inseln = [], ...plan }, dazu) {
  const k = formen.map(kastenUm), raster = (v) => Math.floor(v / 40) * 40;
  const dx = RAND - raster(Math.min(...k.map((r) => r.x0))), dy = RAND - raster(Math.min(...k.map((r) => r.y0)));
  const schiebe = (o) => (Array.isArray(o) ? o.map(schiebe) : { ...o, x: o.x + dx, y: o.y + dy, ...(o.tuer && { tuer: schiebe(o.tuer) }) });
  return {
    plan: {
      ...plan, formen: formen.map((f) => schiebeForm(f, dx, dy)), inseln: inseln.map((f) => schiebeForm(f, dx, dy)),
      breite: raster(Math.max(...k.map((r) => r.x1)) + dx + 40) + RAND, hoehe: raster(Math.max(...k.map((r) => r.y1)) + dy + 40) + RAND,
    },
    dazu: Object.fromEntries(Object.entries(dazu).map(([name, o]) => [name, schiebe(o)])),
  };
}

const mitteVon = (r) => ({ x: r.x + r.b / 2, y: r.y + r.h / 2 });

// raeume: [{ id, ... }], gaenge: [{ id, enden, vorn, hinten }]: vorn und hinten sind die Stellen, an denen er beginnt und endet
export function neueWelt(plan, { raeume, gaenge = [], aufzuege }) {
  const feld = neuesFeld(plan), gebiete = gebieteAus(feld, plan.formen);
  const flaeche = (stuecke) => stuecke.reduce((n, s) => n + s.b * s.h, 0);
  const start = mitteVon(aufzuege.find((a) => a.zweck === 'start'));
  const welt = {
    breite: plan.breite, hoehe: plan.hoehe, start, ausgang: { ...mitteVon(aufzuege.at(-1)), radius: 90 },
    waende: waendeAus(feld), aufzuege, einrichtung: [], gegnerplaetze: [], tuerraeume: [], bauplan: plan,
    raeume: raeume.map((r) => ({ tueren: [], ...r, stuecke: gebiete[r.id] ?? [], flaeche: flaeche(gebiete[r.id] ?? []) })),
    gaenge: gaenge.map(({ vorn, hinten, ...g }) => {
      const stuecke = gebiete[g.id] ?? [], weit = (p) => (s) => (s.x + s.b / 2 - p.x) ** 2 + (s.y + s.h / 2 - p.y) ** 2;
      const naechstes = (p, ohne) => stuecke.filter((s) => s !== ohne).sort((a, c) => weit(p)(a) - weit(p)(c))[0];
      const a = naechstes(vorn), c = naechstes(hinten, a);              // die letzten beiden Stücke sind seine Enden, so will es die Minimap
      return { ...g, stuecke: [...stuecke.filter((s) => s !== a && s !== c), a, c].filter(Boolean) };
    }),
  };
  return welt;
}

// Ein Platz mitten im Raum für Heilung: "funde" sucht von einer Tür aus, wo Heilung liegen darf. Ohne echte Tür genügt eine freie Stelle.
export function merkeMitte(welt, r) {
  let best = null;
  for (const s of r.stuecke) {
    for (let y = s.y + 20; y < s.y + s.h; y += 40) {
      for (let x = s.x + 20; x < s.x + s.b; x += 40) {
        if ([[0, 0], [-60, 0]].some(([a, c]) => inWand({ welt }, x + a, y + c, 70))) continue;
        const d = (x - r.mitte.x) ** 2 + (y - r.mitte.y) ** 2;
        if (!best || d < best.d) best = { d, x, y };
      }
    }
  }
  return best && { x: best.x - 20, y: best.y - 20, b: 40, h: 40, seite: 0 };
}
