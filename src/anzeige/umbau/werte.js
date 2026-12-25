// Werte vorher und nachher, aus den fertig gerechneten Werten der Gegenstände.
import { beschreibung, werteVon } from '../../kern/gegenstaende.js';

const prozent = (name) => (w) => (w[name] === undefined ? undefined : w[name] * 100);

// Was angezeigt wird, das Wichtigste zuerst. besser: 1 = mehr ist besser, -1 = weniger ist besser
const ZEILEN = [
  { text: 'Schaden', wert: (w) => w.schaden === undefined ? undefined : w.schaden * (w.salvenschaden ?? 1) },
  { text: 'Fläche', wert: (w) => (w.strahl ? w.strahlbreite * 2 : w.wellenradius ?? w.flammenweite) },        // Breite des Strahls, Umkreis von Schockwelle und Störimpuls, Länge der Flamme
  { text: 'Explosion', wert: (w) => w.explosionsradius ?? (w.knall ? w.knallradius : undefined) },
  { text: 'Explosiv', einheit: ' %', wert: prozent('knall') },
  { text: 'Leben', wert: (w) => w.leben },
  { text: 'Schild', wert: (w) => w.schild },
  { text: 'Heilung', wert: (w) => w.heilung },
  { text: 'Schüsse pro Sekunde', nur: 'standardwaffe', wert: (w) => w.schussrate },
  { text: 'Ladezeit', nicht: 'standardwaffe', einheit: ' s', besser: -1, wert: (w) => (w.schussrate ? 1 / w.schussrate : undefined) },
  { text: 'Ladungen', nicht: 'standardwaffe', wert: (w) => (w.ladungen === undefined ? undefined : 1 + w.ladungen) },
  { text: 'Vorrat', wert: (w) => w.vorrat },
  { text: 'Schüsse', wert: (w) => (w.schuesse ? w.schuesse * (1 + (w.faecher ?? 0)) : undefined) },
  { text: 'Brennen', einheit: ' %', wert: prozent('brennen') },
  { text: 'Frost', einheit: ' %', wert: (w) => (w.frost === undefined ? undefined : w.frost * 100) },
  { text: 'Splitter', wert: (w) => w.splitter },
  { text: 'Kettenblitz', wert: (w) => w.blitz },
  { text: 'Gedränge', einheit: ' %', wert: prozent('gedraenge') },
  { text: 'Nachbeben', einheit: ' %', wert: (w) => (w.beben ? w.beben.reduce((a, b) => a + b, 0) * 100 : undefined) },       // alle zusammen
  { text: 'Kleine Bomben', wert: (w) => w.bomben },
  { text: 'Sog', einheit: ' %', wert: (w) => (w.implosion === undefined ? undefined : Math.min(1, w.implosion) * 100) },
  { text: 'Durchschlag', wert: (w) => w.durchschlag },
  { text: 'Zielsuche', wert: (w) => w.verfolgen },
  { text: 'Nach hinten', einheit: ' %', wert: prozent('spiegeln') },
  { text: 'Dauer', einheit: ' s', wert: (w) => w.dauer ?? (w.schmelze ? w.schmelzdauer : undefined) },
  { text: 'Tank: Feuerrate', einheit: ' %', wert: prozent('tankrate') },
  { text: 'Tank: Schaden', einheit: ' %', wert: prozent('tankschaden') },
  { text: 'Schaden höchstens', einheit: ' %', wert: prozent('druckschaden') },
  { text: 'Tempo höchstens', einheit: ' %', wert: prozent('drucktempo') },
  { text: 'Pro Gegner', einheit: ' s', wert: (w) => w.nachladen },
  { text: 'Im Notfall', einheit: ' %', wert: prozent('notfall') },
  { text: 'Schutz im Notfall', einheit: ' %', wert: prozent('notschutz') },
  { text: 'Für Mitspieler', einheit: ' %', wert: prozent('teilen') },
  { text: 'Reichweite', wert: (w) => w.reichweite },
];

export const MEHR_GEHT_NICHT = 3;      // so viele Zeilen passen ins Feld

const zahl = (v, einheit = '') => (v === undefined ? '-' : `${Math.round(v * 10) / 10}`.replace('.', ',') + einheit);

// Nur was sich ändert: [{ text, vorher, nachher, gut }], gut: 1 besser, -1 schlechter, 0 gleich oder nicht vergleichbar
// alt darf null sein, dann war der Slot leer.
export function vergleiche(alt, neu) {
  const a = alt ? werteVon(alt) : {}, n = werteVon(neu), { art } = beschreibung(neu), liste = [];
  for (const { text, wert, einheit, besser = 1, nur, nicht } of ZEILEN) {
    if ((nur && nur !== art) || nicht === art) continue;
    const v = wert(a), w = wert(n), vorher = zahl(v, einheit), nachher = zahl(w, einheit);
    if (vorher === nachher || (!v && !w)) continue;
    const gut = v === undefined ? 1 : w === undefined ? -1 : Math.sign(w - v) * besser;
    liste.push({ text, vorher, nachher, gut });
  }
  return liste.slice(0, MEHR_GEHT_NICHT);
}

// Probeweise umgebaut, das Original bleibt, wie es ist.
export const mitErweiterung = (g, e, stelle = g.erweiterungen.length) => ({ ...g, erweiterungen: Object.assign([...g.erweiterungen], { [stelle]: e }) });
export const ohneErweiterung = (g, stelle) => ({ ...g, erweiterungen: g.erweiterungen.filter((_, i) => i !== stelle) });
