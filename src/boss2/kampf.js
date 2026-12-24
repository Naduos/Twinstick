// Der Kampf gegen die Zentrale. Alle Zahlen zum Anpassen stehen hier oben.
//
// z.zentrale ist null oder:
//   id          der Boss in z.gegner
//   ab          Schritt, in dem der Kampf begann, vorher null. Er beginnt, wenn alle Lebenden aus dem Aufzug heraus sind
//   phase       1 oder 2
//   gerufen     so viele Störbots gab es schon
//   schuss      { nr, ab }: der wievielte Angriff mit Geschossen, und ab wann er läuft
//   boden       { nr, ab }: dasselbe für die Bodenmuster
//   wellen      [{ muster, w, nr, ab, heissAb }]: laufende Wellen der Bodenmuster, ab heissAb machen sie Schaden
//   getroffenAm, totAm, stoerungAb, stoerungBis     nur fürs Bild
import { boss } from '../kern/bosse.js';
import { ellipse } from '../kern/formen.js';
import { schiesse } from '../kern/geschosse.js';
import { lebende, neueId, neuerGegner, verletze } from '../kern/schaden.js';
import { zufall, zufallGanz } from '../kern/zufall.js';
import { BOSSRADIUS, HOEHE, MITTE, WAND, arena, platteBei } from './halle.js';
import { MUSTER, TAKT as WELLENTAKT, WARNUNG, trifftPlatte, zustandVon } from './muster.js';
import { rufeStoerbot } from './stoerbot.js';
import { gibTestausruestung } from './testausruestung.js';

export const ART = 'zentrale';
export const LEBEN = 12000, LEBEN_ZU_ZWEIT = 1.6;
export const PHASE_2 = 0.5;                  // unter diesem Anteil der Leben
export const STOERBOT_BEI = [0.5, 0.2];
export const SCHADEN = { platte: 25, geschoss: 15 };
const RUHE = 150;                            // Schritte ohne neuen Angriff, wenn ein Störbot kommt
const ANFANG = 90;                           // Schritte vom Schließen der Tür bis zum ersten Angriff
const TUER = 'sendehalle';

// proSalve, proKreis und arme: so viele Geschosse auf einmal. spiraltakt: Schritte zwischen zwei Schüssen eines Arms.
export const PHASEN = [
  { schuesse: ['salve', 'kreis', 'salve', 'spirale'], schusspause: 150, muster: ['schachbrett', 'ringe'], bodenpause: 190,
    salven: 2, proSalve: 3, kreise: 2, proKreis: 10, arme: 2, spiraltakt: 14 },
  { schuesse: ['salve', 'spirale', 'kreis'], schusspause: 130, muster: ['tortenstuecke', 'schachbrett', 'streifen', 'ringe'], bodenpause: 110,
    salven: 3, proSalve: 4, kreise: 3, proKreis: 10, arme: 2, spiraltakt: 10 },
];
const phaseVon = (b) => PHASEN[b.phase - 1];

boss(ART, {
  name: 'Die Zentrale',
  biom: 'basis',
  nummer: 2,
  phasen: [PHASE_2],
  arena,
  aufstellen(z) {
    const g = neuerGegner(z, { art: ART, ...MITTE, radius: BOSSRADIUS, leben: LEBEN });
    g.schonBis = Number.MAX_SAFE_INTEGER;       // unverwundbar, bis der Kampf beginnt
    z.zentrale = {
      id: g.id, ab: null, phase: 1, gerufen: 0, schuss: { nr: 0, ab: 0 }, boden: { nr: 0, ab: 0 }, wellen: [],
      getroffenAm: null, totAm: null, stoerungAb: null, stoerungBis: null,
    };
    return g;
  },
});

export const bossVonHier = (z) => z.gegner.find((g) => g.id === z.zentrale?.id && !g.tot);

// --- Geschosse ---------------------------------------------------------------------------------------------------

