// Verbesserungen: die Karten, die jeder Spieler nach einem Boss wählt. Sie gelten bis zum Ende des Runs.
//
// Jede meldet sich einmal mit verbesserung('sorte', {...}) an. Alle Wirkungen sind freiwillig:
//   name, text   stehen auf der Karte
//   neu(z, s, v)                    einmal, wenn der Spieler s sie bekommt
//   schritt(z, s, v, eingabe)       60 Mal pro Sekunde, solange s lebt
//   schuss(z, s, v, schuss)         darf jedes Geschoss von s ändern, bevor es losfliegt. Felder wie bei schiesse(...)
//   einstecken(z, s, v, menge, von) => menge    s wird getroffen: gibt zurück, wie viel Schaden zählt
//   bei: { ereignis(z, s, v, daten) }           wie bei system(...). Ob es s betrifft, muss die Karte selbst prüfen
//
// v ist der Eintrag in s.verbesserungen, also { sorte }. Was sich eine Karte merken will, kommt als reines JSON dort hinein.
import { melde, system } from './systeme.js';

const sorten = new Map(), bei = {};

export function verbesserung(sorte, b) {
  if (sorten.has(sorte)) throw new Error(`Verbesserung "${sorte}" gibt es schon`);
  sorten.set(sorte, b);
  for (const ereignis of Object.keys(b.bei ?? {})) {
    bei[ereignis] ??= (z, daten) => {
      for (const s of z.spieler) for (const [v, k] of kartenVon(s)) k.bei?.[ereignis]?.(z, s, v, daten);
    };
  }
}

export function karte(sorte) {
  const b = sorten.get(sorte);
  if (!b) throw new Error(`Verbesserung "${sorte}" ist nicht angemeldet`);
  return b;
}

export const alleVerbesserungen = () => [...sorten.keys()];
const kartenVon = (s) => (s.verbesserungen ?? []).map((v) => [v, karte(v.sorte)]);

export function gibVerbesserung(z, s, sorte) {
  const v = { sorte };
  karte(sorte);                        // meldet einen Schreibfehler sofort
  s.verbesserungen.push(v);
  karte(sorte).neu?.(z, s, v);
  melde(z, 'neueVerbesserung', { spieler: s, sorte });
}

// Die nächsten beiden ruft der Kern selbst auf.
export function aendereSchuss(z, schuss) {
  const s = schuss.team === 'spieler' && z.spieler.find((p) => p.id === schuss.von);
  if (s) for (const [v, k] of kartenVon(s)) k.schuss?.(z, s, v, schuss);
}

export function steckeEin(z, s, menge, von) {
  for (const [v, k] of kartenVon(s)) menge = k.einstecken?.(z, s, v, menge, von) ?? menge;
  return menge;
}

system({
  name: 'verbesserungen',
  imZeitstopp: true,                   // sie gehören zum Roboter
  bei,
  schritt(z, eingaben) {
    for (const s of z.spieler) for (const [v, k] of kartenVon(s)) if (!s.tot) k.schritt?.(z, s, v, eingaben[s.platz]);
  },
});
