import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import '../src/ablauf/index.js';
import '../src/waffen/index.js';
import { geschossWerte } from '../src/waffen/standardwaffe.js';
import { neuerGegenstand, werteVon } from '../src/kern/gegenstaende.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { neuerGegner, verletze } from '../src/kern/schaden.js';
import { melde } from '../src/kern/systeme.js';
import { NACHHOLEN_AB } from '../src/ablauf/nachholen.js';
import { neueArena } from '../src/kern/bosse.js';
import { bossStation } from '../src/kern/run.js';
import { leererRaum, setzeWelt } from '../src/kern/welt.js';
import { SICHT_H } from '../src/kern/werte.js';
import { alleVerbesserungen, gibVerbesserung, karte } from '../src/kern/verbesserungen.js';
import { kann, textbreite } from '../src/kern/pixel/schrift.js';
import { PIXEL } from '../src/kern/pixel/bilder.js';
import { LEER } from '../src/kern/eingabe/format.js';
import { KARTEN_NACH } from '../src/ablauf/nachboss.js';
import { NACHKLANG, SPERRE } from '../src/ablauf/wahl.js';
import { KARTE, karteX, linksVon } from '../src/ablauf/masse.js';
import { umbrechen } from '../src/ablauf/wahlbild.js';

const A = { ...LEER, a: true }, START = { ...LEER, start: true }, NIMM = { ...LEER, aufheben: true };
const fahre = (x, y = 0) => ({ ...LEER, bewegen: { x, y } });
const warte = (z, n, e = [LEER, LEER]) => { for (let i = 0; i < n; i++) spielSchritt(z, e); };
function run(eingaben = [A, A], saat = 4) {
  const z = neuesSpiel(saat, 'start');
  spielSchritt(z, eingaben);
  spielSchritt(z, eingaben.map((e) => e && START));
  warte(z, 40, eingaben.map((e) => e && LEER));
  return z;
}
function inArena(z, abschnitt) {
  z.run.nummer = bossStation(abschnitt) - 1;
  setzeWelt(z, neueArena(z, abschnitt));
  warte(z, 1, z.spieler.length > 1 ? undefined : [LEER, null]);
}
const toeteBoss = (z) => { for (const id of [...z.boss.ids]) verletze(z, z.gegner.find((g) => g.id === id), 99999, z.spieler[0].id); };
function mitWahl(saat) {
  const z = run([A, A], saat);
  inArena(z, 1);
  toeteBoss(z);
  warte(z, KARTEN_NACH + 1);
  return z;
}
function mitKarte(sorte) {
  const z = run();
  setzeWelt(z, leererRaum());
  warte(z, 1);
  z.gegner = [];
  gibVerbesserung(z, z.spieler[0], sorte);
  return z;
}

test('2 Sekunden nach dem Boss: volle Leben, Tote stehen auf, dann kommen die Karten', () => {
  const z = run(), [a, b] = z.spieler;
  inArena(z, 1);
  a.leben = 12;
  b.schonBis = 0; verletze(z, b, 999);
  assert.equal(b.tot, true);
  toeteBoss(z);
  warte(z, 1);
  assert.equal(verletze(z, a, 50), false);             // solange stirbt niemand mehr
  warte(z, KARTEN_NACH - 2);
  assert.deepEqual([z.kartenwahl, a.leben, b.tot], [null, 12, true]);
  warte(z, 1);
  assert.deepEqual([a.leben, b.leben, b.tot, b.totSeit], [100, 100, false, null]);
  assert.ok(z.kartenwahl && z.pause);
  assert.deepEqual(z.kartenwahl.seiten.map((s) => s.karten.length), [3, 3]);
  assert.deepEqual(JSON.parse(JSON.stringify(z)), z);
});

test('Ein Wrack außerhalb des Bildes: Der Tote steht beim anderen auf', () => {
  const z = run(), [a, b] = z.spieler;
  inArena(z, 1);
  b.schonBis = 0; verletze(z, b, 999);
  b.x = a.x + 2000;
  toeteBoss(z);
  warte(z, KARTEN_NACH + 1);
  assert.deepEqual([b.x, b.y], [a.x, a.y]);
});

test('Nach dem letzten Boss gibt es keine Karten', () => {
  const z = run();
  inArena(z, 3);
  toeteBoss(z);
  warte(z, KARTEN_NACH + 5);
  assert.equal(z.kartenwahl, null);
});

