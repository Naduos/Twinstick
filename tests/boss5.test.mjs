import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import '../src/waffen/index.js';
import '../src/gegner/index.js';
import '../src/biom2/index.js';
import '../src/level/index.js';
import '../src/funde/index.js';
import '../src/boss5/index.js';
import { GIFT, HELFER, LEBEN, LEBEN_ZU_ZWEIT, MINEN, RAKETEN, RAMM, STERBEN } from '../src/boss5/zahlen.js';
import { abstand, helfer, istWrack, zurStrecke } from '../src/boss5/zustand.js';
import { SCHNAPPERPLAETZE, arena } from '../src/boss5/arena.js';
import { HEISS_AB, imHieb } from '../src/boss5/pilz.js';
import { DUNKEL, ausgangsaufzug } from '../src/level/abfahrt.js';
import { naechsteMap } from '../src/level/naechste.js';
import { messeWege } from '../src/level/wege.js';
import { neuerBeobachter } from '../src/klang/beobachten.js';
import { LEER } from '../src/kern/eingabe/format.js';
import { eigenesGeraeusch } from '../src/kern/klaenge.js';
import { imWeg, inWand } from '../src/kern/kollision.js';
import { bossStation } from '../src/kern/run.js';
import { verletze } from '../src/kern/schaden.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { melde, system } from '../src/kern/systeme.js';
import { neuerZufall } from '../src/kern/zufall.js';
import { setzeWelt } from '../src/kern/welt.js';

const gehoert = new Set(), treffer = [];
const horcher = neuerBeobachter((name) => gehoert.add(name));
system({ name: 'horcher', reihenfolge: 1000, bei: horcher.bei, schritt: horcher.schritt });
system({ name: 'mitschrift', reihenfolge: 1001, bei: { getroffen: (z, { ziel, weg, von }) => { if (ziel.team === 'spieler') treffer.push({ id: ziel.id, weg, von }); } } });

const laufe = (z, n) => { for (let i = 0; i < n; i++) spielSchritt(z, [LEER, z.spieler.length > 1 ? LEER : null]); };
function bis(z, fertig, hoechstens = 6000) {
  for (let i = 0; i < hoechstens; i++) { if (fertig()) return; laufe(z, 1); }
  assert.fail(`kam nie: ${fertig}`);
}
const boss = (z) => z.gegner.find((g) => g.art === 'verpilzter');
const stelle = (s, x, y) => { s.x = s.altX = x; s.y = s.altY = y; };

function ankunft(zwei = true, abschnitt = 2) {
  const z = neuesSpiel(1);
  spielSchritt(z, [LEER, zwei ? LEER : null]);
  z.phase = 'laeuft';
  z.run.nummer = bossStation(abschnitt) - 1;
  z.run.biome = ['basis', 'biom2', 'biom2'];
  z.run.bosse = ['verpilzter', 'verpilzter', 'verpilzter'];
  setzeWelt(z, naechsteMap(z));
  laufe(z, 1);
  treffer.length = 0;
  return z;
}
function imKampf(zwei = true) {
  const z = ankunft(zwei);
  z.spieler.forEach((s, i) => { stelle(s, i ? 760 : 480, 610); s.leben = s.maxLeben = 1e6; });
  bis(z, () => z.verpilzter.zustand === 'geht');
  return z;
}
const setzeLeben = (z, anteil) => { const g = boss(z); verletze(z, g, g.leben - g.maxLeben * anteil, z.spieler[0].id); };
function imPilz(zwei = true) {
  const z = imKampf(zwei);
  setzeLeben(z, 0.49);
  bis(z, () => z.verpilzter.phase === 2 && z.verpilzter.zustand === 'geht');
  return z;
}
const vomBoss = (z, menge) => treffer.filter((t) => t.von === z.verpilzter.id && t.weg === menge);

test('Er liegt als Wrack da, bis alle auf der Lichtung sind, und ist bis zum Kampf unverwundbar', () => {
  const z = ankunft(), t = z.welt.aufzuege[0].tuer;
  stelle(z.spieler[0], 480, 610);
  laufe(z, 60);
  assert.equal(z.verpilzter.zustand, 'wartet');
  stelle(z.spieler[1], 760, 610);
  laufe(z, 2);
  assert.equal(z.verpilzter.zustand, 'erwacht');
  assert.ok(inWand(z, t.x + t.b / 2, t.y + t.h / 2, 26));
  setzeLeben(z, 0.5);
  assert.equal(boss(z).leben, LEBEN);
  bis(z, () => z.verpilzter.zustand === 'geht');
  assert.equal(boss(z).maxLeben, LEBEN * LEBEN_ZU_ZWEIT);
});

