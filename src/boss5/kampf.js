// Der Ablauf des Kampfes gegen den Verpilzten. Die Zahlen stehen in zahlen.js, der Spielstand in zustand.js.
import { UNVERWUNDBAR, boss } from '../kern/bosse.js';
import { bebe } from '../kern/kamera.js';
import { bewegeKreis } from '../kern/kollision.js';
import { station } from '../kern/run.js';
import { lebende, neueId, neuerGegner, verletze } from '../kern/schaden.js';
import { melde } from '../kern/systeme.js';
import { zufall } from '../kern/zufall.js';
import { ANFANG, LEBEN, LEBEN_ZU_ZWEIT, PHASEN, PHASE_2, STERBEN, WANDEL } from './zahlen.js';
import { BILD, LIEGT, UNTEN, arena } from './arena.js';
import { ART, abstand, bossVonHier, drehe, helfer, phaseVon, rechneStoesse, richtung, stosse, wechsle, zielVon } from './zustand.js';
import { fahre, minen, ramm, raketen, rechneEinschlaege, rechneMinen } from './roboter.js';
import { arm, faeden, gift, giftVoll, rechneFaeden, rechneGift } from './pilz.js';
import { rechneHelfer, rufeHelfer } from './helfer.js';
import { gibTestausruestung } from './testausruestung.js';

const TUER = 'friedhofstor';
const ANGRIFFE = { raketen, ramm, minen, arm, faeden, gift };

boss(ART, {
  name: 'Der Verpilzte',
  biom: 'biom2',
  nummer: 5,
  phasen: [PHASE_2],
  arena,
  aufstellen(z) {
    const g = neuerGegner(z, { art: ART, ...LIEGT, radius: PHASEN[0].radius, leben: LEBEN });
    g.schonBis = UNVERWUNDBAR;
    z.verpilzter = {
      id: g.id, zustand: 'wartet', seit: z.schritt, phase: 1, nr: 0, blick: { x: 0.8, y: 0.6 }, koerper: { x: 0.8, y: 0.6 }, weg: 0,
      einschlaege: [], bahn: null, erholtAb: 0, minen: [], ecke: 0, hieb: null, hiebe: 0, faeden: [], wuerfe: [], wolken: [],
      keime: [], naechsterHelfer: 0, stoesse: [], moerder: null, ort: null, getroffenAm: null,
    };
    return g;
  },
});

// Hinter den Spielern wächst der Weg zu. Zwei hauchdünne Wände, wie bei allen Türen.
function schliesseTuer(z) {
  const a = z.welt.aufzuege?.find((o) => o.zweck === 'start');
  if (!a) return;
  const { x, y, b, h } = a.tuer, strich = (ty) => ({ x, y: ty, b, h: 0, ecken: [{ x, y: ty }, { x: x + b, y: ty }], tuer: TUER });
  z.welt.waende = [...z.welt.waende, strich(y + 4), strich(y + h - 4)];
}
export const torZu = (z) => z.welt.waende.some((w) => w.tuer === TUER);

const nurBild = (z, x, y, radius) => z.knalle.push({ id: neueId(z), x, y, radius, ab: z.schritt });       // macht keinen Schaden

const ZUSTAENDE = {
  wartet(z, b) {
    const da = lebende(z.spieler);
    if (!da.length || !da.every((s) => s.y + s.radius < UNTEN)) return;
    schliesseTuer(z);
    z.welt.bildrand = BILD.kampf;
    if (globalThis.location?.hash === '#boss5') gibTestausruestung(z);
    wechsle(z, b, 'erwacht');
  },
  erwacht(z, b, g, seit) {
    if (seit === ANFANG.liegt) melde(z, 'geraeusch', { name: 'verpilzterErwacht', x: g.x, y: g.y });
    if (seit > ANFANG.liegt + 40) { const ziel = zielVon(z, b); if (ziel) b.blick = drehe(b.blick, richtung(g, ziel, b.blick), 0.05); }
    if (seit < ANFANG.erwacht) return;
    g.schonBis = 0;                            // jetzt erscheint auch der Lebensbalken
    if (z.spieler.length > 1) g.leben = g.maxLeben = LEBEN * LEBEN_ZU_ZWEIT;
    b.naechsterHelfer = z.schritt + 300;
    wechsle(z, b, 'geht');
  },
  // Zwischen zwei Angriffen hält er Abstand und fährt im Bogen um sein Ziel.
  geht(z, b, g, seit) {
    const p = phaseVon(b), ziel = zielVon(z, b);
    if (!ziel) return;
    const r = richtung(g, ziel, b.blick), d = abstand(g, ziel), s = b.nr % 2 ? 1 : -1, zu = d > p.abstand + 60 ? 1 : d < p.abstand - 60 ? -0.8 : 0;
    b.blick = drehe(b.blick, r, 0.1);
    fahre(z, b, g, richtung({ x: 0, y: 0 }, { x: (r.x * zu - r.y * s * 0.8) * 100, y: (r.y * zu + r.x * s * 0.8) * 100 }), p.tempo);
    if (seit < p.pause) return;
    let name = p.folge[b.nr % p.folge.length];
    if (name === 'gift' && giftVoll(b)) name = b.nr % 2 ? 'arm' : 'faeden';
    wechsle(z, b, name);
    ANGRIFFE[name](z, b, g, 0);
  },
  wandel(z, b, g, seit) {
    g.schonBis = z.schritt + 2;
    if (seit < WANDEL.platzt && seit % 14 === 0) bebe(z, 2 + seit / 18, 14);
    if (seit === WANDEL.platzt) {
      b.phase = 2; b.nr = 0;
      g.radius = PHASEN[1].radius;
      bebe(z, 20, 50);
      nurBild(z, g.x, g.y, 180);
      melde(z, 'geraeusch', { name: 'verpilzterPlatzt', x: g.x, y: g.y });
      for (const s of lebende(z.spieler)) if (abstand(s, g) < WANDEL.stoss) stosse(z, b, s, richtung(g, s), 18);
    }
    if (seit >= WANDEL.dauer) { b.naechsterHelfer = z.schritt + 200; wechsle(z, b, 'geht'); }
  },
  stirbt(z, b, g, seit) {
    for (const s of lebende(z.spieler)) s.schonBis = Math.max(s.schonBis, z.schritt + 2);      // der Kampf ist gewonnen
    if (seit % 12 === 0) { bebe(z, 3 + seit / 12, 14); nurBild(z, g.x + (zufall(z.zufall) - 0.5) * 120, g.y + (zufall(z.zufall) - 0.5) * 120, 45); }
    if (seit < STERBEN) return;
    g.schonBis = 0;
    verletze(z, g, g.maxLeben, b.moerder);
  },
};