test('Beide wählen gleichzeitig, weiter geht es erst, wenn beide gewählt haben', () => {
  const z = mitWahl(), [a, b] = z.spieler, { schritt } = z, [l, r] = z.kartenwahl.seiten;
  warte(z, SPERRE, [NIMM, LEER]);
  assert.equal(l.genommen, false);                      // eine gehaltene Taste zählt nicht
  warte(z, 1);
  warte(z, 1, [fahre(-1), fahre(1)]);
  assert.deepEqual([l.stelle, r.stelle], [0, 2]);
  warte(z, 1, [NIMM, LEER]);
  assert.deepEqual(a.verbesserungen.map((v) => v.sorte), [l.karten[0]]);
  warte(z, 200, [fahre(1), LEER]);
  assert.equal(l.stelle, 0);
  assert.equal(z.schritt, schritt);
  warte(z, 1, [LEER, NIMM]);
  assert.deepEqual(b.verbesserungen.map((v) => v.sorte), [r.karten[2]]);
  warte(z, NACHKLANG - 1);
  assert.deepEqual([z.kartenwahl, z.pause], [null, null]);
  warte(z, 5);
  assert.equal(z.schritt, schritt + 5);
});

test('Allein reicht eine Wahl, auch mit der Maus', () => {
  const z = run([A, null]);
  inArena(z, 1);
  toeteBoss(z);
  warte(z, KARTEN_NACH + 1 + SPERRE, [LEER, null]);
  const zeiger = { x: (linksVon(z, 0) + karteX(3, 2) + 5) * PIXEL, y: (KARTE.y + 20) * PIXEL };
  warte(z, 1, [{ ...LEER, zeiger: { x: 5, y: 5 }, klick: true }, null]);
  assert.equal(z.kartenwahl.seiten[0].genommen, false);      // daneben geklickt
  warte(z, 1, [{ ...LEER, zeiger }, null]);
  assert.equal(z.kartenwahl.seiten[0].stelle, 2);
  warte(z, 1, [{ ...LEER, zeiger, klick: true }, null]);
  warte(z, NACHKLANG, [LEER, null]);
  assert.equal(z.kartenwahl, null);
  assert.equal(z.spieler[0].verbesserungen.length, 1);
});

test('Jeder zieht drei verschiedene eigene Karten, und jede Karte kommt vor', () => {
  const alle = new Set();
  let verschieden = false;
  for (let saat = 1; saat < 25; saat++) {
    const [l, r] = mitWahl(saat).kartenwahl.seiten.map((s) => s.karten);
    assert.equal(new Set(l).size, 3);
    if ([...l].sort().join() !== [...r].sort().join()) verschieden = true;
    for (const k of [...l, ...r]) alle.add(k);
  }
  assert.ok(verschieden);
  assert.deepEqual([...alle].sort(), ['brandspur', 'drohne', 'notfallkern', 'speedboost']);
});

test('Alle Texte passen auf die Karten und lassen sich malen', () => {
  for (const sorte of alleVerbesserungen()) {
    const { name, text, bild } = karte(sorte), zeilen = umbrechen(text);
    assert.ok(kann(name) && kann(text), sorte);
    assert.ok(!text.includes('ß'), sorte);             // wird beim Malen zu SS und passt dann nicht mehr
    assert.ok(textbreite(name) <= KARTE.b - 4, sorte);
    assert.ok(zeilen.length <= 4 && zeilen.every((t) => textbreite(t) <= 230), sorte);
    assert.ok(bild().length);
  }
});

test('Notfallkern: einmal pro Level bleibt man mit 25 Leben stehen und ist 2 Sekunden geschützt', () => {
  const z = mitKarte('notfallkern'), [a] = z.spieler;
  a.schonBis = 0;
  verletze(z, a, 30);
  assert.equal(a.leben, 70);                            // nicht tödlich: ganz normal
  a.schonBis = 0;
  verletze(z, a, 500);
  assert.deepEqual([a.leben, a.tot], [25, false]);
  const g = neuerGegner(z, { art: 'puppe', x: 200, y: 200, radius: 20, leben: 9999 });
  for (let i = 0; i < 119; i++) {
    verletze(z, g, 1, a.id);                            // eigene Treffer kürzen den Schutz nicht
    warte(z, 1);
    assert.equal(verletze(z, a, 500), false);
  }
  warte(z, 40);
  verletze(z, a, 500);
  assert.equal(a.tot, true);
  setzeWelt(z, leererRaum()); warte(z, 1);
  a.schonBis = 0;
  verletze(z, a, 500);
  assert.deepEqual([a.leben, a.tot], [25, false]);      // im nächsten Level geht es wieder
});

