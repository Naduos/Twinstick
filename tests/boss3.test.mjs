import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import '../src/waffen/index.js';
import '../src/level/index.js';
import '../src/funde/index.js';
import '../src/biom1/index.js';
import '../src/boss3/index.js';
import { AUSGANG, ECKE, MITTE, TUNNEL, innen } from '../src/boss3/arena.js';
import { einerWeg, plane } from '../src/boss3/kampf.js';
import { HAELFTE, LEBEN, LEBEN_ZU_ZWEIT, MUTTER, PARASITEN, SCHLAG, SCHWANZ, SPRUNG, ZUNGE } from '../src/boss3/zahlen.js';
import { ART, PARASIT, ZUNGENTEIL } from '../src/boss3/zustand.js';
import { neuerBeobachter } from '../src/klang/beobachten.js';
import { tonVon } from '../src/klang/toene.js';
import { UNVERWUNDBAR, bossVon } from '../src/kern/bosse.js';
import { LEER } from '../src/kern/eingabe/format.js';
import { inWand } from '../src/kern/kollision.js';
import { bossStation } from '../src/kern/run.js';
import { verletze } from '../src/kern/schaden.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { system } from '../src/kern/systeme.js';
import { setzeWelt } from '../src/kern/welt.js';
import { naechsteMap } from '../src/level/naechste.js';

const gehoert = [], treffer = [];
const horcher = neuerBeobachter((name) => { assert.ok(tonVon(name), name); gehoert.push(name); });
system({ name: 'horcher', reihenfolge: 1000, bei: horcher.bei, schritt: horcher.schritt });
system({ name: 'mitschrift', reihenfolge: 1001, bei: { getroffen: (z, { ziel, weg }) => { if (ziel.team === 'spieler') treffer.push({ id: ziel.id, weg, in: z.sandwurm?.zustand }); } } });

const laufe = (z, n = 1) => { for (let i = 0; i < n; i++) spielSchritt(z, z.spieler.length > 1 ? [LEER, LEER] : [LEER, null]); };
function bis(z, fertig, hoechstens = 6000, dabei = () => {}) {
  for (let i = 0; i < hoechstens; i++) { if (fertig()) return; dabei(); laufe(z); }
  assert.fail(`kam nie: ${fertig}, zuletzt ${z.sandwurm?.zustand}`);
}
const boss = (z) => z.gegner.find((g) => g.id === z.sandwurm.id);
const stelle = (s, x, y) => { s.x = s.altX = x; s.y = s.altY = y; };
const zaeh = (z) => { for (const s of z.spieler) { s.maxLeben = 1e6; s.leben = 1e6; } };
const mitSchaden = (n) => treffer.filter((t) => t.weg === n).length;

function ankunft(zwei = true, saat = 1) {
  const z = neuesSpiel(saat);
  spielSchritt(z, [LEER, zwei ? LEER : null]);
  z.phase = 'laeuft';
  z.run.bosse[1] = ART;
  z.run.nummer = bossStation(2) - 1;
  setzeWelt(z, naechsteMap(z));
  laufe(z);
  gehoert.length = treffer.length = 0;
  return z;
}
function beiDerMutter(zwei = true, saat = 1) {
  const z = ankunft(zwei, saat);
  z.spieler.forEach((s, i) => stelle(s, i ? 1050 : 230, 560));
  zaeh(z);
  laufe(z);
  assert.equal(z.sandwurm.zustand, 'mutter');
  return z;
}
const bringeAuf = (z, anteil) => { const g = boss(z); g.schonBis = 0; verletze(z, g, g.leben - g.maxLeben * anteil, z.spieler[0].id); };
function beimWurm(zwei = true, saat = 1) {
  const z = beiDerMutter(zwei, saat);
  bringeAuf(z, 0.8);
  bis(z, () => z.sandwurm.zustand === 'liegt');
  boss(z).leben = boss(z).maxLeben = 1e7;
  return z;
}
// Stellt den Wurm direkt an den Anfang eines Angriffs.
function zumAngriff(z, art, dabei) {
  const b = z.sandwurm;
  bis(z, () => b.zustand === 'grollt');
  if (b.zuletzt !== art) { b.zuletzt = art; b.nach = art === 'zunge' ? { x: 640, y: 250 } : { ...MITTE }; }
  b.plan = [];
  bis(z, () => b.zustand === art, 300, dabei);
}

