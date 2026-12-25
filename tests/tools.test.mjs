import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import '../src/waffen/index.js';
import '../src/funde/index.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { leererRaum, setzeWelt } from '../src/kern/welt.js';
import { neuerGegner, verletze } from '../src/kern/schaden.js';
import { haltAn, weiter } from '../src/kern/lauf.js';
import { melde } from '../src/kern/systeme.js';
import { LEER } from '../src/kern/eingabe/format.js';
import { alleSorten, beschreibung, neuerGegenstand, passtHinein, werteVon } from '../src/kern/gegenstaende.js';
import { baue } from '../src/kern/pixel/figur.js';
import { SCHADEN } from '../src/waffen/treffer.js';
import { oberkoerperbild } from '../src/roboter/teile.js';
import { animationen, slotname } from '../src/roboter/slotteile.js';

const L = { ...LEER, schulterL: true }, R = { ...LEER, schulterR: true };
const X = 1000, Y = 720;

// Spieler 1 zielt nach rechts, seine Standardwaffe ist ausgebaut, damit nur die Tools treffen.
function spiel(tools = {}, mehr = {}) {
  const z = neuesSpiel(1);
  setzeWelt(z, { ...leererRaum(), startplaetze: [{ x: X, y: Y }, { x: X, y: Y + 200 }], ...mehr });
  const los = { ...LEER, zielen: { x: 1, y: 0 } };
  spielSchritt(z, [los, los]);
  z.geschosse = [];
  const [s, t] = z.spieler;
  for (const p of [s, t]) { p.slots.standardwaffe = null; p.fahrt = { x: 1, y: 0 }; }
  for (const [slot, sorte] of Object.entries(tools)) gib(z, s, slot, sorte);
  return { z, s, t };
}
function gib(z, s, slot, sorte, stufe = 'haeufig', ...erweiterungen) {
  const gegenstand = neuerGegenstand(z, sorte, stufe);
  for (const e of erweiterungen) gegenstand.erweiterungen.push(neuerGegenstand(z, e));
  melde(z, 'einbauen', { spieler: s, slot, gegenstand });
  return gegenstand;
}
const lauf = (z, n, e = LEER) => { for (let i = 0; i < n; i++) spielSchritt(z, [e, LEER]); };
const gegner = (z, dx, dy = 0, leben = 200) => neuerGegner(z, { art: 'x', x: X + dx, y: Y + dy, radius: 20, leben });

test('Alle neun Tools mit den abgesprochenen Keywords', () => {
  const k = (sorte) => beschreibung({ sorte }).keywords.toSorted().join(' ');
  assert.deepEqual(alleSorten('schulter').toSorted(), ['flammenwerfer', 'granatwerfer', 'raketenwerfer', 'schildgenerator', 'schockwelle', 'sprint', 'stoerimpuls']);
  assert.deepEqual(alleSorten('ruecken').toSorted(), ['panzerung', 'reparatur']);
  assert.equal(k('raketenwerfer'), 'cooldown explosion flaeche projektil schaden');
  assert.equal(k('granatwerfer'), 'cooldown explosion flaeche projektil schaden');
  assert.equal(k('schildgenerator'), 'cooldown dauer leben');
  assert.equal(k('sprint'), 'cooldown schaden');
  assert.equal(k('schockwelle'), 'cooldown flaeche schaden');
  assert.equal(k('stoerimpuls'), 'cooldown flaeche');
  assert.equal(k('flammenwerfer'), 'cooldown dauer flaeche schaden');
  assert.deepEqual([k('panzerung'), k('reparatur')], ['leben', 'leben']);
  const passt = alleSorten().filter((sorte) => beschreibung({ sorte }).art !== 'erweiterung' && passtHinein({ sorte: 'verstaerkung' }, { sorte }));
  assert.deepEqual(passt.toSorted(), ['panzerung', 'reparatur', 'schildgenerator']);
});

test('Jede passende Erweiterung ändert mindestens einen Wert des Tools', () => {
  const { z } = spiel();
  for (const sorte of [...alleSorten('schulter'), ...alleSorten('ruecken')]) {
    for (const e of alleSorten('erweiterung')) {
      const g = neuerGegenstand(z, sorte);
      if (!passtHinein({ sorte: e }, g)) continue;
      const vorher = werteVon(g);
      g.erweiterungen.push(neuerGegenstand(z, e));
      assert.notDeepEqual(werteVon(g), vorher, `${e} bewirkt in ${sorte} nichts`);
    }
  }
});

