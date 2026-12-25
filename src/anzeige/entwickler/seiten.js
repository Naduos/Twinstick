// Die drei Seiten des Entwicklermenüs. Aufbau wie in ../menues/seiten.js. Was sie einstellen, steht in kern/entwickler.js.
//
// Hier führen links und rechts zum Feld daneben. A stellt weiter, L1 und R1 (Q und E) vor und zurück.
// Jeder Punkt hat zusätzlich:
//   art    wie bild.js ihn malt
//   wert   was im Feld steht, reihe ist die Farbe dazu
// In z.menue steht mehr: wer (Platz), slot, stelle (Platz der Erweiterung), stufe (Seltenheit), zurWahl (Punkt davor).
import {
  HILFEN, ORTE, WAFFENPLAETZE, ausruestungVon, beginneAlsEntwickler, einstellung, hilfen, kannSpringen, plaetzeIn, schalteHilfe,
  setzeAusruestung, setzeOrt, springe, startpunkte,
} from '../../kern/entwickler.js';
import { SELTENHEITEN, SLOTS, alleSorten, beschreibung, einzigartigeSorten, istEinzigartig, passtHinein, stecktSchon } from '../../kern/gegenstaende.js';
import { beginneRun, oeffneBeitritt, weiter } from '../../kern/lauf.js';
import { alleVerbesserungen, karte } from '../../kern/verbesserungen.js';
import { SETS, gleich, setVon, welchesSet } from './sets.js';

const sortenVon = (art) => [...alleSorten(art), ...einzigartigeSorten(art)];         // hier gibt es auch die Einzigartigen, immer in ihrer eigenen Stufe
const STUFEN = Object.keys(SELTENHEITEN);
const HILFSNAMEN = { unverwundbar: 'Unverwundbar', einTreffer: 'Gegner: ein Treffer', ohneCooldown: 'Tools ohne Cooldown' };
export const SLOTNAMEN = { standardwaffe: 'Waffe', schulterL: 'Links', schulterR: 'Rechts', ruecken: 'Rücken' };
const SLOTLISTE = Object.keys(SLOTS);

// Der nächste oder vorige Eintrag, am Ende geht es von vorne los
export const naechster = (liste, jetzt, r) => liste[(liste.indexOf(jetzt) + (r < 0 && !liste.includes(jetzt) ? 0 : r) + liste.length) % liste.length];

// Ein Feld mit einem Wert. stelle(z, r): r ist 1 für weiter und -1 für zurück. Ein Klick links geht zurück.
const wertfeld = (p, stelle) => ({
  art: 'wert', klein: true, h: 18, ...p,
  tun: (z) => stelle(z, 1), seitlich: stelle, klick: (z, x) => stelle(z, x < p.x + p.b / 3 ? -1 : 1),
});
const feld = (p, tun) => ({ klein: true, h: 18, ...p, tun });

// --- Startpunkt und Testhilfen

const ortname = (biom) => ORTE.find((o) => o.biom === biom).name;

function stelleBiom(z, r) {
  setzeOrt(naechster(ORTE.map((o) => o.biom), einstellung().ort.biom, r));
}
function stelleStart(z, r) {
  const { biom, start } = einstellung().ort, punkte = startpunkte(biom);
  if (punkte.length) setzeOrt(biom, naechster(punkte.map((p) => p.start), start, r));
}

function losgehts(z, m) {
  if (!kannSpringen()) return;
  if (z.phase === 'start') { oeffneBeitritt(z); Object.assign(m, { seite: 'beitritt', wahl: 0, vorher: null, entwickler: true }); return; }
  springe(z);
  weiter(z);
}

// Der Run beginnt, nachdem alle mitmachen
export function starteRun(z, m) {
  beginneRun(z);
  if (m.entwickler) beginneAlsEntwickler(z);
}