test('Die Insektenmutter wartet, bis alle aus dem Tunnel heraus sind, dann wächst die Haut zu', () => {
  const z = ankunft(), tunnel = { x: TUNNEL.x + 120, y: TUNNEL.y + 24 };
  assert.equal(bossVon(ART).name, 'Insektenmutter');
  assert.equal(boss(z).schonBis, UNVERWUNDBAR);
  stelle(z.spieler[0], 300, 500);
  laufe(z, 30);
  assert.equal(z.sandwurm.zustand, 'wartet');
  assert.ok(!inWand(z, tunnel.x, tunnel.y, 26));
  stelle(z.spieler[1], 900, 500);
  laufe(z, 2);
  assert.equal(z.sandwurm.zustand, 'mutter');
  assert.ok(inWand(z, tunnel.x, tunnel.y, 26));
  assert.equal(boss(z).maxLeben, MUTTER.leben * LEBEN_ZU_ZWEIT);
});

test('Sie spuckt aus der Ferne Säure, die kurz bremst, und schlägt aus der Nähe mit den Klingen', () => {
  const z = beiDerMutter(false), [s] = z.spieler, fest = () => { boss(z).leben = boss(z).maxLeben; };
  s.schonBis = 0;                              // nach der Ankunft ist man noch kurz geschützt
  bis(z, () => mitSchaden(MUTTER.saeure.schaden) > 0, 900, () => { fest(); stelle(s, 640, 610); });
  const fahre = () => { const x = s.x; spielSchritt(z, [{ ...LEER, bewegen: { x: 1, y: 0 } }, null]); return s.x - x; };
  assert.ok(z.sandwurm.klebt[0] > z.schritt);
  let langsam = 0; for (let i = 0; i < 20; i++) langsam = fahre();
  laufe(z, MUTTER.saeure.klebt);
  z.sandwurm.klebt[0] = 0; z.sandwurm.saeure = [];
  stelle(s, 400, 610);
  let schnell = 0; for (let i = 0; i < 20; i++) schnell = fahre();
  assert.ok(langsam < schnell * 0.8, `${langsam} ${schnell}`);
  bis(z, () => mitSchaden(MUTTER.klinge.schaden) > 0, 900, () => { fest(); stelle(s, boss(z).x, boss(z).y + 110); });
});

test('Bei 80 % frisst sie der Sandwurm, dabei passiert den Spielern nichts, und der Name wechselt', () => {
  const z = beiDerMutter(), b = z.sandwurm;
  bringeAuf(z, 0.81);
  laufe(z);
  assert.equal(b.zustand, 'mutter');
  bringeAuf(z, MUTTER.frisstBei);
  laufe(z);
  assert.equal(b.zustand, 'bebt');
  treffer.length = 0;
  bis(z, () => b.zustand === 'frisst');
  assert.equal(bossVon(ART).name, 'Insektenmutter');
  bis(z, () => b.zustand === 'liegt');
  assert.equal(treffer.length, 0);
  assert.equal(bossVon(ART).name, 'Sandwurm');
  assert.equal(bossVon(ART).phasen.length, 2);
  assert.equal(boss(z).maxLeben, LEBEN * LEBEN_ZU_ZWEIT);
  assert.ok(boss(z).leben > boss(z).maxLeben * 0.95);
  assert.ok(gehoert.includes('boss3-biss') && gehoert.includes('boss3-bruellt'));
});

test('Allein hat er weniger Leben', () => {
  const z = beiDerMutter(false);
  assert.equal(boss(z).maxLeben, MUTTER.leben);
  bringeAuf(z, 0.8);
  bis(z, () => z.sandwurm.zustand === 'liegt');
  assert.equal(boss(z).maxLeben, LEBEN);
});