test('Notfallkern: Hält der Schild den Treffer aus, wird er nicht verbraucht', () => {
  const z = mitKarte('notfallkern'), [a] = z.spieler;
  a.schonBis = 0; a.leben = 10;
  a.schild = { rest: 35, voll: 35, bis: z.schritt + 300, getroffenAm: null };
  verletze(z, a, 40);
  assert.deepEqual([a.leben, a.verbesserungen[0].am], [5, undefined]);
});

test('Brandspur: Feuer liegt 2 Sekunden, macht 10 Schaden pro Sekunde und verletzt keine Spieler', () => {
  const z = mitKarte('brandspur'), [a, b] = z.spieler;
  warte(z, 5);
  assert.equal(z.brandspur.length, 0);                  // im Stehen kein Feuer
  b.schonBis = 0;
  warte(z, 30, [fahre(1), LEER]);
  assert.ok(z.brandspur.length >= 5);
  const f = z.brandspur.at(-1);
  b.x = f.x; b.y = f.y;
  const g = neuerGegner(z, { art: 'puppe', x: f.x, y: f.y, radius: 20, leben: 100 });
  warte(z, 61);
  assert.equal(g.leben, 90);
  assert.equal(b.leben, 100);
  warte(z, 61);
  assert.equal(z.brandspur.length, 0);
  assert.ok(a.leben === 100);
});

// Zählt alle Schüsse, die in n Schritten neu dazukommen
function neueSchuesse(z, n) {
  const alle = new Map();
  for (let i = 0; i < n; i++) { warte(z, 1); for (const g of z.geschosse) alle.set(g.id, { ...g }); }
  return [...alle.values()];
}
const mitDrohne = (...erweiterungen) => {
  const z = mitKarte('drohne'), [a] = z.spieler, waffe = a.slots.standardwaffe;
  waffe.erweiterungen = erweiterungen.map(([sorte, stufe]) => neuerGegenstand(z, sorte, stufe));
  const g = neuerGegner(z, { art: 'puppe', x: a.x, y: a.y - 250, radius: 25, leben: 1e6 });
  return { z, a, g, w: werteVon(waffe) };
};

test('Drohne: schießt wie die Hauptwaffe, halb so stark und halb so oft, aber nicht durch Wände', () => {
  const { z, a, g, w } = mitDrohne();
  const schuesse = neueSchuesse(z, 400);
  assert.equal(schuesse.length, 10);                    // 1,5 pro Sekunde
  assert.ok(schuesse.every((s) => s.schaden === w.schaden / 2 && s.von === a.id && s.aussehen.startsWith('standard/') && s.verfolgen === w.verfolgen));
  assert.ok(g.leben < 1e6);
  z.welt.waende = [...z.welt.waende, { x: a.x - 300, y: a.y - 150, b: 600, h: 20 }];
  z.geschosse = [];
  assert.equal(neueSchuesse(z, 90).length, 0);
});

test('Drohne: alle Erweiterungen der Hauptwaffe zählen, mit halbem Schaden', () => {
  const { z, w } = mitDrohne(['streuschuss', 'haeufig'], ['brennen', 'selten'], ['frost', 'haeufig'], ['kettenblitz', 'haeufig'], ['splitter', 'haeufig'], ['explosiv', 'haeufig'], ['durchschlag', 'haeufig']);
  const voll = geschossWerte(w), schuesse = neueSchuesse(z, 3).filter((s) => s.aussehen.startsWith('standard/'));
  assert.equal(schuesse.length, 3);
  for (const s of schuesse) {
    assert.ok(Math.abs(s.schaden - voll.schaden / 2) < 1e-9 && Math.abs(s.explosion.schaden - voll.explosion.schaden / 2) < 1e-9);
    for (const feld of ['brennen', 'frost', 'splitter', 'blitz', 'durchschlag']) assert.deepEqual(s[feld], voll[feld], feld);
  }
  const strahl = mitDrohne(['strahl', 'haeufig']);
  warte(strahl.z, 3);
  assert.ok(strahl.z.strahlen.length === 1 && Math.abs(1e6 - strahl.g.leben - strahl.w.schaden / 2) < 1e-6);
  const sniper = mitDrohne(['sniper', 'haeufig'], ['schnellfeuer', 'haeufig']), einer = neueSchuesse(sniper.z, 3)[0];
  assert.equal(einer.schaden, 20);
});

