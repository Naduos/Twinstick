// Entwicklermenü zum Testen: Startpunkt, Ausrüstung und Testhilfen. Das Menü selbst steht in src/anzeige/entwickler/.
//
// z.entwickler ist null, solange nichts davon benutzt wird, sonst:
//   hilfen    { unverwundbar, einTreffer, ohneCooldown }
//   plaetze   pro Platz: so viele Plätze hat die Standardwaffe mindestens. null, wenn nichts eingestellt ist
//   vonVorn   true: Der Run begann im Entwicklermenü, "Neuer Run" beginnt wieder genauso
// Solche Runs zählen nicht für Rekorde. Online gibt es das Menü nicht.
//
// Was eingestellt ist, bleibt im Browser gemerkt:
//   { ort: { biom, start }, hilfen, spieler: [ausruestung, ausruestung] }
//   start         'level1' bis 'level3' oder der Name eines Bosses
//   ausruestung   { slots: { schulterL: null oder { sorte, seltenheit, plaetze, erweiterungen: [{ sorte, seltenheit }] } }, karten: [sorte] }
//                 plaetze gibt es nur bei der Standardwaffe
import { BASIS, alleBiome } from './biome.js';
import { bosseIn, endbosse } from './bosse.js';
import { SELTENHEITEN, SLOTS, alleSorten, einzigartigeSorten, istEinzigartig, neuerGegenstand, passtHinein, passtInSlot, stecktSchon } from './gegenstaende.js';
import { LEVEL_PRO_ABSCHNITT, STATIONEN, bossStation } from './run.js';
import { neueId } from './schaden.js';
import { lies, schreibe } from './speicher.js';
import { melde, system } from './systeme.js';
import { alleVerbesserungen, gibVerbesserung } from './verbesserungen.js';
import { PLAETZE } from './werte.js';

export const HILFEN = ['unverwundbar', 'einTreffer', 'ohneCooldown'];
export const WAFFENPLAETZE = [3, 4, 5];

// Nur neutrale Namen: Die beiden Biome und ihre Bosse sind eine Überraschung.
const ENDBOSS = 'endboss';
export const ORTE = [
  { biom: BASIS, name: 'Die Basis', abschnitt: 1 },
  { biom: 'biom1', name: 'Biom von Robert', abschnitt: 2 },
  { biom: 'biom2', name: 'Biom von Naduos', abschnitt: 3 },
  { biom: ENDBOSS, name: 'Endboss', abschnitt: 3 },
];

const LEVEL = Array.from({ length: LEVEL_PRO_ABSCHNITT }, (_, i) => ({ start: `level${i + 1}`, name: `Level ${i + 1}` }));
const bosspunkte = (sorten, name) => sorten.map((sorte, i) => ({ start: sorte, name: `${name} ${i + 1}` }));

// Wo man in einem Biom beginnen kann. Leer, solange es noch nicht fertig ist.
export function startpunkte(biom) {
  if (biom === ENDBOSS) return bosspunkte(endbosse(), 'Endboss');
  if (biom !== BASIS && !alleBiome().includes(biom)) return [];
  return [...LEVEL, ...bosspunkte(bosseIn(biom), 'Boss')];
}

// --- Was eingestellt ist. Gibt es etwas davon nicht mehr, fällt es weg.

const keineHilfen = () => Object.fromEntries(HILFEN.map((h) => [h, false]));
// Einzigartiges gibt es nur in seiner eigenen Stufe, alles andere nie darin.
const stufe = (sorte, s) => (istEinzigartig(sorte) ? 'einzigartig' : SELTENHEITEN[s] && !SELTENHEITEN[s].eigen ? s : 'haeufig');
const gibtEs = (art, sorte) => alleSorten(art).includes(sorte) || einzigartigeSorten(art).includes(sorte);
export const leereAusruestung = () => ({ slots: { standardwaffe: { sorte: 'standardwaffe', seltenheit: 'haeufig', plaetze: WAFFENPLAETZE[0], erweiterungen: [] }, schulterL: null, schulterR: null, ruecken: null }, karten: [] });
export const plaetzeIn = (g) => g.plaetze ?? SELTENHEITEN[g.seltenheit].slots;