test('Der Schatten folgt dem Ziel und steht vor dem Einschlag still, der Sprung macht 40 Schaden', () => {
  const z = beimWurm(false), b = z.sandwurm, [s] = z.spieler;
  bis(z, () => b.zustand === 'sprung');
  stelle(s, 900, 520);
  laufe(z, SPRUNG.folgt - 5);
  assert.ok(Math.hypot(b.nach.x - s.x, b.nach.y - s.y) < 60);
  laufe(z, 6);
  const fest = { ...b.nach };
  treffer.length = 0;
  bis(z, () => b.zustand === 'zieht', 200);
  assert.deepEqual(b.nach, fest);
  assert.equal(mitSchaden(SPRUNG.schaden), 1);
});

test('Er trifft erst die eine, dann die andere Hälfte mit 75, die jeweils andere ist sicher, und er ist unverwundbar', () => {
  const z = beimWurm(), b = z.sandwurm, haelften = [];
  bis(z, () => b.zustand === 'haelfte');
  treffer.length = 0;
  for (const nr of [1, 2]) {
    bis(z, () => b.haelfte?.nr === nr);
    haelften.push(b.haelfte.oben);
    const [drin, sicher] = z.spieler, oben = b.haelfte.oben;
    const hin = () => { stelle(drin, 640, oben ? 200 : 540); stelle(sicher, 640, oben ? 540 : 200); };
    treffer.length = 0;
    for (let i = 0; i < HAELFTE.warnung - 2; i++) { hin(); laufe(z); }
    assert.equal(treffer.length, 0);
    const vorher = boss(z).leben;
    for (let i = 0; i < HAELFTE.lauf; i++) { hin(); laufe(z); if (b.kopf) verletze(z, boss(z), 50, drin.id); }
    assert.equal(boss(z).leben, vorher);
    assert.deepEqual(treffer.map((t) => [t.id, t.weg]), [[drin.id, HAELFTE.schaden]]);
  }
  assert.notEqual(haelften[0], haelften[1]);
});

test('3 bis 5 Kopfschläge abwechselnd auf die Spieler, danach 7 bis 10 Mal der Schwanz bei treffbarem Kopf', () => {
  for (const saat of [1, 2, 3]) {
    const z = beimWurm(true, saat), b = z.sandwurm, orte = [[300, 365], [980, 365]];
    const hin = () => z.spieler.forEach((s, i) => stelle(s, ...orte[i]));
    zumAngriff(z, 'schlaege', hin);
    treffer.length = 0;
    const ziele = [];
    bis(z, () => b.zustand === 'schwanz', 2000, () => {
      hin();
      if (b.schlag && b.schlag.ab === z.schritt - 1) ziele.push(b.schlag.r.x > 0);
    });
    const n = mitSchaden(SCHLAG.schaden);
    assert.ok(n >= SCHLAG.von && n <= SCHLAG.bis, `${n} Schläge`);
    for (let i = 1; i < ziele.length; i++) assert.notEqual(ziele[i], ziele[i - 1]);
    const schwaenze = new Set(), vorher = boss(z).leben;
    verletze(z, boss(z), 50, z.spieler[0].id);
    bis(z, () => b.zustand !== 'schwanz', 2000, () => { for (const p of b.schwaenze) schwaenze.add(p.trifft); assert.ok(b.kopf); });
    assert.ok(schwaenze.size >= SCHWANZ.von && schwaenze.size <= SCHWANZ.bis, `${schwaenze.size} Schwänze`);
    assert.ok(mitSchaden(SCHWANZ.schaden) > 0);
    assert.equal(boss(z).leben, vorher - 50);
  }
});