const leere = (b) => Object.assign(b, { einschlaege: [], bahn: null, minen: [], hieb: null, faeden: [], wuerfe: [], keime: [] });

// Durch ihn fährt niemand hindurch, außer wenn er selbst rammt.
function halteFern(z, b, g) {
  for (const s of lebende(z.spieler)) {
    const zuNah = g.radius - 8 + s.radius - abstand(s, g);
    if (zuNah <= 0) continue;
    const r = richtung(g, s);
    bewegeKreis(z, s, r.x * Math.min(6, zuNah), r.y * Math.min(6, zuNah));
  }
}

export function rechneKampf(z) {
  const b = z.verpilzter, g = b && bossVonHier(z);
  if (!g) return;
  const seit = z.schritt - b.seit, angriff = ANGRIFFE[b.zustand];
  if (b.phase === 1 && b.zustand !== 'wandel' && (angriff || b.zustand === 'geht') && g.leben <= g.maxLeben * PHASE_2) {
    leere(b);
    wechsle(z, b, 'wandel');
    melde(z, 'geraeusch', { name: 'verpilzterRisse', x: g.x, y: g.y });
  } else if (!angriff) ZUSTAENDE[b.zustand](z, b, g, seit);
  else if (seit && angriff(z, b, g, seit)) { b.nr++; wechsle(z, b, 'geht'); }
  if (b.zustand === 'tot') return;
  rechneEinschlaege(z, b);
  rechneMinen(z, b);
  rechneFaeden(z, b);
  rechneGift(z, b);
  rechneStoesse(z, b);
  if (b.zustand !== 'ramm') halteFern(z, b, g);
  if (['wartet', 'erwacht', 'wandel', 'stirbt'].includes(b.zustand)) return;
  rufeHelfer(z, b, g);
  rechneHelfer(z);
}

// Der letzte Treffer lässt ihn noch nicht sterben: Erst bläht er sich auf.
export function beiTreffer(z, { ziel, von }) {
  if (helfer(z).includes(ziel)) ziel.getroffenAm = z.schritt;
  const b = z.verpilzter;
  if (b?.id !== ziel.id) return;
  b.getroffenAm = z.schritt;
  if (ziel.leben > 0 || b.zustand === 'stirbt') return;
  ziel.leben = 1;
  ziel.schonBis = z.schritt + STERBEN + 1;
  ziel.brennt = null;
  leere(b);
  b.moerder = von;
  // Auch wer ihn mit einem einzigen Treffer besiegt, sieht am Ende den Pilz platzen.
  b.phase = 2;
  ziel.radius = PHASEN[1].radius;
  melde(z, 'geraeusch', { name: 'verpilzterStirbt', x: ziel.x, y: ziel.y });
  wechsle(z, b, 'stirbt');
}

// Online-Abbruch: Wer allein weiterspielt, kämpft sofort gegen einen Boss für einen, der Anteil der Leben bleibt.
export function einerWeg(z) {
  const g = z.verpilzter && bossVonHier(z);
  if (!g || g.maxLeben === LEBEN) return;
  g.leben /= LEBEN_ZU_ZWEIT;
  g.maxLeben = LEBEN;
}

// Er explodiert in Sporen und Metallteile. Gift und Helfer verschwinden mit ihm.
export function beendeKampf(z, { sorte, x, y }) {
  if (sorte !== ART) return;
  const b = z.verpilzter;
  leere(b);
  b.wolken = [];
  b.ort = { x, y };
  wechsle(z, b, 'tot');
  bebe(z, 24, 80);
  if (!station(z).letzte) z.welt.bildrand = BILD.danach;
  nurBild(z, b.ort.x, b.ort.y, 260);
  for (let i = 0; i < 6; i++) nurBild(z, b.ort.x + (zufall(z.zufall) - 0.5) * 300, b.ort.y + (zufall(z.zufall) - 0.5) * 260, 100);
  for (const o of helfer(z)) { o.tot = true; nurBild(z, o.x, o.y, 50); }
  melde(z, 'geraeusch', { name: 'verpilzterEnde', ...b.ort });
}