function pruefeSlot(slot, g) {
  if (!g || !gibtEs(SLOTS[slot].art, g.sorte)) return null;
  const waffe = slot === 'standardwaffe';
  const sauber = { sorte: g.sorte, seltenheit: waffe ? 'haeufig' : stufe(g.sorte, g.seltenheit) };
  if (waffe) sauber.plaetze = WAFFENPLAETZE.includes(g.plaetze) ? g.plaetze : WAFFENPLAETZE[0];
  sauber.erweiterungen = (g.erweiterungen ?? []).filter((e) => gibtEs('erweiterung', e?.sorte))
    .map((e) => ({ sorte: e.sorte, seltenheit: stufe(e.sorte, e.seltenheit) })).slice(0, plaetzeIn(sauber));
  sauber.erweiterungen = sauber.erweiterungen.filter((e) => passtHinein(e, sauber))       // mit allem, was schon eingebaut ist
    .filter((e, i, alle) => !stecktSchon(e, { ...sauber, erweiterungen: alle.slice(0, i) }));
  return sauber;
}

export function pruefeAusruestung(a) {
  const leer = leereAusruestung();
  return {
    slots: Object.fromEntries(Object.keys(SLOTS).map((slot) => [slot, pruefeSlot(slot, a?.slots?.[slot]) ?? leer.slots[slot]])),
    karten: alleVerbesserungen().filter((k) => a?.karten?.includes(k)),
  };
}

export function einstellung() {
  const e = lies('entwickler'), ort = ORTE.find((o) => o.biom === e?.ort?.biom) ?? ORTE[0], punkte = startpunkte(ort.biom);
  return {
    ort: { biom: ort.biom, start: (punkte.find((p) => p.start === e?.ort?.start) ?? punkte[0])?.start ?? null },
    hilfen: Object.fromEntries(HILFEN.map((h) => [h, e?.hilfen?.[h] === true])),
    spieler: Array.from({ length: PLAETZE }, (_, i) => pruefeAusruestung(e?.spieler?.[i])),
  };
}
const merke = (neu) => schreibe('entwickler', { ...einstellung(), ...neu });

export const setzeOrt = (biom, start = null) => merke({ ort: { biom, start } });

// --- Im Run

function schalteEin(z) {
  z.run.gilt = false;
  z.entwickler ??= { hilfen: keineHilfen(), plaetze: Array(PLAETZE).fill(null), vonVorn: false };
  return z.entwickler;
}

const imRun = (z) => z.phase === 'laeuft';
const spielerAuf = (z, platz) => (imRun(z) ? z.spieler.find((s) => s.platz === platz) : null);

// Mitten im Run zählt, was wirklich gilt, vorher, was gemerkt ist.
export const hilfen = (z) => (imRun(z) ? z.entwickler?.hilfen ?? keineHilfen() : einstellung().hilfen);
export function schalteHilfe(z, name) {
  const neu = { ...hilfen(z), [name]: !hilfen(z)[name] };
  merke({ hilfen: neu });
  if (imRun(z)) schalteEin(z).hilfen = neu;
}

const beschreibe = (g) => g && {
  sorte: g.sorte, seltenheit: g.seltenheit, ...(g.plaetze && { plaetze: g.plaetze }),
  erweiterungen: g.erweiterungen.map((e) => ({ sorte: e.sorte, seltenheit: e.seltenheit })),
};

export function ausruestungVon(z, platz) {
  const s = spielerAuf(z, platz);
  if (!s) return einstellung().spieler[platz];
  return pruefeAusruestung({
    slots: Object.fromEntries(Object.entries(s.slots).map(([slot, g]) => [slot, beschreibe(g)])),
    karten: s.verbesserungen.map((v) => v.sorte),
  });
}

export function setzeAusruestung(z, platz, a) {
  const spieler = einstellung().spieler, s = spielerAuf(z, platz);
  spieler[platz] = pruefeAusruestung(a);
  merke({ spieler });
  if (s) ruesteAus(z, s, spieler[platz]);
}

