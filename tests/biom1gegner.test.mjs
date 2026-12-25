// Eigene Gegner im Biom von Robert
import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import '../src/waffen/index.js';
import '../src/gegner/index.js';
import '../src/level/index.js';
import '../src/biom1/index.js';
import { artVon, artenIn } from '../src/kern/gegner/arten.js';
import { eigeneNamen } from '../src/kern/klaenge.js';
import { LEER } from '../src/kern/eingabe/format.js';
import { sprenge } from '../src/kern/folgeknall.js';
import { verletze } from '../src/kern/schaden.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { melde } from '../src/kern/systeme.js';
import { leererRaum, setzeWelt } from '../src/kern/welt.js';
import { neuerZufall } from '../src/kern/zufall.js';
import { neueBiomMap } from '../src/level/biome.js';
import { GRUPPEN } from '../src/biom1/karten/gruppen.js';
import { LUNTE } from '../src/biom1/gegner/level1/tankbot.js';
import { zerlegerkosten } from '../src/biom1/gegner/level1/zerleger.js';
import { SPINNEN } from '../src/biom1/gegner/level3/larve.js';

function spiel(level = 1, waende = []) {
  const z = neuesSpiel(1), welt = leererRaum();
  welt.waende.push(...waende);
  z.run.nummer = level + 3;                              // die nächste Station ist Level 4, 5 oder 6 im Run
  setzeWelt(z, welt);
  spielSchritt(z, [LEER, null]);
  return z;
}
const s0 = (z) => z.spieler[0];
const auf = (z, art, x, y) => { melde(z, 'stelleGegnerAuf', { x: s0(z).x + x, y: s0(z).y + y, art: `biom1-${art}`, staerke: 'mittel' }); return z.gegner.at(-1); };
const laufe = (z, n, e = LEER) => { for (let i = 0; i < n; i++) spielSchritt(z, [e, null]); };
const bis = (z, wann, n = 900) => { let i = 0; while (!wann() && i++ < n) laufe(z, 1); assert.ok(wann(), 'kommt nicht dazu'); return i; };
const nah = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} statt ${b}`);

test('Leben und Schaden gelten genau so in ihrem Level', () => {
  const g = auf(spiel(1), 'koloss', 300, 0);
  nah(g.leben, 1200); nah(g.schaden, 35);
});

test('Jeder Gegner trifft einen Spieler, der nur dasteht', () => {
  for (const [art, schaden] of [['kampfbot', 6], ['schuetze', 12], ['zerleger', 25], ['werfer', 25], ['tankbot', 35], ['koloss', 35]]) {
    const z = spiel();
    auf(z, art, 260, 200);
    bis(z, () => s0(z).leben < 100);
    nah(s0(z).leben, 100 - schaden);
  }
});

test('Der Selbstzerleger verschießt sich selbst und ist danach kaputt', () => {
  const z = spiel(), g = auf(z, 'zerleger', 260, 200), vorher = g.leben;
  bis(z, () => g.leben < vorher);
  nah(vorher - g.leben, zerlegerkosten(g));
  let letzter = 0;
  bis(z, () => { s0(z).leben = 100; for (const s of z.geschosse) if (s.aussehen === 'biom1-kern') letzter = s.schaden; return g.tot; }, 2000);
  assert.ok(letzter > g.schaden);
});

test('Ein besiegter Tankbot explodiert erst nach einer Sekunde und trifft auch Gegner', () => {
  const z = spiel(), t = auf(z, 'tankbot', 400, 0), g = auf(z, 'koloss', 480, 0);
  verletze(z, t, 999);
  laufe(z, LUNTE - 2);
  assert.equal(g.leben, g.maxLeben);
  laufe(z, 4);
  nah(g.maxLeben - g.leben, 35);
  assert.equal(z.biom1.tanks.length, 0);
});

test('Kurvenschüsse fliegen einen Bogen und treffen trotzdem genau', () => {
  const z = spiel();
  auf(z, 'schuetze', 380, 0);
  let weg = 0;
  bis(z, () => { for (const g of z.geschosse) if (g.team === 'gegner') weg = Math.max(weg, Math.abs(g.y - s0(z).y)); return s0(z).leben < 100; });
  assert.ok(weg > 40, `${weg}`);
});

test('Einer Granate und dem Sprung des Kolosses kann man ausweichen', () => {
  const e = { ...LEER, bewegen: { x: 0, y: 1 } };
  const z = spiel();
  auf(z, 'werfer', 0, -330);
  bis(z, () => z.biom1.wuerfe.length > 0);
  while (z.biom1.wuerfe.length) laufe(z, 1, e);
  assert.equal(s0(z).leben, 100);
  const y = spiel(), k = auf(y, 'koloss', 0, -340);
  bis(y, () => k.zustand === 'flug');
  while (k.zustand === 'flug') laufe(y, 1, e);
  assert.equal(s0(y).leben, 100);
});

test('Der Roller bleibt liegen, bis man nah ist, und wird dann immer schneller', () => {
  const z = spiel(), g = auf(z, 'roller', 400, 0);
  laufe(z, 200);
  assert.deepEqual([g.zustand, g.wach], ['liegt', true]);
  const y = spiel(), r = auf(y, 'roller', 280, 0);
  bis(y, () => r.zustand === 'rollt');
  const v = r.fahrt;
  laufe(y, 10);
  assert.ok(r.fahrt > v);
  bis(y, () => s0(y).leben < 100);
  assert.ok(s0(y).leben > 65 && r.leben < r.maxLeben, 'beide sind verletzt');
});

test('Rollt er gegen eine Wand, verletzt er nur sich selbst', () => {
  const z = spiel(1, [{ x: 1600, y: 300, b: 60, h: 900 }]), g = auf(z, 'roller', 150, 0);
  bis(z, () => g.zustand === 'rollt');
  g.blick = { x: 1, y: 0 }; g.x = s0(z).x + 60;
  bis(z, () => g.zustand === 'pause');
  assert.ok(g.leben < g.maxLeben);
  assert.equal(s0(z).leben, 100);
});

test('Kabelpaar: zwei finden sich, das Kabel trifft, und der letzte schwingt es allein weiter', () => {
  const z = spiel(), a = auf(z, 'kabelpaar', -120, -300), b = auf(z, 'kabelpaar', 120, -300), c = auf(z, 'kabelpaar', 250, -300);
  assert.deepEqual([a.partner, b.partner, c.partner], [b.id, a.id, null]);
  z.gegner = [a, b];
  bis(z, () => s0(z).leben < 100);
  nah(s0(z).leben, 85);
  verletze(z, a, 999);
  s0(z).leben = 100;
  const { schwung } = b;
  laufe(z, 5);
  assert.notDeepEqual(b.schwung, schwung);
  bis(z, () => s0(z).leben < 100);
});

test('Hinter einer Wand ist man vor dem Kabel sicher', () => {
  const z = spiel(1, [{ x: 1000, y: 600, b: 600, h: 30 }]);
  Object.assign(s0(z), { x: 1280, y: 660 });
  const a = auf(z, 'kabelpaar', -100, -115), b = auf(z, 'kabelpaar', 100, -115);
  for (let i = 0; i < 60; i++) { Object.assign(a, { x: 1180, y: 560 }); Object.assign(b, { x: 1380, y: 560 }); laufe(z, 1); }
  assert.equal(s0(z).leben, 100);
});

test('Jeder Gegner hat ein Geräusch, wenn er kaputtgeht', () => {
  const namen = eigeneNamen();
  for (const art of artenIn('biom1').filter((a) => !['biom1-maden', 'biom1-larven'].includes(a))) assert.ok(namen.includes(`${art}Tod`), art);
});

test('Gruppen nennen nur echte Gegner, und auf der Karte stehen sie in passenden Gebieten', () => {
  const arten = artenIn('biom1');
  for (const g of Object.values(GRUPPEN).flatMap(Object.values)) for (const art of [...(g.fest ?? []).map(([a]) => a), ...g.dazu, ...(g.hinten ?? [])]) assert.ok(arten.includes(art), art);
  for (let saat = 0; saat < 6; saat++) {
    const w = neueBiomMap({ zufall: neuerZufall(saat * 97 + 5), welt: {} }, { biom: 'biom1', level: 1, levelImRun: 4, abschnitt: 2 }), p = w.gegnerplaetze;
    assert.ok(p.length >= 95, `${p.length}`);
    assert.ok(p.every((o) => artVon(o).staerken[o.staerke]));
    const kolosse = p.filter((o) => o.art === 'biom1-koloss');
    assert.ok(kolosse.length >= 2 && kolosse.length <= 3);
    assert.equal(kolosse.filter((o) => o.raum === w.raeume.find((r) => r.schatz).id).length, 1);
    for (const r of w.raeume) assert.ok(new Set(p.filter((o) => o.raum === r.id).map((o) => o.art)).size <= 5);
  }
});

// --- Level 2

test('Maden: auf der Karte ein Gegner, im Spiel fünf, und nur eine davon kann etwas fallen lassen', () => {
  const z = spiel(2);
  auf(z, 'maden', 300, 0);
  assert.equal(z.gegner.length, 5);
  assert.ok(z.gegner.every((g) => g.art === 'biom1-made' && g.anteil === 0.2));
  assert.equal(z.gegner.filter((g) => g.staerke === 'klein').length, 4);
  bis(z, () => s0(z).leben < 100);
  nah(s0(z).leben, 95);
});

test('Ein Übernommener platzt auf, und Säure verschleimt kurz oder hinterlässt eine Pfütze', () => {
  const z = spiel(2), g = auf(z, 'befallener', 0, -300);
  bis(z, () => s0(z).verschleimt);
  assert.equal(z.biom1.pfuetzen.length, 0);
  s0(z).leben = 100;
  bis(z, () => z.biom1.wuerfe.length > 0);
  while (z.biom1.wuerfe.length) laufe(z, 1, { ...LEER, bewegen: { x: 1, y: 0 } });
  assert.equal(z.biom1.pfuetzen.length, 1);
  verletze(z, g, 9999);
  laufe(z, 1);
  assert.ok(z.gegner.length >= 3 && z.gegner.length <= 4 && z.gegner.every((o) => o.art === 'biom1-made'));
});

test('Der Tausendfüßer ist unter dem Sand nicht zu treffen, warnt eine Sekunde und springt dann', () => {
  const z = spiel(2), g = auf(z, 'tausendfuesser', 300, 0);
  bis(z, () => g.zustand === 'bebt');
  assert.equal(verletze(z, g, 50), false);
  assert.ok(g.x < -1000);
  const vorher = z.schritt;
  bis(z, () => g.zustand === 'springt');
  assert.ok(z.schritt - vorher >= 55 && g.x > 0 && Math.abs(g.altX - g.x) < 60);
  assert.equal(verletze(z, g, 50), true);
  bis(z, () => s0(z).leben < 100);
});

test('Der Löwe lasert aus der Ferne, der Strahl folgt langsamer, als man fährt, und Wände halten ihn auf', () => {
  const z = spiel(2), g = auf(z, 'loewe', 0, -330);
  g.laserAb = 0;
  bis(z, () => g.zustand === 'glueht');
  const vorher = s0(z).leben, imKreis = () => { const x = s0(z).x - g.x, y = s0(z).y - g.y, l = Math.hypot(x, y); laufe(z, 1, { ...LEER, bewegen: { x: -y / l, y: x / l } }); };
  while (g.zustand === 'glueht') imKreis();
  assert.equal(g.zustand, 'lasert');
  while (g.zustand === 'lasert') imKreis();
  assert.equal(s0(z).leben, vorher);
  assert.equal(g.strahl, null);
  const y = spiel(2, [{ x: 900, y: 560, b: 760, h: 30 }]), h = auf(y, 'loewe', 0, -330);
  Object.assign(h, { wach: true, zustand: 'lasert', bis: y.schritt + 100, blick: { x: 0, y: 1 } });
  laufe(y, 50);
  assert.ok(h.strahl.y < 565);
  assert.equal(s0(y).leben, 100);
});

test('Wer dem Laser des Löwen erst nach dem ersten Treffer quer ausweicht, wird nicht noch einmal getroffen', () => {
  const z = spiel(2), g = auf(z, 'loewe', 0, -330);
  g.laserAb = 0;
  let treffer = 0;
  bis(z, () => g.zustand === 'lasert');
  while (g.zustand === 'lasert') {
    const vorher = s0(z).leben;
    laufe(z, 1, treffer ? { ...LEER, bewegen: { x: 1, y: 0 } } : LEER);
    if (s0(z).leben < vorher) treffer++;
  }
  assert.equal(treffer, 1);
});

test('Der Skorpion taucht hinter dem Spieler auf und steckt fest, wenn er verfehlt', () => {
  const z = spiel(2), g = auf(z, 'skorpion', 350, 0), s = s0(z);
  bis(z, () => g.zustand === 'holtAus');
  const zu = { x: g.x - s.x, y: g.y - s.y };
  assert.ok(zu.x * s.ziel.x + zu.y * s.ziel.y < 0, 'hinter ihm');
  assert.ok(Math.hypot(zu.x, zu.y) < 125);
  while (g.zustand === 'holtAus') laufe(z, 1, { ...LEER, bewegen: { x: -zu.y / 92, y: zu.x / 92 } });
  assert.equal(g.zustand, 'steckt');
  assert.equal(s.leben, 100);
});

test('Level 2: genug Gegner, starke Kolosse, zum Ausgang hin mehr Insekten', () => {
  const roboter = ['kampfbot2', 'kabelpaar2'].map((a) => `biom1-${a}`), vorn = [0, 0], hinten = [0, 0];
  for (let saat = 0; saat < 8; saat++) {
    const w = neueBiomMap({ zufall: neuerZufall(saat * 97 + 5), welt: {} }, { biom: 'biom1', level: 2, levelImRun: 5, abschnitt: 2 }), p = w.gegnerplaetze;
    assert.ok(p.length >= 100, `${p.length}`);
    assert.ok(p.filter((o) => o.art === 'biom1-koloss2').length >= 2);
    // Wo ein Koloss steht, gehören immer Kampfbots dazu
    for (const r of w.raeume.filter((a) => !p.some((o) => o.raum === a.id && o.art === 'biom1-koloss2'))) for (const o of p.filter((a) => a.raum === r.id)) { const n = r.stufe < 0.4 ? vorn : hinten; n[0]++; if (roboter.includes(o.art)) n[1]++; }
  }
  assert.ok(vorn[1] / vorn[0] > hinten[1] / hinten[0] + 0.1, `${vorn} ${hinten}`);
});

// --- Level 3

test('Jedes Insekt trifft einen Spieler, der nur dasteht', () => {
  for (const [art, schaden] of [['krieger', 25], ['spucker', 14], ['kultist', 30], ['arbeiterin', 18], ['drohne', 22], ['rollkaefer', 15], ['springkaefer', 12], ['kaeferwerfer', 20], ['larven', 10], ['erweckter', 12]]) {
    const z = spiel(3), g = auf(z, art, 80, -200);
    g.runde = 0;
    if (art === 'drohne') g.salveAb = Infinity;
    bis(z, () => s0(z).leben < 100);
    nah(s0(z).leben, 100 - schaden);
  }
});

test('Der Krieger steht beim Lauern still und zielt am Ende nicht mehr nach', () => {
  const z = spiel(3), g = auf(z, 'krieger', 0, -330);
  bis(z, () => g.zustand === 'lauert');
  const { x, y } = g;
  while (g.zustand === 'lauert') laufe(z, 1, { ...LEER, bewegen: { x: 1, y: 0 } });
  assert.ok(Math.hypot(g.x - x, g.y - y) < 25);
  while (g.zustand === 'schnellt') laufe(z, 1, { ...LEER, bewegen: { x: 1, y: 0 } });
  laufe(z, 1);
  assert.equal(s0(z).leben, 100, 'wer weiterfährt, entkommt');
});

test('Durch die Lücken einer Ringwelle kommt man, daneben trifft sie genau einmal', () => {
  for (const [luecke, leben] of [[0, 100], [5, 80]]) {
    const z = spiel(3), s = s0(z);
    z.biom1.wellen.push({ x: s.x - 300, y: s.y, ab: z.schritt, schaden: 20, von: 999, luecke, getroffen: [] });
    laufe(z, 130);
    assert.equal(s.leben, leben);
    assert.equal(z.biom1.wellen.length, 0);
  }
});

test('Der Rollkäfer ist zusammengerollt geschützt und nimmt auf dem Rücken doppelten Schaden', () => {
  const z = spiel(3, [{ x: 700, y: 300, b: 40, h: 840 }]), g = auf(z, 'rollkaefer', -300, 0);
  Object.assign(g, { wach: true, zustand: 'rollt', bis: Infinity, fahrt: 400, blick: { x: -1, y: 0 } });
  laufe(z, 1);
  assert.equal(verletze(z, g, 50), false);
  bis(z, () => g.zustand === 'ruecken', 200);
  verletze(z, g, 20);
  bis(z, () => g.zustand === 'laeuft', 200);
  nah(g.leben, 95 - 40); nah(g.maxLeben, 95);
});

test('Platzkäfer sind Gegner, die man in der Luft abschießen kann, und zählen nicht für die Reparatur', () => {
  const z = spiel(3);
  auf(z, 'kaeferwerfer', 0, -330);
  const fliegt = () => z.gegner.find((g) => g.flug);
  bis(z, fliegt);
  const k = fliegt();
  assert.equal(k.anteil, 0);
  z.gegner = [k];
  verletze(z, k, 100, s0(z).id);
  laufe(z, 80);
  assert.equal(s0(z).leben, 100);
  assert.equal(z.gegner.length, 0);
});

test('Larven zählen zu fünft wie ein Gegner, und wer sie leben lässt, bekommt Krieger', () => {
  const z = spiel(3);
  auf(z, 'larven', 400, 0);
  assert.equal(z.gegner.length, 5);
  assert.ok(z.gegner.every((g) => g.anteil === 0.2));
  const [erste, ...rest] = z.gegner;
  z.gegner = [erste, rest[0]];
  laufe(z, 1);
  for (const g of z.gegner) g.spinntAb = z.schritt;
  laufe(z, 1);
  assert.ok(z.gegner.every((g) => g.zustand === 'kokon'));
  verletze(z, rest[0], 999, s0(z).id);
  laufe(z, SPINNEN + 1);
  assert.deepEqual(z.gegner.map((g) => [g.art, g.anteil]), [['biom1-krieger', undefined]]);
});

function kultkammer(kultisten) {
  const z = spiel(3), w = neueBiomMap({ zufall: neuerZufall(5), welt: {} }, { biom: 'biom1', level: 3, levelImRun: 6, abschnitt: 2 });
  const r = w.raeume.find((o) => o.art === 'kult');
  w.gegnerplaetze = w.gegnerplaetze.filter((p) => p.raum === r.id && p.art === 'biom1-kultist').slice(0, kultisten);
  z.run.nummer = 6;
  setzeWelt(z, w);
  laufe(z, 1);
  return { z, r };
}
const unverwundbar = (z, n) => { for (let i = 0; i < n; i++) { s0(z).leben = 100; laufe(z, 1); } };

test('Das Ritual beginnt erst in der Kammer, und mit drei Kultisten steht nach 33 Sekunden der Wiedererweckte da', () => {
  const { z, r } = kultkammer(3), ritual = z.biom1.rituale[0];
  assert.equal(z.gegner.length, 3);
  laufe(z, 60);
  assert.equal(ritual.zustand, 'wartet');
  Object.assign(s0(z), { x: r.mitte.x, y: r.mitte.y + 230 });
  unverwundbar(z, 1990);
  assert.equal(ritual.zustand, 'laeuft');
  unverwundbar(z, 20);
  assert.equal(ritual.zustand, 'fertig');
  assert.equal(z.gegner.filter((g) => g.art === 'biom1-erweckter').length, 1);
});

test('Sind alle Kultisten besiegt, endet das Ritual', () => {
  const { z, r } = kultkammer(4), ritual = z.biom1.rituale[0];
  Object.assign(s0(z), { x: r.mitte.x, y: r.mitte.y + 230 });
  unverwundbar(z, 300);
  for (const g of [...z.gegner]) verletze(z, g, 9999, s0(z).id);
  unverwundbar(z, 1500);
  assert.equal(ritual.zustand, 'gestoppt');
  assert.equal(z.gegner.length, 0);
});

test('Level 3: genug Gegner, 3 bis 5 Kultisten an jedem Altar, Wellen aus Käfern, Kriegern und Drohnen', () => {
  for (let saat = 0; saat < 8; saat++) {
    const w = neueBiomMap({ zufall: neuerZufall(saat * 91 + 3), welt: {} }, { biom: 'biom1', level: 3, levelImRun: 6, abschnitt: 2 });
    assert.ok(w.gegnerplaetze.length + w.tuerraeume.flatMap((t) => t.wellen.flat()).length >= 112);
    for (const d of w.einrichtung.filter((o) => o.art === 'biom1-altar')) {
      const n = w.gegnerplaetze.filter((p) => p.art === 'biom1-kultist' && Math.hypot(p.x - d.x, p.y - d.y) < 200).length;
      assert.ok(n >= 3 && n <= 5, `${n} Kultisten`);
    }
    for (const t of w.tuerraeume) {
      const hat = (n, ...arten) => t.wellen[n].some((p) => arten.includes(p.art.slice(6)));
      assert.equal(t.wellen.length, 3);
      assert.ok(hat(0, 'rollkaefer', 'springkaefer') && hat(1, 'krieger', 'spucker') && hat(2, 'drohne'));
    }
  }
});

test('Zieht eine Implosion ein Kabelpaar, zieht es sein Kabel trotzdem weiter', () => {
  const z = spiel(), paar = [auf(z, 'kabelpaar', 200, -120), auf(z, 'kabelpaar', 200, 120)];
  bis(z, () => paar[0].zustand === 'ziehen');
  const richtung = paar[0].zug;
  sprenge(z, { x: paar[0].x + 50, y: paar[0].y, radius: 100, schaden: 1, nurGegner: true, zieht: 0.4 });
  assert.ok(paar[0].gezogen);
  laufe(z, 30);
  assert.equal(paar[0].gezogen, null);
  assert.equal(paar[0].zug, richtung);
  bis(z, () => paar[0].zustand === 'ruhen');
});
