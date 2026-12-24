// Der Ablauf des Kampfes gegen den Kerkermeister. Die Zahlen stehen in zahlen.js, der Spielstand in zustand.js.
import { UNVERWUNDBAR, boss } from '../kern/bosse.js';
import { bebe } from '../kern/kamera.js';
import { lebende, neueId, neuerGegner, verletze } from '../kern/schaden.js';
import { zufall, zufallGanz } from '../kern/zufall.js';
import { BILD, DECKE as WAND_OBEN, MITTE, UNTEN, arena } from './hangar.js';
import { DECKE, DROHNEN, LASER, LEBEN, LEBEN_ZU_ZWEIT, PHASE_2, STEHT } from './zahlen.js';
import { ART, DROHNE, FORT, bossVonHier, drehe, drohnen, liegende, richtung, setzeHin, wechsle } from './zustand.js';
import { ladeLaser, rechneLaser } from './laser.js';
import { UNSICHTBAR_AB, absprung, halteFern, hebeAb, lande, rechneStoesse, springe, sprungdauer } from './sprung.js';
import { lasseFallen, rechneBrocken, zerbrich } from './truemmer.js';
import { drohneWeg, rechneDrohnen, rufeAlle, schickeWeg, setzeUmDenBoss } from './drohnen.js';
import { gibTestausruestung } from './testausruestung.js';

const TUER = 'hangartuer';
export const KOMMT = 70;                       // Schritte, bis er von oben gelandet ist
export const STERBEN = { sprung: 40, landung: 80, knall: 140 };
export const AN_DER_WAND = { x: MITTE.x, y: WAND_OBEN + 70 };

boss(ART, {
  name: 'Kerkermeister',
  biom: 'basis',
  nummer: 1,
  phasen: [PHASE_2],
  arena,
  aufstellen(z) {
    const g = neuerGegner(z, { art: ART, x: FORT, y: FORT, radius: 80, leben: LEBEN });
    g.schonBis = UNVERWUNDBAR;
    z.kerkermeister = {
      id: g.id, zustand: 'wartet', seit: z.schritt, ab: null, ort: { ...MITTE }, nach: null, blick: { x: 0, y: 1 }, koerper: { x: 0, y: 1 }, wut: false,
      schuesse: 0, naechster: 0, laser: [], brocken: [], runden: 0, neueDrohnen: [], stoesse: [], moerder: null, getroffenAm: null, schaden: 0,
    };
    return g;
  },
});

// Hinter den Spielern geht der Aufzug zu. Zwei hauchdünne Wände, wie bei allen Türen.
function schliesseTuer(z) {
  const a = z.welt.aufzuege?.find((o) => o.zweck === 'start');
  if (!a) return;
  const { x, y, b, h } = a.tuer, strich = (ty) => ({ x, y: ty, b, h: 0, ecken: [{ x, y: ty }, { x: x + b, y: ty }], tuer: TUER });
  z.welt.waende = [...z.welt.waende, strich(y + 4), strich(y + h - 4)];
}

function stehe(z, b) {
  wechsle(z, b, 'steht');
  b.schuesse = zufallGanz(z.zufall, 1, 2);
  b.naechster = z.schritt + 30;
}

const ZUSTAENDE = {
  wartet(z, b) {
    const da = lebende(z.spieler);
    if (!da.length || !da.every((s) => s.y + s.radius < UNTEN)) return;
    b.ab = z.schritt;
    b.nach = { ...MITTE };
    schliesseTuer(z);
    z.welt.bildrand = BILD.kampf;
    if (globalThis.location?.hash === '#boss1') gibTestausruestung(z);
    wechsle(z, b, 'kommt');
  },
  kommt(z, b, g, seit) {
    if (seit < KOMMT) return;
    lande(z, b, g);
    g.schonBis = 0;                            // jetzt erscheint auch der Lebensbalken
    if (z.spieler.length > 1) g.leben = g.maxLeben = LEBEN * LEBEN_ZU_ZWEIT;
    rufeAlle(z, b);
    setzeUmDenBoss(z, b);
    stehe(z, b);
  },
  steht(z, b, g, seit) {
    if (!b.wut && g.leben <= g.maxLeben * PHASE_2) {
      b.wut = true;
      schickeWeg(z, b);
      beginneDecke(z, b);
      return;
    }
    if (b.laser.length) { b.naechster = z.schritt + LASER.pause; return; }
    if (b.schuesse && z.schritt >= b.naechster) { b.schuesse--; ladeLaser(z, b); return; }
    const ziel = lebende(z.spieler)[0];
    if (ziel) b.blick = drehe(b.blick, richtung(b.ort, ziel, b.blick), 0.06);
    if (b.schuesse || seit < STEHT || z.schritt < b.naechster) return;
    if (b.wut && b.runden >= DECKE.sprungrunden) { beginneDecke(z, b); return; }
    if (b.wut && !liegende(z).length) b.runden++;
    springe(z, b);
  },
  springt(z, b, g, seit) {
    if (seit === absprung(b)) hebeAb(z, g, sprungdauer(b) - absprung(b));
    if (seit === absprung(b) + UNSICHTBAR_AB) b.koerper = richtung(b.ort, b.nach, b.koerper);
    if (seit < sprungdauer(b)) return;
    lande(z, b, g);
    setzeUmDenBoss(z, b);
    stehe(z, b);
  },
  decke(z, b, g, seit) {
    g.schonBis = z.schritt + 2;
    b.blick = drehe(b.blick, { x: 0, y: -1 }, 0.12);
    if (seit === DECKE.laden) bebe(z, 7, 90);
    if (seit === DECKE.warnung) lasseFallen(z, b);
    if (seit >= DECKE.dauer) { b.runden = 0; springe(z, b); }
  },
  stirbt(z, b, g, seit) {
    for (const s of lebende(z.spieler)) s.schonBis = Math.max(s.schonBis, z.schritt + 2);      // der Kampf ist gewonnen
    if (seit === STERBEN.sprung) setzeHin(g, { x: FORT, y: FORT });
    if (seit === STERBEN.landung) { b.ort = { ...AN_DER_WAND }; bebe(z, 12, 30); }
    if (seit > STERBEN.landung && seit % 8 === 0) knallBei(z, b.ort, 70, 50);
    if (seit < STERBEN.knall) return;
    setzeHin(g, MITTE);                        // hier fallen seine Funde
    g.schonBis = 0;
    verletze(z, g, g.maxLeben, b.moerder);
  },
};

