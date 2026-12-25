// Der Ablauf des Kampfes: Auftritt, Reihenfolge der Angriffe und Ende. Die Zahlen stehen in zahlen.js, der Spielstand in zustand.js.
import { UNVERWUNDBAR, boss } from '../kern/bosse.js';
import { bebe } from '../kern/kamera.js';
import { lebende, neueId, neuerGegner, verletze } from '../kern/schaden.js';
import { zufall, zufallGanz } from '../kern/zufall.js';
import { BILD, MITTE, TUNNEL, arena, hinein, oeffneEcke, platzBis, schliesseHaut } from './arena.js';
import { krach, lebt, mitteDerSpieler, abwechselnd, setzeKopf, staub, ton, verstecke } from './hilfen.js';
import { brichAuf, raeumeKoerperWeg, rechneKoerper, verlasseLoecher } from './koerper.js';
import { neueMutter, rechneMutter, rechneSaeure } from './mutter.js';
import { wechselnderName } from './name.js';
import { raeumeParasiten, rechneParasiten } from './parasiten.js';
import { RUHE, beginneSchlaege, rechneSchlaege, rechneSchwaenze, rechneSchwanz } from './schlaege.js';
import { beginneSprung, rechneHaelfte, rechneSprung, rechneZieht } from './sprung.js';
import { gibTestausruestung } from './testausruestung.js';
import { AUFTRITT, KOMMT, KOPF, LEBEN, LEBEN_ZU_ZWEIT, MUTTER, PHASE_2, PHASE_3, SCHLAG, STERBEN, TAUCHT, ZUNGE } from './zahlen.js';
import { ART, FORT, ZUNGENTEIL, bossVonHier, drehe, mische, richtung, sanft, setzeHin, wechsle, weiter } from './zustand.js';
import { beginneZunge, gefangener, loescheZunge, rechneZunge, trifftZunge } from './zunge.js';

export const AN_DER_WAND = { x: 200, y: 180 };
const BEUTE = { x: 470, y: 350 };              // hier liegen seine Funde

boss(ART, {
  name: 'Sandwurm',                            // siehe name.js
  biom: 'biom1',
  nummer: 3,
  phasen: [PHASE_2, PHASE_3],
  arena,
  aufstellen(z) {
    const g = neuerGegner(z, { art: ART, x: MITTE.x, y: 215, radius: MUTTER.radius, leben: MUTTER.leben });
    g.schonBis = UNVERWUNDBAR;
    z.sandwurm = {
      id: g.id, zustand: 'wartet', seit: z.schritt, ab: null, zweit: false, wurm: false, phase: 1, blick: { x: 0, y: 1 },
      kopf: null, koerper: [], loch: { ...MITTE }, loecher: [], durchlaessig: false, plan: [], zuletzt: 'zunge', reihum: 0, ziel: null, nach: null, von: null,
      mutter: null, saeure: [], klebt: [0, 0], haelfte: null, schon: [], schlag: null, schwaenze: [], nochSchwaenze: 0, naechsterSchwanz: 0,
      zunge: null, bleibtBis: null, bissAm: null, wunde: null, parasitenAb: 0, getroffenAm: null, moerder: null, gefressenAm: null, wandAufAm: null,
      staub: [], spritzer: [],
    };
    return g;
  },
});
wechselnderName();

const schuetzeAlle = (z) => { for (const s of lebende(z.spieler)) s.schonBis = Math.max(s.schonBis, z.schritt + 2); };

