// Räume: Größe, Form und wo Türen hindürfen.
import { zufall, zufallGanz, waehle } from '../kern/zufall.js';
import { eckwand, ellipse } from '../kern/formen.js';
import { ABSTAND, FELD, LEER, RAND_RAUM, RAUM, alleSind, fuelle } from './raster.js';

export const FORMEN = ['rechteck', 'l', 'rund', 'ellipse', 'trichter'];
const BILDSCHIRM = (1280 * 720) / (FELD * FELD);
export const KLEINSTE = BILDSCHIRM / 2, GROESSTE = BILDSCHIRM * 2;   // Bodenfläche in Feldern

// Bodenfläche in Feldern
export function flaeche(r) {
  if (r.form === 'l') return r.b * r.h - r.ecke.b * r.ecke.h;
  if (r.form === 'rund' || r.form === 'ellipse') return r.b * r.h * 0.7854;
  if (r.form === 'trichter') return r.breit % 2 ? (r.b * (r.h + r.schmal)) / 2 : (r.h * (r.b + r.schmal)) / 2;
  return r.b * r.h;
}

// Raum ohne Platz auf der Map: { form, b, h, ... }
export function neuerRaum(q, form) {
  for (;;) {
    const ziel = KLEINSTE + zufall(q) * (GROESSTE - KLEINSTE);
    const seite = Math.sqrt(ziel / (form === 'rund' || form === 'ellipse' ? 0.7854 : form === 'rechteck' ? 1 : 0.75));
    const streck = form === 'rund' ? 1 : 0.65 + zufall(q) * 0.9;
    const r = { form, b: Math.round(seite * streck), h: Math.round(seite / streck), tueren: [] };
    if (form === 'rund') r.h = r.b;
    if (form === 'ellipse' && Math.abs(r.b - r.h) < 5) continue;
    if (form === 'l') {              // eine Ecke fehlt
      const b = Math.round(r.b * (0.35 + zufall(q) * 0.25)), h = Math.round(r.h * (0.35 + zufall(q) * 0.25));
      r.ecke = { x: zufallGanz(q, 0, 1) * (r.b - b), y: zufallGanz(q, 0, 1) * (r.h - h), b, h };
      if (r.b - b < 7 || r.h - h < 7) continue;
    }
    if (form === 'trichter') {
      r.breit = zufallGanz(q, 0, 3);                                 // hier ist die breite Seite
      r.schmal = zufall(q) < 0.25 ? 0 : zufallGanz(q, 4, 8);         // 0 = Spitze, dort ist keine Tür
      const quer = r.breit % 2 ? r.b : r.h;
      r.versatz = Math.floor((quer - r.schmal) / 2);
      if (quer < r.schmal + 6) continue;
    }
    const f = flaeche(r);
    if (Math.min(r.b, r.h) >= 12 && f >= KLEINSTE && f <= GROESSTE) return r;
  }
}

export const raumPasst = (plan, r) =>
  alleSind(plan, r.x - 2 * ABSTAND, r.y - 2 * ABSTAND, r.b + 4 * ABSTAND, r.h + 4 * ABSTAND, LEER);

export function setzeRaum(plan, r) {
  r.id = plan.raeume.length;
  plan.raeume.push(r);
  fuelle(plan.was, r.x - ABSTAND, r.y - ABSTAND, r.b + 2 * ABSTAND, r.h + 2 * ABSTAND, RAND_RAUM);
  fuelle(plan.was, r.x, r.y, r.b, r.h, RAUM);
  fuelle(plan.offen, r.x, r.y, r.b, r.h, 1);
  if (r.ecke) fuelle(plan.offen, r.x + r.ecke.x, r.y + r.ecke.y, r.ecke.b, r.ecke.h, 0);
}

// Von wo bis wo auf dieser Seite eine Tür mit Breite w anfangen darf: [von, bis] oder null.
// Seiten: 0 rechts, 1 unten, 2 links, 3 oben
export function tuerBereich(r, seite, w) {
  const laenge = seite % 2 ? r.b : r.h;
  let von = 1, bis = laenge - 1;
  if (r.form === 'rund' || r.form === 'ellipse') {
    von = bis = Math.floor((laenge - w) / 2);
    return von > 1 ? [von, bis] : null;
  }
  if (r.form === 'trichter') {
    if (seite === (r.breit + 2) % 4) { von = r.versatz; bis = r.versatz + r.schmal; }
    else if (seite !== r.breit) return null;
  }
  if (r.ecke) {
    const e = r.ecke, quer = seite % 2;
    const beruehrt = [e.x > 0, e.y > 0, e.x === 0, e.y === 0][seite];
    if (beruehrt) {
      const start = quer ? e.x : e.y, ende = start + (quer ? e.b : e.h);
      if (start === 0) von = ende + 1; else bis = start - 1;
    }
  }
  return bis - von >= w ? [von, bis - w] : null;
}

