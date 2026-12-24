import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/waffen/index.js';
import '../src/roboter/index.js';
import '../src/level/index.js';
import '../src/anzeige/index.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { LEER } from '../src/kern/eingabe/format.js';
import { lautstaerke, setzeLautstaerke, setzeVibration, vibration } from '../src/kern/einstellungen.js';
import { PIXEL } from '../src/kern/pixel/bilder.js';
import { kann, textbreite } from '../src/kern/pixel/schrift.js';
import { STATIONEN } from '../src/kern/run.js';
import { system } from '../src/kern/systeme.js';
import { abschnittstext } from '../src/anzeige/abschnitt.js';
import { aufteilung } from '../src/anzeige/menues/endscreen.js';
import { menueVon } from '../src/anzeige/menues/logik.js';
import { REGLER, SEITEN } from '../src/anzeige/menues/seiten.js';
import { stationstext, zeittext } from '../src/anzeige/menues/texte.js';

const ausbrueche = [];
system({ name: 'horcher', bei: { gitterStoss: (z) => ausbrueche.push(['stoss', z.still]), gitterBruch: (z) => ausbrueche.push(['bruch', z.still]) } });

const taste = (...t) => ({ ...LEER, ...Object.fromEntries(t.map((n) => [n, true])) });
const A = taste('waehlen', 'a'), LEERTASTE = taste('waehlen', 'a'), ENTER = taste('waehlen', 'start'), START = taste('start', 'pause');
const ESC = taste('zurueck', 'pause'), B = taste('zurueck'), RUNTER = taste('runter'), HOCH = taste('hoch'), RECHTS = taste('rechts'), LINKS = taste('links');

// druecke(e, f): beide Spieler drücken gleichzeitig und lassen wieder los
function menue(phase = 'start') {
  const z = neuesSpiel(4, phase);
  let zweiter = null;
  const schritt = (e = LEER, f = zweiter, n = 1) => { for (let i = 0; i < n; i++) spielSchritt(z, [e, f]); };
  const druecke = (e, f = zweiter) => { schritt(e, f); schritt(); };
  const mitZweitem = () => { zweiter = LEER; };
  schritt();
  return { z, schritt, druecke, mitZweitem, seite: () => menueVon(z)?.seite ?? null, wahl: () => menueVon(z).wahl };
}
function imRun(zuZweit = false) {
  const m = menue();
  m.druecke(A);
  if (zuZweit) { m.mitZweitem(); m.schritt(); }
  m.druecke(START);
  m.schritt(LEER, undefined, 40);
  assert.equal(m.z.phase, 'laeuft');
  return m;
}

test('Startmenü: Spielen, beide steigen ein, erst Start beginnt den Run', () => {
  const { z, schritt, druecke, mitZweitem, seite } = menue();
  assert.equal(seite(), 'haupt');
  assert.equal(z.spieler.length, 0);
  druecke(LEERTASTE);
  assert.equal(seite(), 'beitritt');
  assert.equal(z.spieler.length, 1);
  mitZweitem(); schritt();
  assert.equal(z.spieler.length, 2);
  druecke(A, A);
  assert.equal(z.phase, 'start', 'A allein beginnt nichts');
  druecke(LEER, START);
  assert.equal(z.phase, 'laeuft');
  assert.equal(seite(), null);
});

test('Zurück im Beitritt führt ins Startmenü, alle Roboter sitzen wieder in ihren Zellen', () => {
  const { z, druecke, seite } = menue();
  druecke(ENTER); druecke(ESC);
  assert.equal(seite(), 'haupt');
  assert.equal(z.beitritt, false);
  assert.equal(z.spieler.length, 0);
});