test('Auf der Lichtung stehen vier Wracks, zwei Sporenpilze und zwei Schnapper, alles ist erreichbar', () => {
  const z = ankunft(), zahl = (art) => z.einrichtung.filter((d) => d.art.startsWith(art)).length;
  assert.deepEqual([zahl('roboterwrack'), zahl('sporenpilz'), zahl('schnapper')], [4, 2, 2]);
  assert.equal(z.schnapper.length, 2);
  const wege = messeWege({ ...z.welt, waende: z.welt.waende.filter((w) => !w.tuer) }, 20, 26);
  for (const [x, y] of [[640, 100], [120, 250], [1150, 550], [1290, 360]]) assert.ok(wege.naechster({ x: x - 30, y: y - 30, b: 60, h: 60 }, x, y) >= 0, `${x}/${y}`);
});

test('Vor jedem Kampf werden zwei von fünf Plätzen für die Schnapper ausgelost', () => {
  const zufall = neuerZufall(3), paare = new Map();
  for (let i = 0; i < 2000; i++) {
    const [a, b, ...rest] = arena({ zufall }).einrichtung.filter((d) => d.art === 'schnapper').map((d) => SCHNAPPERPLAETZE.findIndex(([x, y]) => x === d.x && y === d.y)).sort();
    assert.ok(a >= 0 && b > a && !rest.length);
    paare.set(`${a}${b}`, (paare.get(`${a}${b}`) ?? 0) + 1);
  }
  assert.equal(paare.size, 10);
  for (const [paar, zahl] of paare) assert.ok(zahl > 140 && zahl < 260, `${paar}: ${zahl}`);
});

test('Raketen treffen im angezeigten Kreis, wer hinausfährt, bleibt heil', () => {
  for (const weg of [false, true]) {
    const z = imKampf(false), b = z.verpilzter, [s] = z.spieler;
    bis(z, () => b.einschlaege.length);
    const [p] = b.einschlaege;
    assert.ok(abstand(p, s) < 5);
    assert.ok(p.trifft - z.schritt > 60);
    b.einschlaege = [p];
    if (weg) stelle(s, p.x, p.y - RAKETEN.radius - 40);
    bis(z, () => z.schritt > p.trifft);
    assert.equal(vomBoss(z, RAKETEN.schaden).length, weg ? 0 : 1);
  }
});

test('Beim Rammstoß steht die Bahn am Ende fest. Er trifft jeden nur einmal und walzt Wracks nieder', () => {
  const z = imKampf(false), b = z.verpilzter, [s] = z.spieler, wracks = () => z.einrichtung.filter(istWrack).length;
  bis(z, () => b.bahn);
  bis(z, () => b.bahn.los - z.schritt < RAMM.fest - 1);
  const { x2, y2 } = b.bahn;
  bis(z, () => b.bahn.los - z.schritt <= 1);
  assert.deepEqual([b.bahn.x2, b.bahn.y2], [x2, y2]);
  bis(z, () => !b.bahn);
  assert.ok(abstand(boss(z), { x: x2, y: y2 }) < 1);
  assert.ok(vomBoss(z, RAMM.schaden).length <= 1);
  assert.equal(z.einrichtung.filter((d) => d.art === 'sporenpilz' || d.art === 'schnapper').length, 4);
  for (let i = 0; i < 12 && wracks() === 4; i++) { const [w] = z.einrichtung.filter(istWrack); bis(z, () => b.bahn); stelle(s, w.x + 80, w.y + 60); bis(z, () => !b.bahn); }
  assert.ok(wracks() < 4);
});

test('Minen gehen erst nach der Warnzeit hoch', () => {
  const z = imKampf(false), b = z.verpilzter;
  bis(z, () => b.minen.length);
  const [m] = b.minen;
  stelle(z.spieler[0], m.x + 60, m.y);
  treffer.length = 0;
  while (z.schritt < m.knallt - 1) { stelle(z.spieler[0], m.x + 60, m.y); b.minen = [m]; laufe(z, 1); }
  assert.equal(vomBoss(z, MINEN.schaden).length, 0);
  z.spieler[0].schonBis = 0;                  // falls ihn gerade ein Helfer getroffen hat
  laufe(z, 1);
  assert.equal(vomBoss(z, MINEN.schaden).length, 1);
});