// Jeder Zustand: (z, b, g, seit)
const ZUSTAENDE = {
  wartet(z, b, g) {
    const da = lebende(z.spieler);
    if (!da.length || !da.every((s) => s.y + s.radius < TUNNEL.y)) return;
    b.ab = z.schritt;
    b.zweit = z.spieler.length > 1;
    if (b.zweit) g.leben = g.maxLeben = MUTTER.leben * LEBEN_ZU_ZWEIT;
    g.schonBis = 0;                            // jetzt erscheint auch der Lebensbalken
    schliesseHaut(z);
    ton(z, 'haut', TUNNEL);
    ton(z, 'mutter', g);
    z.welt.bildrand = BILD.kampf;
    if (globalThis.location?.hash === '#boss3') gibTestausruestung(z);
    b.mutter = neueMutter(z);
    wechsle(z, b, 'mutter');
  },
  mutter(z, b, g) {
    rechneMutter(z, b, g);
    if (g.leben > g.maxLeben * MUTTER.frisstBei) return;
    b.mutter.tut = 'geht';
    b.saeure = [];
    b.nach = hinein(g, 150);
    wechsle(z, b, 'bebt');
    ton(z, 'erdbeben');
  },
  // Das Bild wackelt, unter ihr wächst ein dunkler Schatten.
  bebt(z, b, g, seit) {
    schuetzeAlle(z);
    g.schonBis = z.schritt + 2;
    g.x += (b.nach.x - g.x) * 0.05; g.y += (b.nach.y - g.y) * 0.05;
    bebe(z, 3 + (seit / AUFTRITT.bebt) * 7, 20);
    if (seit < AUFTRITT.bebt) return;
    setzeHin(g, b.nach);
    b.loch = { ...b.nach };
    brichAuf(z, b, b.loch);
    krach(z, b, b.loch, 'durchbruch', 22);
    b.gefressenAm = z.schritt;
    wechsle(z, b, 'frisst');
  },
  frisst(z, b, g, seit) {
    schuetzeAlle(z);
    g.schonBis = z.schritt + 2;
    if (seit === AUFTRITT.frisst - 26) { ton(z, 'biss', b.loch); bebe(z, 14, 24); }
    if (seit < AUFTRITT.frisst) return;
    b.wurm = true;
    b.mutter = null;
    Object.assign(g, { leben: LEBEN * (b.zweit ? LEBEN_ZU_ZWEIT : 1), maxLeben: LEBEN * (b.zweit ? LEBEN_ZU_ZWEIT : 1), radius: KOPF, schonBis: UNVERWUNDBAR, brennt: null });
    setzeHin(g, { x: FORT, y: FORT });
    b.blick = richtung(b.loch, mitteDerSpieler(z), { x: 0, y: 1 });
    wechsle(z, b, 'bricht');
  },
  // Er kommt aus dem Loch und legt sich mit dem Kopf zu den Spielern hin.
  bricht(z, b, g, seit) {
    schuetzeAlle(z);
    const t = sanft((seit - 14) / (AUFTRITT.bricht - 14));
    if (seit === 14) { ton(z, 'bruellt', b.loch); bebe(z, 8, 50); }
    if (seit >= 14) setzeKopf(b, g, weiter(b.loch, b.blick, 20 + t * (platzBis(b.loch, b.blick, 70, 310) - 20)), 60 * (1 - t), 45);
    if (seit < AUFTRITT.bricht) return;
    krach(z, b, b.kopf, 'schlag', 10);
    g.schonBis = 0;
    wechsle(z, b, 'liegt');
  },
  liegt(z, b, g, seit) {
    setzeKopf(b, g, b.kopf, 0, 45);
    if (seit >= AUFTRITT.liegt) beginneSprung(z, b);
  },
  sprung: rechneSprung,
  zieht: rechneZieht,
  haelfte(z, b, g, seit) {
    if (!rechneHaelfte(z, b, g, seit)) return;
    plane(z, b);
    grolle(z, b);
  },
  // Er steckt im Boden, und an der Stelle, wo er gleich herauskommt, bebt es.
  grollt(z, b, g, seit) {
    verstecke(z, b, g);
    if (seit < (b.zuletzt === 'zunge' ? ZUNGE.bebt : SCHLAG.bebt)) return;
    b.loch = { ...b.nach };
    b.koerper = [];
    brichAuf(z, b, b.loch);
    krach(z, b, b.loch, 'durchbruch', 13);
    const s = lebt(z, b.ziel);
    if (s) b.blick = richtung(b.loch, s, b.blick);
    g.schonBis = 0;
    setzeKopf(b, g, weiter(b.loch, b.blick, 10), 60);
    wechsle(z, b, 'kommt');
  },
  kommt(z, b, g, seit) {
    setzeKopf(b, g, weiter(b.loch, b.blick, 10 + (RUHE - 10) * sanft(seit / KOMMT)), 60 - 35 * (seit / KOMMT));
    if (seit < KOMMT) return;
    if (b.zuletzt === 'zunge') beginneZunge(z, b); else beginneSchlaege(z, b);
  },
  schlaege: rechneSchlaege,
  schwanz(z, b, g) { if (rechneSchwanz(z, b, g)) weiterImPlan(z, b); },
  zunge(z, b, g, seit) { if (rechneZunge(z, b, g, seit)) { b.bleibtBis = null; weiterImPlan(z, b); } },
  taucht(z, b, g, seit) {
    setzeKopf(b, g, mische(b.von, b.loch, sanft(seit / TAUCHT)), b.von.hoch * (1 - seit / TAUCHT), 10);
    if (seit < TAUCHT) return;
    staub(z, b, b.loch, 90);
    b.koerper = [];
    verlasseLoecher(z, b);
    verstecke(z, b, g);
    grolle(z, b);
  },
  stirbt(z, b, g, seit) {
    schuetzeAlle(z);                           // der Kampf ist gewonnen
    const { baeumt, flug, liegt } = STERBEN, t = (seit - baeumt) / flug;
    if (seit < baeumt) {
      b.blick = drehe(b.blick, richtung(b.loch, AN_DER_WAND, b.blick), 0.12);
      setzeKopf(b, g, mische(b.kopf, weiter(b.loch, b.blick, -20), 0.12), b.kopf.hoch + (110 - b.kopf.hoch) * 0.1);
      b.von = { ...b.kopf };
    } else if (t < 1) {
      b.blick = richtung(b.von, AN_DER_WAND, b.blick);
      setzeKopf(b, g, mische(b.von, AN_DER_WAND, t * t), b.von.hoch * (1 - t * t), 20);
    } else {
      setzeKopf(b, g, AN_DER_WAND, 0, 20);
      if (b.wandAufAm === null) {
        b.wandAufAm = z.schritt;
        oeffneEcke(z);
        krach(z, b, AN_DER_WAND, 'einschlag', 24);
        ton(z, 'stirbt', AN_DER_WAND);
      }
      if (seit % 9 === 0) { const p = mische(b.loch, b.kopf, zufall(z.zufall)); b.spritzer.push({ x: p.x, y: p.y, ab: z.schritt }); bebe(z, 4, 12); }
    }
    if (seit < baeumt + flug + liegt) return;
    setzeHin(g, BEUTE);
    g.schonBis = 0;
    verletze(z, g, g.maxLeben, b.moerder);
  },
};

