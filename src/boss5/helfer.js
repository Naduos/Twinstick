// Die kleinen Helfer: In Phase 1 kriechen verpilzte Bots aus dem Boden und rammen die Spieler, in Phase 2 sprießen
// Pilzlinge und springen sie an. Sie lassen nur manchmal Heilung fallen.
import { bewegeKreis, imWeg } from '../kern/kollision.js';
import { lebende, neuerGegner, verletze } from '../kern/schaden.js';
import { melde } from '../kern/systeme.js';
import { TAKT } from '../kern/werte.js';
import { tempofaktor } from '../kern/wirkungen.js';
import { zufall } from '../kern/zufall.js';
import { HELFER } from './zahlen.js';
import { RECHTS, UNTEN, WAND } from './arena.js';
import { BOT, PILZLING, abstand, helfer, naechster, richtung } from './zustand.js';

export const hoechstens = (z) => (z.spieler.length > 1 ? HELFER.zuZweit : HELFER.allein);

function freieStelle(z, g) {
  for (let v = 0; v < 60; v++) {
    const p = { x: WAND + 60 + zufall(z.zufall) * (RECHTS - WAND - 120), y: WAND + 60 + zufall(z.zufall) * (UNTEN - WAND - 120) };
    if (!imWeg(z, p.x, p.y, 30) && abstand(p, g) > 130 && lebende(z.spieler).every((s) => abstand(s, p) > HELFER.vomSpieler)) return p;
  }
  return null;
}

export function rufeHelfer(z, b, g) {
  if (z.schritt >= b.naechsterHelfer && helfer(z).length + b.keime.length < hoechstens(z)) {
    const p = freieStelle(z, g);
    b.naechsterHelfer = z.schritt + (p ? HELFER.takt : 30);
    if (p) { b.keime.push({ ...p, art: b.phase === 1 ? BOT : PILZLING, ab: z.schritt }); melde(z, 'geraeusch', { name: 'verpilzterKeim', ...p }); }
  }
  for (const k of b.keime) {
    if (z.schritt < k.ab + HELFER.warnung) continue;
    const { leben, radius } = k.art === BOT ? HELFER.bot : HELFER.pilzling;
    neuerGegner(z, { art: k.art, x: k.x, y: k.y, radius, leben, heilungschance: HELFER.heilungsfund, friert: true, zustand: 'geht', bis: 0, r: { x: 0, y: 1 }, getroffenAm: null });
  }
  b.keime = b.keime.filter((k) => z.schritt < k.ab + HELFER.warnung);
}

const schiebe = (z, g, r, tempo) => { const w = tempo * tempofaktor(z, g); bewegeKreis(z, g, r.x * w, r.y * w); };
const beruehrt = (g, s) => abstand(g, s) < g.radius + s.radius + 3;

function bot(z, g, ziel, w) {
  if (g.zustand === 'zurueck') {
    schiebe(z, g, { x: -g.r.x, y: -g.r.y }, w.tempo * 0.6 * TAKT);
    if (z.schritt >= g.bis) g.zustand = 'geht';
    return;
  }
  g.r = richtung(g, ziel, g.r);
  schiebe(z, g, g.r, w.tempo * TAKT);
  if (!beruehrt(g, ziel)) return;
  verletze(z, ziel, w.schaden, g.id);
  g.zustand = 'zurueck'; g.bis = z.schritt + w.zurueck;
}

function pilzling(z, g, ziel, w) {
  const vorbei = z.schritt >= g.bis;
  if (g.zustand === 'geht') {
    g.r = richtung(g, ziel, g.r);
    schiebe(z, g, g.r, w.tempo * TAKT);
    if (abstand(g, ziel) < w.springtAb) { g.zustand = 'duckt'; g.bis = z.schritt + w.duckt; }
  } else if (g.zustand === 'duckt' && vorbei) { g.zustand = 'springt'; g.bis = z.schritt + w.springt; g.r = richtung(g, ziel, g.r); melde(z, 'geraeusch', { name: 'verpilzterHuepf', x: g.x, y: g.y }); }
  else if (g.zustand === 'springt') {
    schiebe(z, g, g.r, w.weit);
    const s = lebende(z.spieler).find((o) => beruehrt(g, o));
    if (s) verletze(z, s, w.schaden, g.id);
    if (s || vorbei) { g.zustand = 'ruht'; g.bis = z.schritt + w.ruht; }
  } else if (g.zustand === 'ruht' && vorbei) g.zustand = 'geht';
}

export function rechneHelfer(z) {
  const alle = helfer(z);
  for (const g of alle) {
    const ziel = naechster(z, g);
    if (ziel) (g.art === BOT ? bot : pilzling)(z, g, ziel, g.art === BOT ? HELFER.bot : HELFER.pilzling);
  }
  for (const g of alle) for (const o of alle) {        // sie stehen nicht aufeinander
    if (o.id <= g.id || abstand(g, o) >= g.radius + o.radius) continue;
    const r = richtung(g, o);
    bewegeKreis(z, g, -r.x, -r.y); bewegeKreis(z, o, r.x, r.y);
  }
}