const RICHTUNGEN = ellipse(0, 0, 1, 1, 32);          // 128 Richtungen rundherum, ohne sin und cos
const richtungNr = (n) => RICHTUNGEN[((Math.round(n) % 128) + 128) % 128];
// Vier Geschütze sitzen schräg am Tank
export const GESCHUETZE = [16, 48, 80, 112].map((n) => ({ x: MITTE.x + RICHTUNGEN[n].x * 104, y: MITTE.y + RICHTUNGEN[n].y * 104 }));

const feuere = (z, von, richtung, tempo) => schiesse(z, { x: von.x, y: von.y, richtung, team: 'gegner', schaden: SCHADEN.geschoss, tempo, radius: 9, von: z.zentrale.id });
const vomRand = (z, r, tempo) => feuere(z, { x: MITTE.x + r.x * (BOSSRADIUS - 10), y: MITTE.y + r.y * (BOSSRADIUS - 10) }, r, tempo);
const abstand2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

// Jeder Angriff bekommt die Schritte seit seinem Beginn und gibt true zurück, wenn er vorbei ist.
const SCHUESSE = {
  // Mehrere Salven aus dem nächsten Geschütz, abwechselnd auf beide Spieler
  salve(z, n, p) {
    const SCHUSS = 7, TAKT = 62, salve = Math.floor(n / TAKT), i = (n % TAKT) / SCHUSS;
    if (salve >= p.salven) return true;
    if (i >= p.proSalve || i !== Math.floor(i)) return false;
    const da = lebende(z.spieler), ziel = da[salve % da.length];
    if (!ziel) return false;
    const von = GESCHUETZE.reduce((a, b) => (abstand2(b, ziel) < abstand2(a, ziel) ? b : a)), d = Math.sqrt(abstand2(von, ziel));
    if (d > 1) feuere(z, von, { x: (ziel.x - von.x) / d, y: (ziel.y - von.y) / d }, 440);
    return false;
  },
  // Kreise in alle Richtungen, jeder ist gegen den vorigen versetzt
  kreis(z, n, p) {
    const TAKT = 48, k = Math.floor(n / TAKT);
    if (k >= p.kreise) return true;
    if (n % TAKT === 0) for (let i = 0; i < p.proKreis; i++) vomRand(z, richtungNr(((i + (k % 2) / 2) * 128) / p.proKreis), 230);
    return false;
  },
  // Mehrere Arme drehen sich, jedes zweite Mal andersherum
  spirale(z, n, p) {
    if (n >= 210) return true;
    if (n % p.spiraltakt) return false;
    const dreh = (z.zentrale.schuss.nr % 2 ? 3 : -3) * (n / 7);
    for (let a = 0; a < p.arme; a++) vomRand(z, richtungNr(dreh + (a * 128) / p.arme), 250);
    return false;
  },
};

function rechneSchuesse(z, b) {
  const p = phaseVon(b), n = z.schritt - b.schuss.ab;
  if (n < 0 || !SCHUESSE[p.schuesse[b.schuss.nr % p.schuesse.length]](z, n, p)) return;
  b.schuss = { nr: b.schuss.nr + 1, ab: z.schritt + p.schusspause };
}

// --- Bodenmuster -------------------------------------------------------------------------------------------------

function rechneBoden(z, b) {
  const p = phaseVon(b);
  if (z.schritt >= b.boden.ab) {
    const muster = p.muster[b.boden.nr % p.muster.length], anzahl = MUSTER[muster].wellen[b.phase - 1];
    for (let w = 0; w < anzahl; w++) {
      const ab = z.schritt + w * WELLENTAKT;
      b.wellen.push({ muster, w, nr: b.boden.nr, ab, heissAb: ab + WARNUNG });
    }
    b.boden = { nr: b.boden.nr + 1, ab: z.schritt + anzahl * WELLENTAKT + p.bodenpause };
  }
  for (const s of lebende(z.spieler)) {
    const t = platteBei(s.x, s.y);
    if (t && b.wellen.some((w) => zustandVon(w, z.schritt).was === 'heiss' && trifftPlatte(w, t.i, t.j))) verletze(z, s, SCHADEN.platte, b.id);
  }
  b.wellen = b.wellen.filter((w) => zustandVon(w, z.schritt).was !== 'vorbei');
}

