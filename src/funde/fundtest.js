// Nur zum Testen: hinter die Adresse "#funde" schreiben, z. B. dist/index.html#funde
// Ein leerer Raum mit Funden aller Seltenheiten und Heilung. Die Spieler beginnen dort mit halben Leben.
// Tools sind nur Beispiele ohne Wirkung, Erweiterungen kommen aus "waffen".
import { system } from '../kern/systeme.js';
import { leererRaum, setzeWelt } from '../kern/welt.js';
import { SELTENHEITEN, alleSorten, gegenstand, neuerGegenstand } from '../kern/gegenstaende.js';
import { legeHin } from './boden.js';
import { legeHeilung } from './heilung.js';

const STUFEN = Object.keys(SELTENHEITEN);

function meldeBeispieleAn() {
  gegenstand('beispielWerfer', { name: 'Beispiel-Werfer', art: 'schulter', keywords: ['projektil', 'schaden'], teile: () => [
    { form: 'kasten', x: -1, b: 10, h: 6, ecke: 1, farbe: 'oliv', ton: 3 },
    { form: 'kasten', x: 5, b: 3, h: 4, farbe: 'metall', ton: 2 },
  ] });
  gegenstand('beispielSchild', { name: 'Beispiel-Schild', art: 'schulter', keywords: ['dauer'], teile: () => [
    { form: 'kasten', b: 9, h: 6, ecke: 2, farbe: 'metall', ton: 3 },
    { form: 'kreis', r: 2, farbe: 'blau', ton: 4, flach: true },
  ] });
  gegenstand('beispielRucksack', { name: 'Beispiel-Rucksack', art: 'ruecken', keywords: ['dauer'], teile: () => [
    { form: 'kasten', b: 6, h: 10, ecke: 1, farbe: 'kiste', ton: 3 },
    { form: 'kasten', b: 2, h: 6, farbe: 'metall', ton: 4 },
  ] });
}

function legeAlles(z) {
  const { x, y } = z.welt.start, erweiterungen = alleSorten('erweiterung');
  const reihe = (sorten, dy) => STUFEN.forEach((stufe, i) => {
    if (sorten.length) legeHin(z, { gegenstand: neuerGegenstand(z, sorten[i % sorten.length], stufe), x: x + (i - 1.5) * 200, y: y + dy });
  });
  reihe(['beispielWerfer', 'beispielSchild'], -230);
  reihe(['beispielRucksack'], 200);
  reihe(erweiterungen, 300);
  for (const dx of [-560, 560]) for (const dy of [-120, 0, 120]) legeHeilung(z, x + dx, y + dy);
}

export function schalteFundtestEin() {
  meldeBeispieleAn();
  system({
    name: 'fundtest',
    reihenfolge: 500,                  // nach "level", damit der leere Raum gilt
    start(z) { setzeWelt(z, leererRaum()); },
    neuerSpieler(z, s) { s.leben = s.maxLeben / 2; },
    bei: { neueWelt: legeAlles },
  });
}