test('Bei halbem Leben platzt der Pilz heraus. Solange nimmt der Boss keinen Schaden', () => {
  const z = imKampf(), b = z.verpilzter;
  setzeLeben(z, 0.49);
  laufe(z, 2);
  assert.equal(b.zustand, 'wandel');
  const { leben } = boss(z);
  verletze(z, boss(z), 500, z.spieler[0].id);
  assert.equal(boss(z).leben, leben);
  bis(z, () => b.zustand === 'geht');
  assert.equal(b.phase, 2);
  assert.deepEqual([b.einschlaege, b.minen], [[], []]);
});

test('Der Pilzarm trifft nur im Halbkreis vor ihm', () => {
  const g = { x: 0, y: 0 }, r = { x: 1, y: 0 };
  assert.ok(imHieb(g, r, { x: 200, y: 100 }) && !imHieb(g, r, { x: -50, y: 0 }) && !imHieb(g, r, { x: 280, y: 0 }));
  const z = imPilz(false), b = z.verpilzter, [s] = z.spieler;
  bis(z, () => b.hieb);
  bis(z, () => b.hieb.trifft - z.schritt === 2);
  treffer.length = 0;
  const { x, y } = boss(z);
  stelle(s, x - b.hieb.r.x * 130, y - b.hieb.r.y * 130);
  laufe(z, 3);
  assert.equal(vomBoss(z, 35).length, 0);
});

test('Pilzfäden verletzen erst, wenn die Stacheln kommen, und lassen Lücken', () => {
  const z = imPilz(false), b = z.verpilzter, [s] = z.spieler;
  bis(z, () => b.faeden.length);
  const f = b.faeden.find((o) => zurStrecke(s, o) < 5);
  assert.ok(f, 'ein Faden wächst auf den Spieler zu');
  assert.ok(f.ab + HEISS_AB - z.schritt >= 55);
  bis(z, () => b.zustand !== 'faeden');
  assert.ok(vomBoss(z, 25).length >= 1);
});

test('Zwischen den Pilzfäden ist Platz, auch zu zweit. Gezielt wird trotzdem auf jeden', () => {
  for (const zwei of [false, true]) {
    const z = imPilz(zwei), b = z.verpilzter;
    let wellen = 0, letzte = 0;
    for (let i = 0; i < 4000 && wellen < 9; i++) {
      laufe(z, 1);
      const neue = b.faeden.filter((f) => f.ab >= z.schritt - 1);
      if (!neue.length || neue[0].ab === letzte) continue;
      letzte = neue[0].ab;
      wellen++;
      const [g] = neue, r = neue.map((f) => { const l = abstand(f, { x: f.x2, y: f.y2 }); return { x: (f.x2 - f.x) / l, y: (f.y2 - f.y) / l }; });
      const zielt = neue.map((f) => z.spieler.some((s) => zurStrecke(s, f) < 8));
      if (wellen % 3 !== 2) for (const s of z.spieler) assert.ok(neue.some((f) => zurStrecke(s, f) < 8), 'zielt auf jeden');
      r.forEach((p, i) => r.forEach((q, j) => { if (i < j && !(zielt[i] && zielt[j])) assert.ok(p.x * q.x + p.y * q.y < 0.89, `zu eng bei ${g.x}/${g.y}`); }));
    }
    assert.equal(wellen, 9);
  }
});

test('Giftwolken bleiben bis zum Ende liegen, höchstens 8, und schützen nicht vor anderem Schaden', () => {
  const z = imPilz(), b = z.verpilzter;
  bis(z, () => b.wolken.length >= 6, 9000);
  const [erste] = b.wolken;
  let meiste = 0;
  for (let i = 0; i < 9000; i++) { laufe(z, 1); meiste = Math.max(meiste, b.wolken.length); }
  assert.ok(b.wolken.includes(erste));
  assert.ok(meiste > 6 && meiste <= GIFT.hoechstens, `${meiste}`);
  for (const p of b.wolken) for (const q of b.wolken) if (p !== q) assert.ok(abstand(p, q) >= GIFT.abstand);
  const [s] = z.spieler;
  treffer.length = 0;
  let zeiten = 0;
  for (let i = 0; i < 240; i++) {               // jede Sekunde ein wenig Schaden, außer er wurde im selben Moment anders getroffen
    stelle(s, erste.x, erste.y);
    s.schonBis = 0;
    treffer.length = 0;
    laufe(z, 1);
    const seine = treffer.filter((t) => t.id === s.id);
    if (seine.length && seine.every((t) => t.weg === GIFT.schaden && t.von === b.id)) { zeiten++; assert.equal(s.schonBis, 0); }
    if (z.schritt % 60 === 0) assert.ok(seine.length, 'im Gift ohne Schaden');
  }
  assert.ok(zeiten >= 2 && zeiten <= 4, `${zeiten}`);
});