test('Rakete: 60 Schaden an allen im Kreis, Spieler nicht, alle 4 Sekunden, pro Drücken nur einmal', () => {
  const { z, s, t } = spiel({ schulterL: 'raketenwerfer' }), a = gegner(z, 300), b = gegner(z, 330, 80), weit = gegner(z, 300, 300);
  t.x = X + 260; t.y = Y + 60;
  lauf(z, 200, L);
  assert.deepEqual([a.leben, b.leben, weit.leben, t.leben, s.leben], [140, 140, 200, 100, 100]);
  lauf(z, 60, L);                     // weiter gehalten: kein zweiter Schuss
  assert.equal(a.leben, 140);
  lauf(z, 1); lauf(z, 60, L);
  assert.equal(a.leben, 80);
  lauf(z, 1); lauf(z, 60, L);         // zu früh gedrückt
  lauf(z, 200);
  assert.equal(a.leben, 80);
});

test('Rakete trifft genau in Zielrichtung, aus beiden Schultern und nah wie fern', () => {
  for (const slot of ['schulterL', 'schulterR']) for (const d of [70, 200, 420, 600]) {
    const { z } = spiel({ [slot]: 'raketenwerfer' }), g = gegner(z, d);
    lauf(z, 90, slot === 'schulterL' ? L : R);
    assert.equal(g.leben, 140, `${slot} ${d}`);
  }
});

test('Doppelschuss, Schnellfeuer, Durchschlag und Brennen wirken in der Rakete', () => {
  const { z, s } = spiel(), a = gegner(z, 250), b = gegner(z, 270, 70), c = gegner(z, 600);
  gib(z, s, 'schulterL', 'raketenwerfer', 'legendaer', 'doppelschuss', 'schnellfeuer', 'brennen');
  assert.ok(Math.abs(werteVon(s.slots.schulterL).schussrate - 0.35) < 1e-9);
  lauf(z, 60, L);
  assert.ok(a.brennt && b.brennt && !c.brennt);
  const raketen = 60 * 1.75 * 1.5;                            // dazu bis hier einmal Feuer, ein Sechstel von 60 %
  assert.ok(Math.abs(200 - raketen * 1.1 - b.leben) < 1e-6, `${b.leben}`);
  const n = spiel(), d = gegner(n.z, 200), e = gegner(n.z, 500);
  gib(n.z, n.s, 'schulterL', 'raketenwerfer', 'haeufig', 'durchschlag');
  lauf(n.z, 90, L);
  assert.deepEqual([d.leben, e.leben], [140, 140]);
});

test('Granate fliegt erst beim Loslassen, weiter je länger man hält, höchstens einen halben Bildschirm', () => {
  const weite = (schritte) => {
    const { z, s } = spiel({ schulterR: 'granatwerfer' });
    lauf(z, schritte, R);
    assert.deepEqual([z.geschosse.length, z.knalle.length, s.slots.schulterR.bereitAb], [0, 0, undefined]);
    for (let i = 0; i < 90 && !z.knalle.length; i++) lauf(z, 1);
    assert.ok(Math.abs(z.knalle[0].y - Y) < 10);
    return z.knalle[0].x - X;
  };
  const [kurz, mittel, lang, max] = [2, 25, 45, 200].map(weite);
  assert.ok(kurz > 90 && kurz < 170 && mittel > kurz + 150 && lang > mittel + 100, `${[kurz, mittel, lang, max]}`);
  assert.ok(max > 540 && max <= 641, `${max}`);
});

test('Granate fliegt über Einrichtung, aber nicht hinter Wände, und trifft den großen Kreis', () => {
  const kiste = { art: 'kiste', x: X + 120, y: Y, b: 60, h: 60, hoch: true };
  const { z } = spiel({ schulterL: 'granatwerfer' }, { einrichtung: [kiste] }), a = gegner(z, 360), b = gegner(z, 340, 150);
  lauf(z, 24, L); lauf(z, 60);
  assert.deepEqual([a.leben, b.leben], [155, 155]);
  const w = leererRaum(), n = spiel({ schulterL: 'granatwerfer' }, { waende: [...w.waende, { x: X + 200, y: Y - 200, b: 40, h: 400 }] });
  lauf(n.z, 100, L); lauf(n.z, 1);
  for (let i = 0; i < 90 && !n.z.knalle.length; i++) lauf(n.z, 1);
  assert.ok(n.z.knalle[0].x < X + 200 && n.z.knalle[0].x > X + 150);
});