// --- Ablauf ------------------------------------------------------------------------------------------------------

// Hinter den Spielern geht der Aufzug zu, damit sich niemand dort versteckt. Zwei hauchdünne Wände, wie bei allen Türen.
function schliesseTuer(z) {
  const a = z.welt.aufzuege?.find((o) => o.zweck === 'start');
  if (!a) return;
  const { x, y, b, h } = a.tuer;
  const strich = (ty) => ({ x, y: ty, b, h: 0, ecken: [{ x, y: ty }, { x: x + b, y: ty }], tuer: TUER });
  z.welt.waende = [...z.welt.waende, strich(y + 4), strich(y + h - 4)];
}

export function beginneKampf(z, b, g) {
  b.ab = z.schritt;
  b.schuss.ab = z.schritt + ANFANG;
  b.boden.ab = z.schritt + ANFANG + 120;
  g.schonBis = 0;
  if (z.spieler.length > 1) g.leben = g.maxLeben = LEBEN * LEBEN_ZU_ZWEIT;
  schliesseTuer(z);
  if (globalThis.location?.hash === '#boss2') gibTestausruestung(z);
}

// Online-Abbruch: Wer allein weiterspielt, kämpft sofort gegen einen Boss für einen, der Anteil der Leben bleibt.
export function einerWeg(z) {
  const g = bossVonHier(z);
  if (!g || g.maxLeben === LEBEN) return;
  g.leben /= LEBEN_ZU_ZWEIT;
  g.maxLeben = LEBEN;
}

export function rechneKampf(z) {
  const b = z.zentrale, g = b && bossVonHier(z);
  if (b && b.totAm !== null) knalleAmTank(z, b);
  if (!g) return;
  const da = lebende(z.spieler);
  if (b.ab === null) {
    if (da.length && da.every((s) => s.y + s.radius < HOEHE - WAND)) beginneKampf(z, b, g);
    return;
  }
  while (b.gerufen < STOERBOT_BEI.length && g.leben <= g.maxLeben * STOERBOT_BEI[b.gerufen]) {
    b.gerufen++;
    rufeStoerbot(z, da);
    b.wellen = [];                           // keine Platte soll gerade dann heiß werden, wenn alle langsamer werden
    b.schuss = { nr: 0, ab: z.schritt + RUHE };
    b.boden = { nr: 0, ab: z.schritt + RUHE };
  }
  if (b.phase === 1 && g.leben <= g.maxLeben * PHASE_2) b.phase = 2;
  rechneSchuesse(z, b);
  rechneBoden(z, b);
}

// Nach dem letzten Treffer knallt es noch eine Weile am ganzen Tank. Was in z.knalle steht, macht keinen Schaden.
function knalleAmTank(z, b) {
  const seit = z.schritt - b.totAm;
  if (seit > 144 || seit % 9) return;
  const r = richtungNr(zufall(z.zufall) * 128), weit = zufall(z.zufall) * BOSSRADIUS;
  z.knalle.push({ id: neueId(z), x: MITTE.x + r.x * weit, y: MITTE.y + r.y * weit, radius: 70 + zufallGanz(z.zufall, 0, 3) * 20, ab: z.schritt });
}

// Mit der Zentrale gehen auch die Störbots kaputt, und alle Angriffe hören auf.
export function beendeKampf(z, { sorte }) {
  if (sorte !== ART) return;
  z.zentrale.totAm = z.schritt;
  z.zentrale.wellen = [];
  for (const s of z.geschosse) if (s.team === 'gegner') s.weg = true;
  for (const g of z.gegner) {
    if (g.art !== 'stoerbot' || g.tot) continue;
    g.tot = true;
    z.knalle.push({ id: neueId(z), x: g.x, y: g.y, radius: 70, ab: z.schritt });
  }
}