function beginneDecke(z, b) { b.laser = []; b.schuesse = 0; wechsle(z, b, 'decke'); }

// Was in z.knalle steht, ist nur ein Bild und macht keinen Schaden.
function knallBei(z, p, streut, radius) {
  const daneben = () => (zufall(z.zufall) - 0.5) * 2 * streut;
  z.knalle.push({ id: neueId(z), x: p.x + daneben(), y: p.y + daneben(), radius, ab: z.schritt });
}

export function rechneKampf(z) {
  const b = z.kerkermeister, g = b && bossVonHier(z);
  if (!g) return;
  b.schaden *= 1 - 1 / DROHNEN.gemessenUeber;
  ZUSTAENDE[b.zustand](z, b, g, z.schritt - b.seit);
  if (b.zustand === 'tot') return;
  rechneLaser(z, b);
  rechneBrocken(z, b);
  rechneStoesse(z, b);
  if (b.zustand === 'steht' || b.zustand === 'decke') halteFern(z, b, g);
  const inDerLuft = b.zustand === 'springt' && z.schritt - b.seit >= absprung(b);
  if (b.ab !== null && b.zustand !== 'kommt' && !inDerLuft) rechneDrohnen(z, b, g);
}

// Der letzte Treffer lässt ihn noch nicht sterben: Erst springt er an die obere Wand.
export function beiTreffer(z, { ziel, weg, von }) {
  if (ziel.art === DROHNE) ziel.getroffenAm = z.schritt;
  const b = z.kerkermeister;
  if (b?.id !== ziel.id) return;
  b.getroffenAm = z.schritt;
  b.schaden += (weg * 60) / DROHNEN.gemessenUeber;
  if (ziel.leben > 0 || b.zustand === 'stirbt') return;
  ziel.leben = 1;
  ziel.schonBis = z.schritt + STERBEN.knall + 1;
  ziel.brennt = null;
  Object.assign(b, { moerder: von, laser: [], brocken: [], schuesse: 0, blick: { x: 0, y: -1 } });
  for (const s of z.geschosse) if (s.team === 'gegner') s.weg = true;
  wechsle(z, b, 'stirbt');
}

// Online-Abbruch: Wer allein weiterspielt, kämpft sofort gegen einen Boss für einen, der Anteil der Leben bleibt.
export function einerWeg(z) {
  const b = z.kerkermeister, g = b && bossVonHier(z);
  if (!g || g.maxLeben === LEBEN) return;
  g.leben /= LEBEN_ZU_ZWEIT;
  g.maxLeben = LEBEN;
  schickeWeg(z, b);
}

export function beiTod(z, { ziel }) {
  if (ziel.art !== DROHNE) return;
  z.knalle.push({ id: ziel.id, x: ziel.x, y: ziel.y, radius: 60, ab: z.schritt });
  if (z.kerkermeister && z.kerkermeister.zustand !== 'tot') drohneWeg(z, z.kerkermeister, ziel);
}

// Mit dem großen Knall gehen auch die Drohnen kaputt, und die Wand ist offen.
export function beendeKampf(z, { sorte }) {
  if (sorte !== ART) return;
  const b = z.kerkermeister;
  wechsle(z, b, 'tot');
  bebe(z, 22, 70);
  zerbrich(z, () => true);                     // nichts soll auf den Funden oder vor dem Ausgang liegen
  z.welt.bildrand = BILD.danach;
  for (const s of z.geschosse) if (s.team === 'gegner') s.weg = true;
  for (const g of drohnen(z)) {
    g.tot = true;
    z.knalle.push({ id: g.id, x: g.x, y: g.y, radius: 60, ab: z.schritt });
  }
  z.knalle.push({ id: neueId(z), x: AN_DER_WAND.x, y: AN_DER_WAND.y - 40, radius: 250, ab: z.schritt });
  for (let i = 0; i < 5; i++) knallBei(z, AN_DER_WAND, 130, 110);
}