test('Umbauen in der Pause bricht den Wurf ab', () => {
  const { z, s } = spiel({ schulterL: 'granatwerfer' });
  lauf(z, 10, L);
  haltAn(z, 0); lauf(z, 2); weiter(z);
  lauf(z, 30);
  assert.deepEqual([z.geschosse.length, s.slots.schulterL.bereitAb], [0, undefined]);
});

test('Schild: beide in der Nähe je 35 für 5 Sekunden, weit weg nur man selbst, alle 12 Sekunden', () => {
  const { z, s, t } = spiel({ schulterL: 'schildgenerator' });
  lauf(z, 1, L);
  assert.deepEqual([s.schild.rest, t.schild.rest], [35, 35]);
  verletze(z, s, 50);
  assert.equal(s.leben, 85);
  lauf(z, 299); assert.ok(t.schild); lauf(z, 2); assert.equal(t.schild, null);
  lauf(z, 300, L); assert.equal(t.schild, null);
  t.y = Y + 330;
  lauf(z, 150); lauf(z, 1, L);
  assert.ok(s.schild && !t.schild);
});

test('Sprint: 4 Roboterbreiten, unverwundbar, durch Gegner hindurch, jeder bekommt einmal 25', () => {
  const { z, s } = spiel({ schulterL: 'sprint' }), a = gegner(z, 70), b = gegner(z, 140);
  const bewegt = { ...L, bewegen: { x: 1, y: 0 } };
  lauf(z, 1, bewegt);
  assert.ok(s.schonBis > z.schritt);  // in diesem Schritt trifft ihn nichts mehr
  assert.equal(verletze(z, s, 10), false);
  lauf(z, 8, bewegt);
  assert.ok(s.sprint);
  lauf(z, 1, L);
  assert.equal(s.sprint, null);
  assert.ok(Math.abs(s.x - X - 208) < 1, `${s.x - X}`);
  assert.deepEqual([a.leben, b.leben], [175, 175]);
});

test('Kettenblitz, Frost und Brennen passen überall, wo Schaden steht, und nur dort', () => {
  for (const sorte of alleSorten().filter((s) => beschreibung({ sorte: s }).art !== 'erweiterung')) {
    const da = beschreibung({ sorte }).keywords.includes('schaden');
    for (const e of ['kettenblitz', 'frost', 'brennen']) assert.equal(passtHinein({ sorte: e }, { sorte }), da, `${e} in ${sorte}`);
    if (da) for (const wert of Object.keys(SCHADEN)) assert.ok(wert in beschreibung({ sorte }).werte, `${sorte}: ${wert} fehlt, ...SCHADEN in werte aufnehmen`);
  }
});

test('Sprint mit Brennen, Frost und Kettenblitz: jeder Gerammte brennt, friert und startet einen Blitz', () => {
  const { z, s } = spiel();
  gib(z, s, 'schulterL', 'sprint', 'legendaer', 'brennen', 'frost', 'kettenblitz');
  const a = gegner(z, 70), b = gegner(z, 140), daneben = gegner(z, 160, 60);
  for (const g of [a, b, daneben]) g.friert = true;
  lauf(z, 12, L);
  const ramme = 43.75, blitz = ramme * 0.4;     // a blitzt zu b, b zu dem daneben. Blitze starten keine neuen
  assert.deepEqual([a, b, daneben].map((g) => 200 - g.leben), [ramme, ramme + blitz, blitz]);
  assert.deepEqual([a, b, daneben].map((g) => g.brennt.stapel.length), [1, 2, 1]);
  assert.deepEqual([a, b, daneben].map((g) => g.frost.anteil), [0.2, 0.2, 0.2]);
  assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
});