test('Rekorde und Einstellungen, zurück steht die Auswahl wieder da, wo sie war', () => {
  const { druecke, seite, wahl } = menue();
  druecke(RUNTER); druecke(A);
  assert.equal(seite(), 'rekorde');
  druecke(A); druecke(RUNTER);
  assert.equal(seite(), 'rekorde');
  druecke(B);
  assert.deepEqual([seite(), wahl()], ['haupt', 1]);
  druecke(HOCH); druecke(HOCH);
  assert.equal(wahl(), 2, 'oben geht es unten weiter');
  druecke(A);
  assert.equal(seite(), 'einstellungen');
});

test('Lautstärke mit Tasten und Maus von 0 bis 10, Vibration an und aus', () => {
  const { druecke, schritt } = menue();
  setzeLautstaerke(9); setzeVibration(true);
  druecke(RUNTER); druecke(RUNTER); druecke(A);
  druecke(RECHTS); druecke(RECHTS);
  assert.equal(lautstaerke(), 10);
  druecke(LINKS);
  assert.equal(lautstaerke(), 9);
  const maus = (x, y, klick) => ({ ...LEER, klick, zeiger: { x: x * PIXEL, y: y * PIXEL } });
  const klick = (x, y) => { schritt(maus(x, y, true)); schritt(maus(x, y, false)); };
  klick(REGLER.x + 2, 112); assert.equal(lautstaerke(), 1);
  klick(REGLER.x + 9 * REGLER.schritt + 3, 112); assert.equal(lautstaerke(), 10);
  klick(REGLER.x - 4, 112); assert.equal(lautstaerke(), 0);
  klick(120, 112); assert.equal(lautstaerke(), 0, 'ein Klick auf das Wort ändert nichts');
  klick(120, 145); assert.equal(vibration(), false);
  druecke(A); assert.equal(vibration(), true);
  setzeLautstaerke(10);
});

test('Die Maus wählt nur aus, wenn sie sich bewegt', () => {
  const { schritt, wahl } = menue(), bei = (y) => ({ ...LEER, zeiger: { x: 240 * PIXEL, y: y * PIXEL } });
  schritt(bei(168)); assert.equal(wahl(), 0);
  schritt({ ...bei(168), runter: true }); assert.equal(wahl(), 1);
  schritt(bei(169)); assert.equal(wahl(), 2);
});

test('Pausemenü: beide bedienen es, Weiter, Start und Zurück beenden die Pause', () => {
  const { z, druecke, seite, wahl } = imRun(true);
  for (const zu of [A, B, START, ESC]) {
    druecke(LEER, START);
    assert.equal(seite(), 'pause');
    druecke(zu);
    assert.equal(z.pause, null);
    assert.equal(seite(), null);
  }
  druecke(ESC); druecke(RUNTER); druecke(LEER, RUNTER);
  assert.equal(wahl(), 2);
  druecke(ESC); druecke(ESC);
  assert.equal(wahl(), 0, 'beim nächsten Mal steht die Auswahl wieder oben');
});

test('In den Einstellungen und der Nachfrage führt auch Start nur eine Seite zurück', () => {
  const { z, druecke, seite } = imRun();
  druecke(START); druecke(RUNTER); druecke(A);
  assert.equal(seite(), 'einstellungen');
  druecke(START);
  assert.equal(seite(), 'pause');
  assert.ok(z.pause);
  druecke(START);
  assert.equal(z.pause, null);
});

test('Run abbrechen fragt nach, Nein ist ausgewählt', () => {
  const m = imRun(true), { z, druecke, seite, wahl } = m, { welt } = z;
  druecke(ESC); druecke(RUNTER); druecke(RUNTER); druecke(A);
  assert.equal(seite(), 'nachfrage');
  druecke(A);
  assert.deepEqual([seite(), wahl()], ['pause', 2]);
  assert.equal(z.welt, welt);
  druecke(A); druecke(RECHTS); druecke(A);
  assert.equal(z.phase, 'laeuft');
  assert.notEqual(z.welt, welt);
  assert.equal(z.spieler.length, 2);
  m.schritt(LEER, undefined, 40);
  druecke(ESC); druecke(HOCH); druecke(A); druecke(RECHTS); druecke(A);
  assert.equal(z.phase, 'start');
  assert.equal(seite(), 'haupt');
});