test('Drohne: schießt auch auf Gegner bis 200 Pixel außerhalb des Bildschirms', () => {
  for (const [weit, trifft] of [[1.45, true], [1.65, false]]) {
    const { z, a, g } = mitDrohne();
    setzeWelt(z, leererRaum(4000, 3000));
    warte(z, 1);
    if (!z.gegner.includes(g)) z.gegner.push(g);
    Object.assign(g, { x: a.x, y: z.kamera.y - (SICHT_H / 2) * weit });
    assert.equal(neueSchuesse(z, 60).length > 0, trifft, `${weit}`);
  }
});

test('Speed-Boost: genau 25 % schneller als der andere', () => {
  const z = mitKarte('speedboost'), [a, b] = z.spieler, ab = [a.y, b.y];
  a.x = b.x - 200;
  warte(z, 20, [fahre(0, 1), fahre(0, 1)]);
  assert.ok(Math.abs((a.y - ab[0]) / (b.y - ab[1]) - 1.25) < 0.001);
});

test('Ein neuer Run beginnt ohne Karten', () => {
  const z = mitKarte('drohne');
  for (const s of z.spieler) { s.schonBis = 0; verletze(z, s, 9999); }
  warte(z, 80);
  spielSchritt(z, [A, LEER]);
  assert.deepEqual([z.phase, z.spieler[0].verbesserungen, z.brandspur, z.nachBoss], ['laeuft', [], [], null]);
});

// Wie der Kern, wenn einer nach einem Online-Abbruch allein weiterspielt
function gehtWeg(z, platz) {
  const spieler = z.spieler.find((s) => s.platz === platz);
  z.spieler = z.spieler.filter((s) => s !== spieler);
  z.abwesend = { spieler };
  melde(z, 'spielerWeg', { spieler });
  return spieler;
}
function kommtZurueck(z) {
  const { spieler } = z.abwesend;
  z.abwesend = null;
  z.spieler.push(spieler);
  melde(z, 'spielerZurueck', { spieler });
}
const nimm = (z, e) => { warte(z, SPERRE + 1); warte(z, 1, e); warte(z, NACHKLANG + 1); };

test('Online-Abbruch: Wer beim Boss fehlte, wählt nach, wenn er zurück ist', () => {
  const z = run(), b = gehtWeg(z, 1);
  inArena(z, 1);
  toeteBoss(z);
  warte(z, KARTEN_NACH + 1);
  assert.deepEqual(z.kartenwahl.seiten.map((s) => !!s), [true, false]);
  nimm(z, [NIMM, LEER]);
  assert.equal(z.kartenwahl, null);
  setzeWelt(z, leererRaum());
  kommtZurueck(z);
  warte(z, NACHHOLEN_AB - 1);
  assert.equal(z.kartenwahl, null);
  warte(z, 2);
  assert.deepEqual(z.kartenwahl.seiten.map((s) => !!s), [false, true]);
  assert.ok(z.pause);
  nimm(z, [LEER, NIMM]);
  assert.deepEqual([z.kartenwahl, z.pause, b.verbesserungen.length, b.nachholen], [null, null, 1, 0]);
  warte(z, 200);
  assert.equal(z.kartenwahl, null);
});

test('Online-Abbruch: Mitten in der Wahl geht es für den anderen weiter, und die Wahl wird nachgeholt', () => {
  const z = mitWahl(), b = gehtWeg(z, 1);
  nimm(z, [NIMM, LEER]);
  assert.deepEqual([z.kartenwahl, z.pause, b.nachholen], [null, null, 1]);

  const y = mitWahl(), l = gehtWeg(y, 0);
  warte(y, SPERRE + 1); warte(y, 1, [LEER, NIMM]);
  assert.deepEqual([l.nachholen, y.spieler[0].verbesserungen.length], [1, 1]);

  const x = mitWahl();
  warte(x, SPERRE + 1); warte(x, 1, [LEER, NIMM]);
  assert.equal(gehtWeg(x, 1).nachholen, 0, 'er hatte schon gewählt');

  const w = run();
  inArena(w, 1);
  toeteBoss(w);
  warte(w, 10);
  assert.equal(gehtWeg(w, 1).nachholen, 1, 'er ging zwischen Sieg und Karten');
});