test('Sprint lässt Feuer und Eis auf seinem Weg liegen, nur mit Brennen oder Frost, und es vergeht', () => {
  const spur = (...erweiterungen) => {
    const { z, s } = spiel();
    gib(z, s, 'schulterL', 'sprint', 'legendaer', ...erweiterungen);
    lauf(z, 12, L);
    return { z, s };
  };
  assert.equal(spur('kettenblitz').s.sprintspur.length, 0);
  const { z, s } = spur('frost');
  assert.equal(s.sprintspur.length, 10);
  assert.ok(s.sprintspur.every((f) => f.eis && !f.feuer && f.x >= X && f.x < X + 208));
  const drauf = gegner(z, 100);
  lauf(z, 45);
  assert.deepEqual([s.sprintspur, drauf.leben, !!drauf.frost], [[], 200, false]);
});

test('Sprint ohne Erweiterung zündet nicht an, friert nicht ein und blitzt nicht', () => {
  const { z } = spiel({ schulterL: 'sprint' }), a = gegner(z, 70);
  a.friert = true;
  lauf(z, 12, L);
  assert.deepEqual([!!a.brennt, !!a.frost, z.blitze.length], [false, false, 0]);
});

test('Schockwelle: 40 Schaden an jedem im Kreis, von innen nach außen, alle 6 Sekunden', () => {
  const { z, s, t } = spiel({ schulterL: 'schockwelle' }), nah = gegner(z, 60), fern = gegner(z, 0, -170), weit = gegner(z, 185);
  t.x = X - 80; t.y = Y;
  lauf(z, 8, L);
  assert.deepEqual([nah.leben, fern.leben], [160, 200]);
  s.x += 100;                         // sie bleibt, wo sie gestartet ist
  lauf(z, 30, L);
  assert.deepEqual([nah.leben, fern.leben, weit.leben, s.leben, t.leben], [160, 160, 200, 100, 100]);
  assert.deepEqual(s.wellen, []);
  lauf(z, 1); lauf(z, 300, L);        // zu früh gedrückt
  assert.equal(nah.leben, 160);
  s.x = X; s.y = Y;
  lauf(z, 30); lauf(z, 30, L);
  assert.equal(nah.leben, 120);
});

test('Schockwelle: Wände schützen, Einrichtung geht kaputt, Fässer gehen hoch', () => {
  const w = leererRaum(), kiste = { art: 'kiste', x: X, y: Y + 110, b: 60, h: 60, hoch: true, haelt: 'schwer' };
  const fass = { art: 'fass', x: X - 120, y: Y, radius: 20, hoch: true, haelt: 'leicht', explosiv: { schaden: 30, radius: 130 } };
  const fest = { art: 'kiste', x: X, y: Y - 110, b: 60, h: 60, hoch: true };
  const { z } = spiel({ schulterL: 'schockwelle' }, { waende: [...w.waende, { x: X + 60, y: Y - 200, b: 10, h: 400 }], einrichtung: [kiste, fass, fest] });
  z.spieler[1].x = X + 500;
  const dahinter = gegner(z, 110);
  lauf(z, 26, L);
  assert.equal(dahinter.leben, 200);
  assert.deepEqual(z.einrichtung.map((d) => d.y), [Y, Y - 110]);
  assert.ok(z.einrichtung[0].knalltAb);
});

test('Schockwelle mit Größe, Brennen, Frost und Kettenblitz: ein Blitz pro Welle auf Gegner außerhalb', () => {
  const { z, s } = spiel();
  gib(z, s, 'schulterL', 'schockwelle', 'legendaer', 'groesse', 'brennen', 'frost', 'kettenblitz');
  const a = gegner(z, 70), b = gegner(z, 0, 215), aussen = gegner(z, 300);
  for (const g of [a, b, aussen]) g.friert = true;
  lauf(z, 5, L);
  assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
  lauf(z, 21, L);
  assert.deepEqual([a, b, aussen].map((g) => 200 - g.leben), [70, 70, 28]);
  assert.deepEqual([a, b, aussen].map((g) => [g.brennt.stapel.length, g.frost.anteil]), [[1, 0.2], [1, 0.2], [1, 0.2]]);
});

test('Sprint geht nicht durch Wände', () => {
  const w = leererRaum(), { z, s } = spiel({ schulterL: 'sprint' }, { waende: [...w.waende, { x: X + 80, y: Y - 200, b: 10, h: 400 }] });
  lauf(z, 30, L);
  assert.ok(s.x < X + 80 - 25);
});