function hauptpunkte(z) {
  const { biom, start } = einstellung().ort, an = hilfen(z), geht = kannSpringen();
  return [
    wertfeld({ text: 'Biom', x: 20, y: 53, b: 208, wert: ortname(biom) }, stelleBiom),
    wertfeld({ text: 'Start', x: 20, y: 75, b: 208, wert: startpunkte(biom).find((p) => p.start === start)?.name ?? 'Noch nicht fertig', reihe: geht ? 'metall' : 'rot' }, stelleStart),
    ...HILFEN.map((h, i) => feld({ art: 'schalter', text: HILFSNAMEN[h], x: 20, y: 121 + i * 22, b: 208, an: an[h] }, () => schalteHilfe(z, h))),
    ...[0, 1].map((wer) => feld({ art: 'spieler', text: `Spieler ${wer + 1}`, x: 252, y: 53 + wer * 54, b: 208, h: 50, wer },
      (_, m) => Object.assign(m, { seite: 'ausruestung', wahl: 0, wer }))),
    { art: 'knopf', text: z.phase === 'laeuft' ? 'Springen' : 'Run starten', x: 165, y: 231, b: 150, h: 20, aus: !geht, tun: losgehts },
  ];
}

// --- Ausrüstung eines Spielers

const wer = (z) => z.menue?.wer ?? 0;
export const ausruestung = (z) => ausruestungVon(z, wer(z));

// aendere(a) bekommt eine Kopie und darf darin alles ändern
function aendere(z, wie) {
  const a = structuredClone(ausruestung(z));
  setzeAusruestung(z, wer(z), wie(a) ?? a);
}

const stelleSet = (z, r) => {
  const i = welchesSet(ausruestung(z));
  setzeAusruestung(z, wer(z), setVon(i < 0 ? (r > 0 ? 0 : SETS.length - 1) : (i + r + SETS.length) % SETS.length));
};
const fuerBeide = (z) => setzeAusruestung(z, 1 - wer(z), ausruestung(z));

const stelleTool = (slot) => (z, r) => aendere(z, (a) => {
  const alt = a.slots[slot], sorte = naechster([null, ...sortenVon(SLOTS[slot].art)], alt?.sorte ?? null, r);
  a.slots[slot] = sorte && { sorte, seltenheit: alt?.seltenheit ?? 'haeufig', erweiterungen: alt?.erweiterungen ?? [] };     // was nicht passt, fällt weg
});
const stelleStufe = (slot) => (z, r) => aendere(z, (a) => {
  const g = a.slots[slot];
  if (!g) return;
  if (g.plaetze) g.plaetze = naechster(WAFFENPLAETZE, g.plaetze, r);
  else if (!istEinzigartig(g.sorte)) g.seltenheit = naechster(STUFEN, g.seltenheit, r);
});
const schalteKarte = (sorte) => (z) => aendere(z, (a) => { a.karten = a.karten.includes(sorte) ? a.karten.filter((k) => k !== sorte) : [...a.karten, sorte]; });

export const zeileY = (i) => 57 + i * 32;
export const KARTEN_Y = 187;

// Bis zu vier Karten stehen in einer Zeile, bei mehr werden es zwei und die Felder schmaler.
function kartenpunkte(a) {
  const alle = alleVerbesserungen(), zwei = alle.length > 4, spalten = zwei ? Math.ceil(alle.length / 2) : 4, breit = Math.floor(444 / spalten);
  return alle.map((sorte, i) => feld({
    art: 'karte', text: karte(sorte).name, x: 20 + (i % spalten) * breit, y: KARTEN_Y + 16 + Math.floor(i / spalten) * 17, b: breit - 4, h: zwei ? 15 : 20, an: a.karten.includes(sorte),
  }, schalteKarte(sorte)));
}

function oeffneErweiterung(slot, stelle, e) {
  return (z, m) => {
    const passende = passendeZu(ausruestung(z).slots[slot]);
    Object.assign(m, { seite: 'erweiterung', slot, stelle, stufe: e && !istEinzigartig(e.sorte) ? e.seltenheit : m.stufe ?? 'haeufig', zurWahl: m.wahl, wahl: Math.max(0, passende.indexOf(e?.sorte)) });
  };
}

