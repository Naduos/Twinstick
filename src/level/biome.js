// Was ein Biom zu seinen Leveln mitbringen kann. Alles steht direkt in der Anmeldung biom('biom1', { ... }), jedes Feld
// außer map ist freiwillig. Was fehlt, sieht aus wie in der Basis. Wie es benutzt wird, steht in LIESMICH.md.
//
//   name        ob er am Anfang des Abschnitts zu sehen ist, ist noch offen, siehe PLAN.md
//   map         (z, station, hilfe) => Welt. In z.welt steht dabei noch die alte Map. hilfe siehe unten
//   uebergang   { boden(ctx, z, a), oben(ctx, z, a, { zu, lampen }) }: malt Ankunft und Ausgang statt der Aufzüge
//   tuer        (ctx, t, zu, wieWeit): malt eine Tür der Türräume
//   auftritte   { ranke: { schaden, unten(ctx, a, t), oben(ctx, a, t) } }: eigene Arten, wie Gegner in Wellen auftauchen
//   ausblick    (px, breite, hoehe): was man durch das Loch in der Wand davon sieht, das malt "boss1"
import { BASIS, biomVon } from '../kern/biome.js';
import { bossVon } from '../kern/bosse.js';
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

export function neueBiomMap(z, station) {
  const welt = biomVon(station.biom).map(z, station, hilfe(station.biom));
  const fehler = (text) => { throw new Error(`Map von "${station.biom}": ${text}`); };
  const raeume = welt.raeume ?? [], kennt = (id) => raeume.some((r) => r.id === id);
  const ausgaenge = (welt.aufzuege ?? []).filter((a) => a.zweck === 'ausgang');
  if (ausgaenge.length !== 1) fehler('In aufzuege muss genau ein Übergang mit zweck "ausgang" stehen');
  if (!kennt(ausgaenge[0].raum)) fehler('Der Ausgang braucht raum, den Bereich davor');
  for (const t of welt.tuerraeume ?? []) if (!kennt(t.raum)) fehler(`Den Türraum ${t.raum} gibt es nicht in raeume`);
  return {
    gaenge: [], einrichtung: [], ...welt, biom: station.biom,
    raeume: raeume.map((r) => ({ tueren: [], ...r })),
    tuerraeume: (welt.tuerraeume ?? []).map((t) => ({ luken: [], eingang: 0, ...t })),
  };
}