// Vor jedem Sprung kommen Angriffe mit sichtbarem Kopf. In Phase 1 immer Kopfschläge und Schwanz, danach 1 bis 4,
// Schläge und Zunge abwechselnd. So kommt jeder höchstens zweimal.
export function plane(z, b) {
  if (b.phase === 1) { b.plan = ['schlaege']; return; }
  const n = zufallGanz(z.zufall, 1, 4), erst = zufall(z.zufall) < 0.5 ? 0 : 1;
  b.plan = Array.from({ length: n }, (_, i) => ['schlaege', 'zunge'][(erst + i) % 2]);
}
function grolle(z, b) {
  b.zuletzt = b.plan.shift();
  const s = abwechselnd(z, b);
  b.ziel = s?.id ?? null;
  b.nach = b.zuletzt === 'zunge' && s ? hinein(s, 130) : { ...MITTE };
  wechsle(z, b, 'grollt');
  ton(z, 'grollen', b.nach);
}
function weiterImPlan(z, b) {
  if (!b.plan.length) { beginneSprung(z, b); return; }
  b.von = { ...b.kopf };
  wechsle(z, b, 'taucht');
}

export function rechneKampf(z) {
  const b = z.sandwurm, g = b && bossVonHier(z);
  if (!b) return;
  b.staub = b.staub.filter((s) => z.schritt < s.ab + 50);
  b.spritzer = b.spritzer.filter((s) => z.schritt < s.ab + 40);
  if (!g) return;
  if (b.wurm && b.zustand !== 'stirbt') {
    const teil = g.leben / g.maxLeben, phase = teil <= PHASE_3 ? 3 : teil <= PHASE_2 ? 2 : 1;
    if (phase > b.phase) { b.phase = phase; ton(z, 'bruellt', b.kopf); if (phase === 3) b.parasitenAb = z.schritt + 60; }
  }
  ZUSTAENDE[b.zustand](z, b, g, z.schritt - b.seit);
  if (b.zustand === 'tot') return;
  rechneSaeure(z, b, g);
  if (b.schwaenze.length) rechneSchwaenze(z, b, g);
  rechneParasiten(z, b);
  rechneKoerper(z, b, gefangener(z));
}