// Was gleich bleibt, wird nicht angefasst, so läuft sein Cooldown weiter.
function ruesteAus(z, s, a) {
  const { plaetze } = schalteEin(z);
  for (const [slot, soll] of Object.entries(a.slots)) {
    if (!soll) { s.slots[slot] = null; continue; }
    if (!passtInSlot(soll, slot)) throw new Error(`"${soll.sorte}" passt nicht in den Slot "${slot}"`);
    const alt = s.slots[slot], g = alt?.sorte === soll.sorte ? alt : neuerGegenstand(z, soll.sorte);
    if (JSON.stringify(beschreibe(g)) !== JSON.stringify(soll)) {
      g.seltenheit = soll.seltenheit;
      g.erweiterungen = soll.erweiterungen.map((e) => ({ id: neueId(z), ...e, erweiterungen: [] }));
      if (soll.plaetze) g.plaetze = soll.plaetze;
    }
    s.slots[slot] = g;
  }
  plaetze[s.platz] = a.slots.standardwaffe.plaetze;
  s.verbesserungen = s.verbesserungen.filter((v) => a.karten.includes(v.sorte));
  for (const k of a.karten) if (!s.verbesserungen.some((v) => v.sorte === k)) gibVerbesserung(z, s, k);
}

// Die Station, bei der man landet
function zielstation({ biom, start }) {
  if (biom === ENDBOSS) return STATIONEN;
  const { abschnitt } = ORTE.find((o) => o.biom === biom), level = LEVEL.findIndex((l) => l.start === start);
  return level < 0 ? bossStation(abschnitt) : bossStation(abschnitt - 1) + level + 1;
}

export const kannSpringen = () => einstellung().ort.start !== null;

// Bestellt die Map am eingestellten Ort, "level" baut sie. Alle haben dort volle Leben.
export function springe(z) {
  const { ort } = einstellung(), nummer = zielstation(ort), { run } = z;
  if (ort.start === null) return;
  schalteEin(z);
  if (ort.biom === ENDBOSS) run.endboss = ort.start;
  else if (nummer === bossStation(ORTE.find((o) => o.biom === ort.biom).abschnitt)) {
    const hier = nummer / bossStation(1) - 1, woanders = run.bosse.indexOf(ort.start);
    if (woanders >= 0) run.bosse[woanders] = run.bosse[hier];       // sonst käme er zweimal
    run.bosse[hier] = ort.start;
  }
  run.nummer = nummer - 1;                                          // die neue Map ist eine Station weiter
  run.siegAm = null;
  for (const s of z.spieler) {
    if (s.tot) { s.tot = false; s.totSeit = null; }
    s.leben = s.maxLeben;
  }
  melde(z, 'springe', {});
}

// Ein neuer Run mit allem, was eingestellt ist. Die Spieler sind schon dabei.
export function beginneAlsEntwickler(z) {
  const e = einstellung(), stand = schalteEin(z);
  stand.hilfen = e.hilfen;
  stand.vonVorn = true;
  for (const s of z.spieler) ruesteAus(z, s, e.spieler[s.platz]);
  springe(z);
}

system({
  name: 'entwickler',
  imZeitstopp: true,
  reihenfolge: 950,                    // nach "waffen": Dort bekommt die Standardwaffe bei jeder neuen Map ihre Plätze
  bei: {
    neueWelt(z) {
      if (!z.entwickler) return;
      for (const { platz, slots: { standardwaffe: g } } of z.spieler) if (g) g.plaetze = Math.max(g.plaetze ?? 0, z.entwickler.plaetze[platz] ?? 0);
    },
  },
  schritt(z) {
    if (!z.entwickler?.hilfen.ohneCooldown) return;
    for (const s of z.spieler) for (const g of Object.values(s.slots)) if (g?.vollAb > z.schritt || g?.bereitAb > z.schritt) g.bereitAb = g.vollAb = z.schritt;
  },
});
