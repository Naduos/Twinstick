// Dampf aus dem Infuser. Er bleibt in der Welt stehen, während der Roboter weiterfährt.
// Nur fürs Bild: Die Wolken stehen nicht im Spielstand.
import { PIXEL } from '../../kern/pixel/bilder.js';
import { REIHEN } from '../../kern/pixel/farben.js';

// Wo er herauskommt, in Bildpunkten vom Roboter aus: hinten, rechts. zur: Richtung zur Seite, ab: ab diesem Druck
const DUESEN = [
  { hinten: 16, rechts: 3, zur: 0, ab: 0 },           // Schornstein
  { hinten: 16, rechts: -9, zur: -1, ab: 0.4 },       // Schlauch
  { hinten: 12, rechts: 9.6, zur: 1, ab: 0.4 },       // Pumpe
];
const LUECKE = 20;                                    // fehlen mehr Schritte, war etwas dazwischen, dann fängt er neu an
const wolken = new Map();                             // id des Spielers: { zuletzt, liste }

const etwa = (breit) => (Math.random() - 0.5) * breit;

function neueWolke(s, d, druck, x, y) {
  const hinten = d.hinten, rechts = d.rechts + etwa(2), nachHinten = 0.24 + 0.35 * druck * Math.random(), zurSeite = d.zur * 0.35 * druck + etwa(0.22);
  const welt = (h, r) => [-s.ziel.x * h - s.ziel.y * r, -s.ziel.y * h + s.ziel.x * r];
  const [dx, dy] = welt(hinten, rechts), [vx, vy] = welt(nachHinten, zurSeite);
  return { x: x / PIXEL + dx, y: y / PIXEL + dy, vx, vy, alter: 0, dauer: 28 + Math.random() * (22 + 26 * druck), dick: 1 + Math.random() * (1.2 + 1.6 * druck) };
}

// Ein Schritt weiter: alte Wolken ziehen, neue kommen dazu
function weiter(liste, s, x, y) {
  const { druck } = s.infuser, chance = (0.05 + 0.2 * druck + 1.3 * druck * druck) / 2.2;
  for (const d of DUESEN) if (Math.random() < chance) liste.push(neueWolke(s, druck < d.ab ? DUESEN[0] : d, druck, x, y));
  for (const w of liste) {
    w.alter++;
    w.x += w.vx; w.y += w.vy;
    w.vx *= 0.985; w.vy *= 0.985;
  }
  return liste.filter((w) => w.alter < w.dauer);
}

export function maleDampf(ctx, z, bild) {
  const jetzt = z.schritt + (z.zeitstopp?.seit ?? 0), vorher = ctx.globalAlpha;
  for (const s of z.spieler) {
    if (!s.infuser) { wolken.delete(s.id); continue; }
    const { x, y } = bild.pos(s);
    let w = wolken.get(s.id);
    if (!w || jetzt - w.zuletzt > LUECKE) wolken.set(s.id, (w = { zuletzt: jetzt, liste: [] }));
    if (jetzt < w.zuletzt) w.zuletzt = jetzt - 1;     // nach einem Zeitstopp geht es bei einer kleineren Zahl weiter
    for (; w.zuletzt < jetzt; w.zuletzt++) w.liste = weiter(w.liste, s, x, y);
    for (const o of w.liste) {
      const weit = o.alter / o.dauer, dick = Math.max(1, Math.round(o.dick * (0.6 + 1.6 * weit)));
      ctx.globalAlpha = vorher * 0.8 * (1 - weit);
      ctx.fillStyle = REIHEN.metall[weit < 0.35 ? 5 : 4];
      ctx.fillRect(Math.round(o.x - dick / 2) * PIXEL, Math.round(o.y - dick / 2) * PIXEL, dick * PIXEL, dick * PIXEL);
    }
  }
  ctx.globalAlpha = vorher;
}