// Der letzte Treffer lässt ihn noch nicht sterben: Erst kracht er gegen die Wand.
export function beiTreffer(z, { ziel, weg, von }) {
  const b = z.sandwurm;
  if (!b) return;
  if (ziel.art === ZUNGENTEIL) { trifftZunge(z, b, ziel, weg, von); return; }
  if (b.id !== ziel.id) return;
  b.getroffenAm = z.schritt;
  if (ziel.leben > 0 || b.zustand === 'stirbt') return;
  ziel.leben = 1;
  if (!b.wurm) return;                         // die Mutter wird gefressen, nicht besiegt
  ziel.schonBis = z.schritt + STERBEN.baeumt + STERBEN.flug + STERBEN.liegt + 1;
  ziel.brennt = null;
  loescheZunge(z, b);
  raeumeParasiten(z, b);
  Object.assign(b, { moerder: von, schwaenze: [], schlag: null, wunde: null, saeure: [], plan: [], kopf: b.kopf ?? { ...b.loch, altX: b.loch.x, altY: b.loch.y, hoch: 0 } });
  ton(z, 'bruellt', b.kopf);
  wechsle(z, b, 'stirbt');
}

// Online-Abbruch: Wer allein weiterspielt, kämpft sofort gegen einen Boss für einen, der Anteil der Leben bleibt.
export function einerWeg(z) {
  const b = z.sandwurm, g = b && bossVonHier(z);
  if (!g || !b.zweit) return;
  b.zweit = false;
  g.leben /= LEBEN_ZU_ZWEIT;
  g.maxLeben /= LEBEN_ZU_ZWEIT;
}

// Er platzt. Der Schleim macht keinen Schaden, und nichts versperrt mehr den Weg.
export function beendeKampf(z, { sorte }) {
  if (sorte !== ART) return;
  const b = z.sandwurm;
  for (let i = 0; i < 9; i++) { const p = mische(b.loch, AN_DER_WAND, i / 8); b.spritzer.push({ x: p.x, y: p.y, ab: z.schritt, gross: true }); staub(z, b, p, 100); }
  z.knalle.push({ id: neueId(z), x: AN_DER_WAND.x, y: AN_DER_WAND.y, radius: 150, ab: z.schritt });
  Object.assign(b, { kopf: null, koerper: [], loecher: [], haelfte: null });
  raeumeKoerperWeg(z);
  bebe(z, 24, 70);
  ton(z, 'ende');
  wechsle(z, b, 'tot');
}