test('Erst kommen Bots, dann Pilzlinge, allein höchstens drei und zu zweit fünf', () => {
  for (const [zwei, hoechstens] of [[false, HELFER.allein], [true, HELFER.zuZweit]]) {
    const z = imKampf(zwei);
    let meiste = 0;
    for (let i = 0; i < 2600; i++) { laufe(z, 1); meiste = Math.max(meiste, helfer(z).length); }
    assert.equal(meiste, hoechstens);
    assert.ok(helfer(z).every((g) => g.art === 'verpilzterBot'));
    for (const g of helfer(z)) { assert.ok(!inWand(z, g.x, g.y, 5)); verletze(z, g, 1e6, z.spieler[0].id); }
    setzeLeben(z, 0.4);
    bis(z, () => helfer(z).some((g) => g.art === 'verpilzterPilzling'));
    assert.ok(helfer(z).every((g) => g.art === 'verpilzterPilzling'));
  }
});

test('Der Boss bleibt immer auf der Lichtung', () => {
  const z = imKampf();
  for (let i = 0; i < 6000; i++) {
    if (i === 3000) setzeLeben(z, 0.45);
    if (i % 200 === 0) z.spieler.forEach((s, n) => { const p = [[150, 250], [1130, 580], [640, 120], [420, 610], [1000, 380]][(i / 200 + n) % 5]; if (!imWeg(z, ...p, 26)) stelle(s, ...p); });
    laufe(z, 1);
    const g = boss(z);
    assert.ok(!inWand(z, g.x, g.y, 40), `${i}: ${g.x}/${g.y}`);
  }
});

for (const zwei of [true, false]) {
  test(`Besiegt explodiert er, das Gift ist weg, und durch den Baum geht es weiter (${zwei ? 'zu zweit' : 'allein'})`, () => {
    const z = imPilz(zwei), b = z.verpilzter;
    bis(z, () => b.wolken.length);
    setzeLeben(z, 0);
    assert.equal(b.zustand, 'stirbt');
    laufe(z, STERBEN - 2);
    assert.ok(boss(z));
    laufe(z, 4);
    assert.equal(b.zustand, 'tot');
    assert.deepEqual([z.gegner.length, b.wolken.length], [0, 0]);
    assert.ok(z.funde.length >= 1);
    laufe(z, 40);
    const a = ausgangsaufzug(z), t = a.tuer;
    assert.ok(!inWand(z, t.x + t.b / 2, t.y + t.h / 2, 26));
    z.spieler.forEach((s, i) => stelle(s, a.x + a.b / 2 + (i ? 40 : -40), a.y + a.h / 2));
    laufe(z, DUNKEL + 3);
    assert.equal(z.level.nummer, 7);
    assert.equal(z.verpilzter, null);
  });
}

test('Als letzter Boss beendet er den Run, dann gibt es keinen Ausgang', () => {
  const z = ankunft(false, 3);
  stelle(z.spieler[0], 480, 610);
  z.spieler[0].leben = z.spieler[0].maxLeben = 1e6;
  bis(z, () => z.verpilzter.zustand === 'geht');
  setzeLeben(z, 0);
  laufe(z, STERBEN + 200);
  assert.equal(z.phase, 'gewonnen');
});

test('Der Spielstand lässt sich speichern, und gleicher Zufall gibt den gleichen Kampf', () => {
  const spiele = [0, 1].map(() => { const z = imKampf(); laufe(z, 900); setzeLeben(z, 0.4); laufe(z, 1200); return z; });
  assert.deepEqual(spiele[0], spiele[1]);
  assert.deepEqual(JSON.parse(JSON.stringify(spiele[0])), spiele[0]);
});

test('Online-Abbruch: Wer allein weiterspielt, kämpft sofort wie allein', () => {
  const z = imKampf(), [, weg] = z.spieler;
  setzeLeben(z, 0.8);
  z.spieler = z.spieler.filter((s) => s !== weg);
  z.abwesend = { spieler: weg };
  melde(z, 'spielerWeg', { spieler: weg });
  assert.equal(boss(z).maxLeben, LEBEN);
  assert.ok(Math.abs(boss(z).leben - LEBEN * 0.8) < 1);
  laufe(z, 1500);
});

test('Jedes Geräusch des Bosses gibt es', () => {
  const seine = [...gehoert].filter((n) => n.startsWith('verpilzter'));
  assert.ok(seine.length > 14, seine.join());
  for (const n of seine) assert.ok(eigenesGeraeusch(n), n);
});