test('Panzerung: +50 Leben mit Heilung, beim Ausbauen wieder weg, mindestens 1 bleibt, kein Heilen durch Umbauen', () => {
  const { z, s } = spiel();
  s.leben = 60;
  gib(z, s, 'ruecken', 'panzerung'); lauf(z, 1);
  assert.deepEqual([s.leben, s.maxLeben], [110, 150]);
  s.leben = 20;
  const g = s.slots.ruecken;
  for (let i = 0; i < 3; i++) {
    melde(z, 'ausbauen', { spieler: s, slot: 'ruecken' }); lauf(z, 1);
    assert.deepEqual([s.leben, s.maxLeben], [1, 100]);
    melde(z, 'einbauen', { spieler: s, slot: 'ruecken', gegenstand: g }); lauf(z, 1);
    assert.deepEqual([s.leben, s.maxLeben], [20, 150]);
  }
  melde(z, 'einbauen', { spieler: s, slot: 'ruecken', gegenstand: neuerGegenstand(z, 'verstaerkung') });
  haltAn(z, 0); lauf(z, 1);           // gilt auch schon in der Pause
  assert.deepEqual([s.leben, s.maxLeben], [40, 170]);
});

test('Panzerung: wer stirbt, kommt mit der Hälfte der erhöhten Leben wieder', () => {
  const { z, s } = spiel({ ruecken: 'panzerung' });
  lauf(z, 1); verletze(z, s, 500); lauf(z, 2);
  assert.deepEqual([s.tot, s.leben, s.maxLeben], [true, 0, 150]);
  setzeWelt(z, leererRaum()); lauf(z, 1);
  assert.deepEqual([s.tot, s.leben, s.maxLeben], [false, 75, 150]);
});

test('Reparatur: nach je 5 getöteten Gegnern beider Spieler 20 Leben, Selbstsprengung zählt nicht', () => {
  const { z, s, t } = spiel({ ruecken: 'reparatur' });
  s.leben = 40;
  const toete = (von) => { const g = gegner(z, 300, 0, 10); verletze(z, g, 10, von === 'selbst' ? g.id : von); };
  for (const von of [s.id, t.id, s.id, t.id, 'selbst']) toete(von);
  assert.equal(s.leben, 40);
  toete(t.id);
  assert.deepEqual([s.leben, t.leben], [60, 100]);
  assert.equal(s.geheilt ?? null, null);            // gehört zu den Heilgegenständen aus funde
});

test('Reparatur: heilt nur bis 66 % des maximalen Lebens, wer mehr hat, behält es', () => {
  const { z, s } = spiel({ ruecken: 'reparatur' });
  const fuenf = () => { for (let i = 0; i < 5; i++) verletze(z, gegner(z, 300, 0, 10), 10, s.id); };
  s.leben = 60; fuenf();
  assert.deepEqual([s.leben, s.repariert.menge], [66, 6]);
  s.repariert = null; fuenf();
  assert.deepEqual([s.leben, s.repariert], [66, null]);
  s.leben = 95; fuenf();
  assert.deepEqual([s.leben, s.repariert], [95, null]);
  s.maxLeben = 150; fuenf();
  assert.equal(s.leben, 99);
});

test('Reparatur: Kleine Gegner mit anteil 0.2 zählen zu fünft wie einer', () => {
  const { z, s } = spiel({ ruecken: 'reparatur' });
  s.leben = 20;
  const toete = (n, anteil) => { for (let i = 0; i < n; i++) { const g = gegner(z, 300, 0, 10); if (anteil) g.anteil = anteil; verletze(z, g, 10, s.id); } };
  toete(24, 0.2);
  assert.equal(s.leben, 20);
  toete(1, 0.2);
  assert.equal(s.leben, 40);
  toete(4); toete(5, 0.2);
  assert.equal(s.leben, 60);
});

test('Seltenheit macht Schaden, Schild, Leben und Heilung besser, aber nicht den Cooldown', () => {
  const { z } = spiel(), w = (sorte) => werteVon(neuerGegenstand(z, sorte, 'legendaer'));
  assert.deepEqual([w('raketenwerfer').schaden, w('granatwerfer').schaden, w('sprint').schaden], [105, 78.75, 43.75]);
  assert.deepEqual([w('schildgenerator').schild, w('panzerung').leben, w('reparatur').heilung], [61.25, 87.5, 35]);
  assert.deepEqual([w('raketenwerfer').schussrate, w('schildgenerator').schussrate], [1 / 4, 1 / 12]);
});

