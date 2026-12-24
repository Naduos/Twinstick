import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import '../src/gegner/index.js';
import '../src/funde/index.js';
import '../src/boss1/index.js';
import { springeInsBiom } from '../src/level/index.js';
import { DUNKEL, ausgangsaufzug } from '../src/level/abfahrt.js';
import { abschnittsname, levelname, maleAusgang } from '../src/level/abfahrtbild.js';
import { WARNUNG } from '../src/level/auftritte.js';
import { maleAuftritteOben, maleAuftritteUnten } from '../src/level/auftrittbild.js';
import { maleAufzuege } from '../src/level/bild.js';
import { neueBiomMap } from '../src/level/biome.js';
import { dahinter, rechneAusblick } from '../src/boss1/bilder/hangarbild.js';
import { biom, biomVon } from '../src/kern/biome.js';
import { artVon, gegnerArt } from '../src/kern/gegner/arten.js';
import { bosseIn } from '../src/kern/bosse.js';
import { STATIONEN, bossStation, station } from '../src/kern/run.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { LEER } from '../src/kern/eingabe/format.js';
import { gemalt, meldeProbebiom, probewelt } from './probebiom.mjs';

const laufe = (z, n) => { for (let i = 0; i < n; i++) spielSchritt(z, [LEER, LEER]); };
const stelle = (z, x, y) => z.spieler.forEach((s, i) => { s.x = s.altX = x + (i ? 40 : -40); s.y = s.altY = y; });
const ctx = { save() {}, restore() {} }, ganz = { links: 1300, oben: 200, pos: (o) => o };

test('Ohne andere Biome bleibt hinter dem Loch der dunkle Gang', () => {
  const z = neuesSpiel(1);
  z.run.nummer = bossStation(1);
  assert.equal(dahinter(z), null);
  assert.equal(abschnittsname({ ...z, run: { ...z.run, nummer: 1 } }), 'Die Basis');
  assert.deepEqual(bosseIn('basis'), ['kerkermeister']);
  meldeProbebiom();
});

function imBiom() {
  const z = neuesSpiel(3);
  laufe(z, 1);
  z.phase = 'laeuft';
  springeInsBiom(z, 'biom1');
  laufe(z, 1);
  return z;
}

test('Der Name des Bioms steht nur in Level 1, 4 und 7', () => {
  const gesehen = {};
  for (let nummer = 1; nummer <= STATIONEN; nummer++) {
    const z = neuesSpiel(1);
    laufe(z, 1);
    z.run.nummer = nummer;
    z.welt.biom = station(z).biom;
    const name = abschnittsname(z);
    if (name) gesehen[nummer] = name;
  }
  assert.deepEqual(Object.keys(gesehen), ['1', '5', '9']);
  assert.ok(Object.values(gesehen).includes('Probefeld'));
});

test('Das Loch zeigt das nächste Biom, aber nur wenn es als Nächstes kommt', () => {
  const z = neuesSpiel(1);
  z.run.biome = ['basis', 'biom1', 'basis'];
  z.run.nummer = bossStation(1);
  assert.equal(dahinter(z), 'biom1');
  z.run.nummer = bossStation(2);
  assert.equal(dahinter(z), null);
  z.run.nummer = bossStation(3);
  assert.equal(dahinter(z), null);
  const farben = rechneAusblick(biomVon('biom1').ausblick);
  assert.equal(farben.length, 68 * 90);
  assert.deepEqual([farben[0], farben[88 * 68 + 4], farben[88 * 68 + 5], farben.at(-1)], ['#123456', '#abcdef', '#123456', '#123456']);
});

test('Im Biom kommt seine eigene Map, mit Namen am Anfang und eigenem Übergang', () => {
  const z = imBiom();
  assert.deepEqual([z.welt.biom, levelname(z), abschnittsname(z), station(z).abschnitt], ['biom1', 'Level 4', 'Probefeld', 2]);
  assert.equal(z.welt.aufzuege.length, 1);
  assert.ok(z.spieler.every((s) => s.y === 720 && Math.abs(s.x - 300) < 60));
  assert.equal(z.welt.gegnerplaetze.length, 3);                       // 2 mal 1,6 wie in der Basis
  maleAufzuege(ctx, z, ganz);
  maleAusgang(ctx, z, ganz);
  assert.deepEqual(gemalt.map((g) => g[0]), ['boden', 'oben']);
  assert.deepEqual([gemalt[1][1].zu, gemalt[1][1].lampen.map((l) => l.art)], [0, ['lampeRot', 'lampeRot']]);
});