// Wandstücke zwischen einer Viertelellipse und ihrem Rechteck, in Pixeln.
// (mx, my) Mitte, sx/sy = 1 oder -1: welches Viertel.
// luecke [von, bis]: hier in x-Richtung keine Wand, grenze: näher an die Mitte darf y nicht.
export function viertel(mx, my, rx, ry, sx, sy, luecke = null, grenze = null) {
  const punkte = ellipse(0, 0, rx, ry).slice(0, 8).concat({ x: 0, y: ry }).map((p) => ({ x: mx + sx * p.x, y: my + sy * p.y }));
  const rand = my + sy * ry, stuecke = [];
  for (let i = 0; i < 8; i++) {
    const [p, q] = punkte[i].x < punkte[i + 1].x ? [punkte[i], punkte[i + 1]] : [punkte[i + 1], punkte[i]];
    const hoehe = (x) => {
      const y = p.y + ((q.y - p.y) * (x - p.x)) / (q.x - p.x);
      return grenze === null ? y : sy > 0 ? Math.max(y, grenze) : Math.min(y, grenze);
    };
    const teile = luecke ? [[p.x, Math.min(q.x, luecke[0])], [Math.max(p.x, luecke[1]), q.x]] : [[p.x, q.x]];
    for (const [a, b] of teile) {
      if (b - a < 0.01) continue;
      const ecken = [{ x: a, y: rand }, { x: b, y: rand }];
      if (Math.abs(hoehe(b) - rand) > 0.01) ecken.push({ x: b, y: hoehe(b) });
      if (Math.abs(hoehe(a) - rand) > 0.01) ecken.push({ x: a, y: hoehe(a) });
      if (ecken.length > 2) stuecke.push(eckwand(ecken));
    }
  }
  return stuecke;
}

// Schräge und runde Wände im Rechteck des Raums, in Pixeln. Erst aufrufen, wenn alle Türen feststehen.
export function raumWaende(r) {
  const x = r.x * FELD, y = r.y * FELD, b = r.b * FELD, h = r.h * FELD;
  if (r.form === 'rund' || r.form === 'ellipse') {
    const mx = x + b / 2, my = y + h / 2;
    return [[1, 1], [-1, 1], [1, -1], [-1, -1]].flatMap(([sx, sy]) => {
      const oben = r.tueren.find((t) => t.seite === (sy > 0 ? 1 : 3)), neben = r.tueren.find((t) => t.seite === (sx > 0 ? 0 : 2));
      return viertel(mx, my, b / 2, h / 2, sx, sy,
        oben ? [x + oben.pos * FELD, x + (oben.pos + oben.w) * FELD] : null,
        neben ? y + (neben.pos + (sy > 0 ? neben.w : 0)) * FELD : null);
    });
  }
  if (r.form === 'trichter') {
    const a = r.versatz * FELD, e = a + r.schmal * FELD;
    // Punkt mit Abstand t von der breiten Seite und Stelle s quer dazu
    const p = (t, s) => [{ x: x + b - t, y: y + s }, { x: x + s, y: y + h - t }, { x: x + t, y: y + s }, { x: x + s, y: y + t }][r.breit];
    const lang = r.breit % 2 ? h : b, quer = r.breit % 2 ? b : h;
    return [eckwand([p(0, 0), p(lang, 0), p(lang, a)]), eckwand([p(0, quer), p(lang, quer), p(lang, e)])];
  }
  return [];
}

// Zufälliger Raum neben einer Stelle, oder null, wenn kein Platz ist.
export function sucheRaumplatz(q, plan, r, von, richtung) {
  for (let versuch = 0; versuch < 8; versuch++) {
    const luft = zufallGanz(q, 5, 12), seitlich = zufallGanz(q, -16, 16);
    const mx = von.x + von.b / 2 + richtung.x * (von.b / 2 + r.b / 2 + luft) + richtung.y * seitlich;
    const my = von.y + von.h / 2 + richtung.y * (von.h / 2 + r.h / 2 + luft) + richtung.x * seitlich;
    r.x = Math.round(mx - r.b / 2); r.y = Math.round(my - r.h / 2);
    if (raumPasst(plan, r)) return r;
  }
  return null;
}

export function mischeFormen(q, anzahl) {           // jede Form kommt mindestens einmal vor
  const liste = Array.from({ length: anzahl }, (_, i) => FORMEN[i] ?? waehle(q, FORMEN));
  for (let i = anzahl - 1; i > 0; i--) {
    const j = zufallGanz(q, 0, i);
    [liste[i], liste[j]] = [liste[j], liste[i]];
  }
  return liste;
}