test('Tote benutzen keine Tools, und alles bleibt reines JSON', () => {
  const { z, s } = spiel({ schulterL: 'raketenwerfer', schulterR: 'granatwerfer', ruecken: 'reparatur' });
  lauf(z, 3, { ...L, schulterR: true });
  assert.deepEqual(JSON.parse(JSON.stringify(s)), JSON.parse(JSON.stringify(structuredClone(s))));
  z.geschosse = [];
  verletze(z, s, 500); lauf(z, 30, L);
  assert.deepEqual([z.geschosse.length, s.zielt], [0, {}]);
});

test('Jedes Bild jeder Animation lässt sich malen und sieht anders aus', () => {
  const { z } = spiel();
  for (const [sorte, anzahl] of Object.entries({ raketenwerfer: 5, granatwerfer: 5, schildgenerator: 5, sprint: 4, schockwelle: 6, stoerimpuls: 5, flammenwerfer: 5, panzerung: 2, reparatur: 3 })) {
    const bilder = Array.from({ length: anzahl }, (_, nr) => JSON.stringify(baue(28, 18, beschreibung({ sorte }).teile(nr)).farben));
    assert.equal(new Set(bilder).size, anzahl, sorte);
    assert.equal(JSON.stringify(baue(28, 18, beschreibung({ sorte }).teile()).farben), bilder[0]);
    const slot = beschreibung({ sorte }).art === 'ruecken' ? 'ruecken' : 'schulterL';
    const slots = { standardwaffe: null, schulterL: null, schulterR: null, ruecken: null, [slot]: neuerGegenstand(z, sorte) };
    const amRoboter = Array.from({ length: anzahl }, (_, nr) => JSON.stringify(oberkoerperbild('blau', false, slots, 0, { [slot]: nr }).farben));
    assert.equal(new Set(amRoboter).size, anzahl, `${sorte} am Roboter`);
  }
});

test('Animationen laufen beim Benutzen und enden in Ruhe', () => {
  const { z, s } = spiel({ schulterL: 'raketenwerfer', schulterR: 'schildgenerator' });
  const ruhe = slotname(s.slots, animationen(z, s));
  lauf(z, 1, { ...L, schulterR: true });
  assert.deepEqual([animationen(z, s).schulterL, animationen(z, s).schulterR], [1, 1]);
  assert.notEqual(slotname(s.slots, animationen(z, s)), ruhe);
  lauf(z, 60 * 12 + 1);
  assert.equal(slotname(s.slots, animationen(z, s)), ruhe);
});

test('Am Boden ist jedes Tool ganz zu sehen, nichts ist am Rand abgeschnitten', () => {
  for (const sorte of [...alleSorten('schulter'), ...alleSorten('ruecken')]) {
    const zahl = (b, h) => baue(b, h, beschreibung({ sorte }).teile()).farben.filter(Boolean).length;
    assert.equal(zahl(28, 18), zahl(40, 40), sorte);
  }
});

test('Neue Erweiterungen in Tools: Größe, Langzeit und Streuschuss', () => {
  const { z, s } = spiel(), neu = (sorte, ...e) => { const g = neuerGegenstand(z, sorte); g.erweiterungen = e.map((n) => neuerGegenstand(z, n)); return g; };
  const nah = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} statt ${b}`);
  nah(werteVon(neu('raketenwerfer', 'groesse')).explosionsradius, 135.2);
  nah(werteVon(neu('granatwerfer', 'groesse')).explosionsradius, 202.8);
  nah(werteVon(neu('schildgenerator', 'langzeit')).dauer, 7);
  assert.deepEqual(alleSorten().filter((sorte) => beschreibung({ sorte }).art !== 'erweiterung' && passtHinein({ sorte: 'langzeit' }, { sorte })), ['schildgenerator', 'flammenwerfer']);
  for (const [sorte, schaden] of [['raketenwerfer', 81], ['granatwerfer', 60.75]]) {
    s.slots.schulterL = neu(sorte, 'streuschuss');
    z.gegner = [];
    const g = gegner(z, 125, 0, 1000);
    g.radius = 45;                                              // so groß, dass alle drei treffen
    lauf(z, 1, L);
    lauf(z, 1);
    assert.equal(new Set(z.geschosse.map((o) => o.gruppe)).size, 1, sorte);
    assert.equal(z.geschosse.length, 3, sorte);
    lauf(z, 80);
    nah(1000 - g.leben, schaden);
  }
});
