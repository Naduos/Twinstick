// Werte vorher und nachher, aus den fertig gerechneten Werten der Gegenstände.
import { beschreibung, werteVon } from '../../kern/gegenstaende.js';

// Was angezeigt wird, das Wichtigste zuerst. besser: 1 = mehr ist besser, -1 = weniger ist besser
const ZEILEN = [
  { text: 'Schaden', wert: (w) => w.schaden === undefined ? undefined : w.schaden * (w.salvenschaden ?? 1) },
  { text: 'Fläche', wert: (w) => (w.strahl ? w.strahlbreite * 2 : w.wellenradius) },        // Breite des Strahls oder Umkreis der Schockwelle
  { text: 'Explosion', wert: (w) => w.explosionsradius },
  { text: 'Leben', wert: (w) => w.leben },
  { text: 'Schild', wert: (w) => w.schild },
  { text: 'Heilung', wert: (w) => w.heilung },
  { text: 'Schüsse pro Sekunde', nur: 'standardwaffe', wert: (w) => w.schussrate },
  { text: 'Ladezeit', nicht: 'standardwaffe', einheit: ' s', besser: -1, wert: (w) => (w.schussrate ? 1 / w.schussrate : undefined) },
  { text: 'Schüsse', wert: (w) => (w.schuesse ? w.schuesse * (1 + (w.faecher ?? 0)) : undefined) },
  { text: 'Brennen', wert: (w) => (w.brennen === undefined ? undefined : w.brennen * w.feuerkraft) },
  { text: 'Frost', einheit: ' %', wert: (w) => (w.frost === undefined ? undefined : w.frost * 100) },
  { text: 'Splitter', wert: (w) => w.splitter },
  { text: 'Kettenblitz', wert: (w) => w.blitz },
  { text: 'Durchschlag', wert: (w) => w.durchschlag },
  { text: 'Zielsuche', wert: (w) => w.verfolgen },
  { text: 'Dauer', einheit: ' s', wert: (w) => w.dauer },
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
