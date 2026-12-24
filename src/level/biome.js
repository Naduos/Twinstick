// Was ein Biom zu seinen Leveln mitbringen kann. Alles steht direkt in der Anmeldung biom('biom1', { ... }), jedes Feld
// außer map ist freiwillig. Was fehlt, sieht aus wie in der Basis. Wie es benutzt wird, steht in LIESMICH.md.
//
//   name        steht am Anfang des Abschnitts groß über der Levelnummer
//   map         (z, station, hilfe) => Welt. In z.welt steht dabei noch die alte Map. hilfe siehe unten
//   uebergang   { boden(ctx, z, a), oben(ctx, z, a, { zu, lampen }) }: malt Ankunft und Ausgang statt der Aufzüge
//   tuer        (ctx, t, zu, wieWeit): malt eine Tür der Türräume
//   auftritte   { ranke: { schaden, unten(ctx, a, t), oben(ctx, a, t) } }: eigene Arten, wie Gegner in Wellen auftauchen
//   ausblick    (px, breite, hoehe): was man durch das Loch in der Wand davon sieht, das malt "boss1"
import { BASIS, biomVon } from '../kern/biome.js';
import { bossVon } from '../kern/bosse.js';
import { alleGebiete, imGebiet, umriss } from '../kern/gebiete.js';
import { artVon, artenIn } from '../kern/gegner/arten.js';
import { mehrGegner, sucheStellen, vermehre } from './gegnerplaetze.js';
import { neueWelle } from './tuerraeume.js';
import { messeWege } from './wege.js';

const DIE_BASIS = { name: 'Die Basis' };

const vomBiom = (name) => (!name || name === BASIS ? DIE_BASIS : biomVon(name));

// Das Biom der jetzigen Map. In einer Arena ist es das Biom des Bosses, denn ein Boss aus der Basis kann auch
// woanders einspringen. Der Endboss gehört zu keinem Biom, er kann uebergang selbst mitbringen.
export function biomDaten(z) {
  if (!z.welt.boss) return vomBiom(z.welt.biom);
  const { biom, uebergang } = bossVon(z.welt.boss);
  return uebergang ? { ...vomBiom(biom), uebergang } : vomBiom(biom);
}

// Bereiche dürfen nichts aus "level" importieren, darum bekommt map diese Funktionen mit.
// neueWelle(q, raum, anzahl, frei, luken) würfelt eine Welle aus den Gegnerarten des Bioms, oder null bei zu wenig Platz.
const hilfe = (biom) => ({
  mehrGegner, vermehre, sucheStellen, messeWege,
  neueWelle(q, raum, anzahl, frei, luken = []) {
    const arten = Object.fromEntries(artenIn(biom).map((art) => [art, artVon({ art }).auftritt]));
    return neueWelle(q, raum, anzahl, luken, frei, arten);
  },
});

// Gegner und Wellen, die in keinem Gebiet stehen. Sollte immer leer sein, tests/gebiete.test.mjs prüft es für jedes Biom.
export function ausserhalb(welt) {
  const wellen = welt.tuerraeume.flatMap((t) => t.wellen.flat().map((p) => ({ p, wo: [welt.raeume.find((r) => r.id === t.raum)] })));
  const plaetze = (welt.gegnerplaetze ?? []).map((p) => ({ p, wo: alleGebiete(welt) }));
  return [...plaetze, ...wellen].filter(({ p, wo }) => !wo.some((g) => imGebiet(g, p))).map(({ p }) => p);
}

export function neueBiomMap(z, station) {
  const welt = biomVon(station.biom).map(z, station, hilfe(station.biom));
  const fehler = (text) => { throw new Error(`Map von "${station.biom}": ${text}`); };
  const raeume = welt.raeume ?? [], kennt = (id) => raeume.some((r) => r.id === id);
  const ausgaenge = (welt.aufzuege ?? []).filter((a) => a.zweck === 'ausgang');
  if (ausgaenge.length !== 1) fehler('In aufzuege muss genau ein Übergang mit zweck "ausgang" stehen');
  if (!kennt(ausgaenge[0].raum)) fehler('Der Ausgang braucht raum, den Bereich davor');
  for (const t of welt.tuerraeume ?? []) if (!kennt(t.raum)) fehler(`Den Türraum ${t.raum} gibt es nicht in raeume`);
  const fertig = {
    gaenge: [], einrichtung: [], ...welt, biom: station.biom,
    raeume: raeume.map((r) => ({ tueren: [], ...(r.stuecke && umriss(r.stuecke)), ...r })),
    tuerraeume: (welt.tuerraeume ?? []).map((t) => ({ luken: [], eingang: 0, ...t })),
  };
  const draussen = ausserhalb(fertig);               // kein Absturz, das Spiel geht damit weiter
  if (draussen.length) console.error(`Map von "${station.biom}": ${draussen.length} Gegner stehen in keinem Gebiet, der erste bei ${draussen[0].x}, ${draussen[0].y}`);
  return fertig;
}