test('Der Körper schluckt Schüsse ohne Schaden', () => {
  const z = beimWurm(false), b = z.sandwurm, [s] = z.spieler;
  zumAngriff(z, 'schlaege');
  bis(z, () => b.schlag && z.schritt - b.schlag.ab === SCHLAG.warnung + SCHLAG.schlag + 2);
  const koerper = z.einrichtung.filter((d) => d.art === 'boss3-koerper' && d.hoch);
  assert.ok(koerper.length > 0);
  const k = koerper[0], { r } = b.schlag, quer = { x: -r.y, y: r.x }, seite = innen({ x: k.x + quer.x * 200, y: k.y + quer.y * 200 }, 40) ? 1 : -1;
  stelle(s, k.x + quer.x * 200 * seite, k.y + quer.y * 200 * seite);
  z.geschosse = [];
  const leben = boss(z).leben;
  for (let i = 0; i < 12; i++) spielSchritt(z, [{ ...LEER, zielen: { x: -quer.x * seite, y: -quer.y * seite }, feuern: true }, null]);
  assert.equal(boss(z).leben, leben);
});

function gefangen(zwei) {
  const z = beimWurm(zwei), b = z.sandwurm;
  zumAngriff(z, 'zunge');
  bis(z, () => b.zunge?.tut === 'haelt', 300, () => { const s = z.spieler.find((o) => o.id === b.ziel); if (!b.zunge) stelle(s, 640, 520); if (zwei) stelle(z.spieler.find((o) => o !== s), 250, 520); });
  return z;
}
test('Zu zweit kann nur der andere die Zunge zerschießen, der Gefangene kann nicht wegfahren', () => {
  const z = gefangen(true), b = z.sandwurm, s = z.spieler.find((o) => o.id === b.zunge.wen), anderer = z.spieler.find((o) => o !== s);
  const teil = () => z.gegner.find((g) => g.art === ZUNGENTEIL);
  b.zunge.leben = b.zunge.voll;
  assert.equal(b.zunge.voll, ZUNGE.leben);
  verletze(z, teil(), 50, s.id);
  assert.equal(b.zunge.leben, ZUNGE.leben);
  const x = s.x;
  spielSchritt(z, z.spieler.map((o) => (o === s ? { ...LEER, bewegen: { x: 1, y: 0 } } : LEER)));
  assert.ok(Math.abs(s.x - x) < 3);
  verletze(z, teil(), ZUNGE.leben, anderer.id);
  laufe(z, 2);
  assert.notEqual(b.zunge?.tut, 'haelt');
  assert.ok(!s.tot);
  assert.equal(teil(), undefined);
});
test('Allein befreit man sich selbst, die Zunge hält dann weniger aus', () => {
  const z = gefangen(false), b = z.sandwurm, [s] = z.spieler;
  assert.equal(b.zunge.voll, ZUNGE.lebenAllein);
  verletze(z, z.gegner.find((g) => g.art === ZUNGENTEIL), ZUNGE.lebenAllein, s.id);
  laufe(z, 2);
  assert.notEqual(b.zunge?.tut, 'haelt');
});
test('Lässt sie nach 6 Sekunden nicht los, beißt er zu, und der Gefangene ist tot', () => {
  const z = gefangen(true), b = z.sandwurm, s = z.spieler.find((o) => o.id === b.zunge.wen);
  let dauer = 0;
  bis(z, () => b.zunge?.tut !== 'haelt', ZUNGE.bissNach + 5, () => { b.zunge.leben = b.zunge.voll; dauer++; });
  assert.ok(s.tot);
  assert.ok(Math.abs(dauer - 360) < 6, `${dauer}`);
});

test('Unter 33 % jagen 4 bis 6 Parasiten jeden Spieler, sind abschießbar und machen 20 Schaden', () => {
  const z = beimWurm(), b = z.sandwurm, da = () => z.gegner.filter((g) => g.art === PARASIT);
  zumAngriff(z, 'schlaege');
  bringeAuf(z, 0.3);
  bis(z, () => b.phase === 3);
  bis(z, () => da().length > 0);
  for (const s of z.spieler) { const n = da().filter((g) => g.ziel === s.id).length; assert.ok(n >= PARASITEN.von && n <= PARASITEN.bis, `${n}`); }
  const erster = da()[0];
  verletze(z, erster, PARASITEN.leben, z.spieler[0].id);
  laufe(z);
  assert.ok(!z.gegner.includes(erster));
  treffer.length = 0;
  bis(z, () => mitSchaden(PARASITEN.schaden) > 0, 600);
});