// Die Plätze der Erweiterungen stehen ganz hinten, denn ihre Zahl ändert sich mit der Seltenheit.
function ausruestungspunkte(z) {
  const a = ausruestung(z), set = welchesSet(a);
  return [
    wertfeld({ text: 'Fertiges Set', x: 20, y: 34, b: 288, wert: SETS[set]?.name ?? 'Eigene Auswahl' }, stelleSet),
    feld({ art: 'mitte', text: gleich(a, ausruestungVon(z, 1 - wer(z))) ? 'Beide gleich' : 'Für beide übernehmen', x: 314, y: 34, b: 146 }, fuerBeide),
    ...SLOTLISTE.flatMap((slot, i) => {
      const g = a.slots[slot], y = zeileY(i) + 3, waffe = slot === 'standardwaffe';
      const name = { text: g ? beschreibung(g).name : 'Leer', x: 64, y, b: 124, h: 20, reihe: g ? 'metall' : 'rauch' };
      return [
        waffe ? feld({ ...name, art: 'mitte' }, () => {}) : wertfeld({ ...name, nurWert: true }, stelleTool(slot)),
        wertfeld({
          text: !g ? '-' : g.plaetze ? `${g.plaetze} Plätze` : SELTENHEITEN[g.seltenheit].name, x: 194, y, b: 92, h: 20, nurWert: true,
          reihe: !g ? 'rauch' : g.plaetze ? 'metall' : SELTENHEITEN[g.seltenheit].farbe,
        }, stelleStufe(slot)),
      ];
    }),
    ...kartenpunkte(a),
    ...SLOTLISTE.flatMap((slot, i) => {
      const g = a.slots[slot];
      return Array.from({ length: g ? plaetzeIn(g) : 0 }, (_, n) => {
        const e = g.erweiterungen[n] ?? null;
        return feld({ art: 'platz', text: '', x: 296 + n * 24, y: zeileY(i) + 3, b: 20, h: 20, e }, oeffneErweiterung(slot, Math.min(n, g.erweiterungen.length), e));
      });
    }),
  ];
}

// --- Eine Erweiterung aussuchen

const passendeZu = (g, platz) => sortenVon('erweiterung').filter((sorte) => g && passtHinein({ sorte }, g) && !stecktSchon({ sorte }, g, platz));
export const offenerSlot = (z) => ausruestung(z).slots[z.menue?.slot ?? 'standardwaffe'];
const zurAusruestung = (z, m) => Object.assign(m, { seite: 'ausruestung', wahl: m.zurWahl });

const nimm = (sorte) => (z, m) => {
  aendere(z, (a) => { a.slots[m.slot].erweiterungen[m.stelle] = { sorte, seltenheit: m.stufe }; });
  zurAusruestung(z, m);
};
const leere = (z, m) => {
  aendere(z, (a) => { a.slots[m.slot].erweiterungen.splice(m.stelle, 1); });
  zurAusruestung(z, m);
};
const stelleSeltenheit = (z, r) => { z.menue.stufe = naechster(STUFEN, z.menue.stufe, r); };

function erweiterungspunkte(z) {
  const sorten = passendeZu(offenerSlot(z), z.menue?.stelle), jetzt = z.menue?.stufe ?? 'haeufig';
  const [spalten, abstand, gross] = sorten.length > 16 ? [10, 28, 24] : [8, 35, 28];
  return [
    ...sorten.map((sorte, i) => ({
      ...feld({ art: 'platz', text: '', x: 104 + (i % spalten) * abstand, y: 62 + Math.floor(i / spalten) * abstand, b: gross, h: gross, e: { sorte, seltenheit: istEinzigartig(sorte) ? 'einzigartig' : jetzt } }, nimm(sorte)),
      seitlich: stelleSeltenheit,
    })),
    ...STUFEN.map((s, i) => ({
      ...feld({ art: 'stufe', text: SELTENHEITEN[s].name, x: 95 + i * 73, y: 157, b: 71, an: s === jetzt, reihe: SELTENHEITEN[s].farbe }, (_, m) => { m.stufe = s; }),
      seitlich: stelleSeltenheit,
    })),
    feld({ art: 'mitte', text: 'Platz leeren', x: 180, y: 182, b: 120 }, leere),
  ];
}

export const ENTWICKLERSEITEN = {
  entwickler: { flaeche: true, punkte: hauptpunkte, zurueck: (z, m) => Object.assign(m, m.vorher, { vorher: null }) },
  ausruestung: { flaeche: true, punkte: ausruestungspunkte, zurueck: (z, m) => Object.assign(m, { seite: 'entwickler', wahl: 2 + HILFEN.length + wer(z) }) },
  erweiterung: { flaeche: true, punkte: erweiterungspunkte, zurueck: zurAusruestung },
};