test('Wellen ohne Türen mit eigener Art aufzutauchen, danach geht es ins nächste Level', () => {
  const z = imBiom(), a = ausgangsaufzug(z);
  z.gegner = [];
  stelle(z, 1900, 400);
  laufe(z, 5);
  assert.equal(z.tuerraeume[0].zustand, 'kampf');
  laufe(z, 30);
  const ranke = z.auftritte.find((o) => o.wie === 'ranke');
  assert.equal(ranke.schaden, 7);
  gemalt.length = 0;
  maleEigene(z);
  assert.ok(gemalt[0][1] >= 0 && gemalt[0][1] <= 1);
  const [s] = z.spieler;
  while (!ranke.da) { s.x = ranke.x; s.y = ranke.y; s.leben = s.maxLeben; s.schonBis = 0; laufe(z, 1); }
  assert.ok(s.maxLeben - s.leben >= 7, 'trifft beim Auftauchen');
  assert.ok(z.schritt - ranke.ab >= WARNUNG);
  assert.ok(z.gegner.some((g) => g.art === 'springer'));

  z.spieler.forEach((p) => { p.schonBis = z.schritt + 1000; });
  stelle(z, a.x + a.b / 2, a.y + a.h / 2);
  laufe(z, 3);
  assert.equal(z.level.abfahrt, null, 'erst wenn alle besiegt sind');
  for (let i = 0; i < 200 && z.level.abfahrt === null; i++) { z.gegner = []; stelle(z, a.x + a.b / 2, a.y + a.h / 2); laufe(z, 1); }
  laufe(z, DUNKEL + 2);
  assert.deepEqual([z.level.nummer, z.welt.biom, abschnittsname(z)], [5, 'biom1', null]);
});
function maleEigene(z) {
  z.auftritte = z.auftritte.filter((a) => a.wie === 'ranke');         // die anderen brauchen eine echte Leinwand
  maleAuftritteUnten(ctx, z, ganz);
  maleAuftritteOben(ctx, z, ganz);
}

test('Neue Wellen bestehen aus den Gegnern des Bioms', () => {
  let hilfe = null;
  biom('b5', { map: (z, station, h) => { hilfe = h; return probewelt(station, h); } });
  const z = neuesSpiel(1), raum = { x: 0, y: 0, b: 2000, h: 2000 };
  neueBiomMap(z, { biom: 'b5', levelImRun: 4 });
  const welle = () => hilfe.neueWelle(z.zufall, raum, 4, () => true);
  assert.ok(welle().every((g) => artVon(g).biom === 'basis' && g.wie !== 'luke'), 'ohne eigene Gegner die der Basis');
  gegnerArt({ name: 'probe', biom: 'b5', auftritt: ['ranke'] });
  assert.deepEqual(welle().map((g) => [g.art, g.wie]), Array(4).fill(['probe', 'ranke']));
  gegnerArt({ name: 'wuehler', biom: 'b6', auftritt: ['luke'] });
  biom('b6', { map: (_, station, h) => { hilfe = h; return probewelt(station, h); } });
  neueBiomMap(z, { biom: 'b6', levelImRun: 4 });
  assert.equal(welle(), null, 'ohne Luken geht es nicht');
});

test('Fehlt etwas Wichtiges an der Map, sagt die Meldung was', () => {
  const ohne = (name, teil) => {
    biom(name, { map: (z, station, hilfe) => ({ ...probewelt(station, hilfe), ...teil }) });
    return () => neueBiomMap(null, { biom: name, levelImRun: 4 });
  };
  assert.throws(ohne('b2', { aufzuege: [] }), /ausgang/);
  assert.throws(ohne('b3', { raeume: [] }), /raum/);
  assert.throws(ohne('b4', { tuerraeume: [{ raum: 9, wellen: [] }] }), /Türraum 9/);
});