test('Endscreen: erst nach kurzer Zeit, Neuer Run mit denselben Spielern oder ins Menü', () => {
  for (const ende of ['verloren', 'gewonnen']) {
    const { z, schritt, druecke, seite } = imRun(true);
    z.phase = ende; z.still = 0;
    druecke(A);
    assert.equal(seite(), null);
    schritt(LEER, undefined, 60);
    assert.equal(seite(), 'ende');
    druecke(B);
    assert.equal(seite(), 'ende');
    druecke(LEER, A);
    assert.equal(z.phase, 'laeuft');
    assert.equal(z.spieler.length, 2);
    z.phase = ende; z.still = 60;
    schritt(); druecke(RECHTS); druecke(A);
    assert.equal(z.phase, 'start');
  }
});

test('Jeder Roboter bricht nach seinem Beitritt einmal aus', () => {
  const { z, schritt, druecke, mitZweitem } = menue();
  ausbrueche.length = 0;
  schritt(LEER, null, 200);
  assert.deepEqual(ausbrueche, []);
  druecke(A);
  const erster = z.spieler[0].dabeiSeit;
  schritt(LEER, null, 100); mitZweitem(); schritt(LEER, undefined, 100);
  const zweiter = z.spieler[1].dabeiSeit;
  assert.deepEqual(ausbrueche, [['stoss', erster + 27], ['bruch', erster + 51], ['stoss', zweiter + 27], ['bruch', zweiter + 51]]);
});

test('Texte passen in ihre Felder und überlappen sich nicht', () => {
  for (const [name, seite] of Object.entries(SEITEN)) {
    const punkte = seite.punkte({ spieler: [] });
    for (const p of punkte) { assert.ok(kann(p.text), p.text); assert.ok(textbreite(p.text, p.klein ? 1 : 2) <= p.b - 4, `${name}: ${p.text}`); }
    for (const p of punkte) for (const q of punkte) if (p !== q) assert.ok(p.x + p.b <= q.x || q.x + q.b <= p.x || p.y + p.h <= q.y || q.y + q.h <= p.y, `${name}: ${p.text} und ${q.text}`);
  }
  assert.ok(textbreite('9:59:59', 2) <= 126);
  for (const n of [1, 2]) { const a = aufteilung(n); assert.ok(a.spieler[0] >= 0 && (n < 2 || a.spieler[1] + 166 <= 480)); }
});

test('Zeit und Station als Text', () => {
  assert.equal(zeittext(60 * 247 + 59), '4:07');
  assert.equal(zeittext(60 * 3852), '1:04:12');
  assert.deepEqual(Array.from({ length: STATIONEN }, (_, i) => stationstext(i + 1)), ['Level 1', 'Level 2', 'Level 3', 'Boss 1', 'Level 4', 'Level 5', 'Level 6', 'Boss 2', 'Level 7', 'Level 8', 'Level 9', 'Boss 3', 'Endboss']);
});

test('"Abschnitt 2" steht nur kurz am Anfang von Level 1, 4 und 7', () => {
  const gesehen = {};
  for (let nummer = 1; nummer <= STATIONEN; nummer++) {
    const z = neuesSpiel(1);
    spielSchritt(z, [LEER, null]);
    z.run.nummer = nummer;
    z.level.seit = z.schritt;
    const text = abschnittstext(z);
    if (text) { gesehen[nummer] = text; assert.ok(kann(text) && textbreite(text, 3) < 480); }
    z.level.seit = z.schritt - 120;
    assert.equal(abschnittstext(z), null);
  }
  assert.deepEqual(gesehen, { 1: 'Abschnitt 1', 5: 'Abschnitt 2', 9: 'Abschnitt 3' });
});