test('Reihenfolge: In Phase 1 immer Schläge, danach 1 bis 4 Angriffe, Schläge und Zunge abwechselnd', () => {
  const z = beimWurm(), b = z.sandwurm, laengen = new Set(), erste = new Set();
  b.phase = 1; plane(z, b);
  assert.deepEqual(b.plan, ['schlaege']);
  b.phase = 2;
  for (let i = 0; i < 100; i++) {
    plane(z, b);
    laengen.add(b.plan.length); erste.add(b.plan[0]);
    for (let k = 1; k < b.plan.length; k++) assert.notEqual(b.plan[k], b.plan[k - 1]);
  }
  assert.deepEqual([...laengen].sort(), [1, 2, 3, 4]);
  assert.equal(erste.size, 2);
});

test('Tödlich getroffen kracht er in die Ecke oben links, platzt, und dort geht es hinaus', () => {
  const z = beimWurm(), b = z.sandwurm;
  zumAngriff(z, 'schlaege');
  assert.ok(inWand(z, 100, 90, 20));
  bringeAuf(z, 0);
  assert.equal(b.zustand, 'stirbt');
  treffer.length = 0;
  bis(z, () => b.zustand === 'tot', 400);
  assert.equal(treffer.length, 0);
  assert.ok(gehoert.includes('boss3-ende'));
  assert.equal(z.gegner.length, 0);
  assert.equal(z.einrichtung.filter((d) => d.art === 'boss3-koerper').length, 0);
  assert.ok(!inWand(z, ECKE.x, ECKE.y, 26));
  // Der Weg von der Mitte in die Ecke ist frei.
  for (let t = 0; t <= 1; t += 0.05) assert.ok(!inWand(z, MITTE.x + (ECKE.x - MITTE.x) * t, MITTE.y + (ECKE.y - MITTE.y) * t, 26));
  const nummer = z.run.nummer;
  bis(z, () => z.run.nummer > nummer, 900, () => z.spieler.forEach((s, i) => { if (z.run.nummer === nummer) stelle(s, AUSGANG.x + 60 + i * 60, AUSGANG.y + 95); }));
  assert.equal(z.sandwurm, null);
});

test('Wer online allein weiterspielt, kämpft gegen einen Boss für einen, der Anteil bleibt', () => {
  const z = beiDerMutter();
  const anteil = boss(z).leben / boss(z).maxLeben;
  einerWeg(z);
  assert.equal(boss(z).maxLeben, MUTTER.leben);
  assert.ok(Math.abs(boss(z).leben / boss(z).maxLeben - anteil) < 1e-9);
  bringeAuf(z, 0.8);
  bis(z, () => z.sandwurm.zustand === 'liegt');
  assert.equal(boss(z).maxLeben, LEBEN);
});

test('Niemand steckt je in einer Wand oder in einem Loch fest, und der Stand ist reines JSON', () => {
  const eingabe = (i, k) => { const w = ((i >> 5) * 7 + k * 3) % 8, d = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]][w]; return { ...LEER, bewegen: { x: d[0] * 0.7, y: d[1] * 0.7 } }; };
  const spiele = (saat, kopie) => {
    let z = beimWurm(true, saat);
    bringeAuf(z, 0.5);
    for (let i = 0; i < 3000; i++) {
      if (i === 1500) bringeAuf(z, 0.3);
      if (kopie && i % 500 === 0) z = JSON.parse(JSON.stringify(z));
      spielSchritt(z, [eingabe(i, 0), eingabe(i, 1)]);
      for (const s of z.spieler) if (!s.tot) assert.ok(innen(s, -6), `${z.sandwurm.zustand} ${s.x} ${s.y}`);
    }
    return JSON.stringify(z);
  };
  assert.equal(spiele(4, false), spiele(4, true));
});
