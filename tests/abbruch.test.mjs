// Online-Abbruch mit zwei ganzen Spielen, die über die Testverbindung reden. Jedes hat seine eigenen Module, wie zwei Computer.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { LEER } from '../src/kern/eingabe/format.js';

const wurzel = fileURLToPath(new URL('..', import.meta.url));
const bereiche = readdirSync(`${wurzel}/src`).filter((d) => !['kern', 'online'].includes(d) && existsSync(`${wurzel}/src/${d}/index.js`));
const code = (await build({
  stdin: { resolveDir: wurzel, contents: [
    ...bereiche.map((b) => `import './src/${b}/index.js';`),
    ...['spiel', 'lauf', 'schaden', 'welt', 'bosse', 'run', 'systeme', 'netz/abbruch', 'netz/raum', 'netz/sitzung', 'netz/testverbindung', 'netz/spielstand']
      .map((d) => `export * from './src/kern/${d}.js';`),
  ].join('\n') },
  bundle: true, write: false, format: 'iife', globalName: 'spiel',
})).outputFiles[0].text;

const TAKT = 1 / 60;
function zwei() {
  const post = [], pc = [0, 1].map((nr) => {
    const k = new Function(`${code}; return spiel;`)(), z = k.neuesSpiel(nr + 5, 'start');
    k.setzeSpiel(z);
    const v = k.neuerTestverbinder((n) => { if (!netz.weg) post.push([1 - nr, structuredClone(n)]); });
    k.meldeVerbinderAn(v.verbinder);
    return { k, z, v, eingabe: LEER, fenster: true, abbruch() { return this.k.abbruchStand(); }, zustand() { return this.abbruch()?.zustand ?? null; } };
  });
  const netz = { weg: false };
  let bilder = 0;
  const laufe = (n) => {
    for (let i = 0; i < n; i++) {
      for (const [nr, n] of post.splice(0)) if (pc[nr].fenster) pc[nr].v.empfange(n);
      for (const p of pc) {
        if (!p.fenster) continue;
        if (bilder % 30 === 0) p.v.gruesse();
        if (p.k.onlineStand()) { p.k.rechneOnline(TAKT, () => ({ eingabe: p.eingabe, tastatur: false })); p.k.rechneStehend(TAKT, () => p.eingabe); }
        else p.k.spielSchritt(p.z, [0, 1].map((i) => (p.z.spieler.some((s) => s.platz === i) ? (p.platz === i ? p.eingabe : LEER) : null)));
      }
      bilder++;
    }
  };
  const bis = (fertig, was) => { for (let i = 0; i < 900; i++) { if (fertig()) return; laufe(1); } assert.fail(`kam nie: ${was ?? fertig}`); };
  const reisse = (weg = true) => {
    if (weg) for (const p of pc) if (p.fenster) p.v.empfange({ art: 'ende', gegangen: false });
    netz.weg = weg;
    post.length = 0;
  };
  return { pc, laufe, bis, reisse };
}

function imRun() {
  const s = zwei(), [a, b] = s.pc;
  a.platz = 0; b.platz = 1;
  a.k.erstelleRaum(); s.laufe(2);
  b.k.trittRaumBei('TEST');
  s.bis(() => a.z.spieler.length === 2 && b.z.spieler.length === 2);
  for (const p of s.pc) p.k.beginneRun(p.z);
  s.laufe(300);
  for (const p of s.pc) { p.k.setzeWelt(p.z, p.k.leererRaum()); }
  s.laufe(200);
  gleich(s);
  assert.deepEqual(s.pc.map((p) => p.zustand()), [null, null]);
  return s;
}
// Bis beide beim selben Schritt sind, dann muss alles gleich sein.
function gleich({ pc: [a, b], laufe }) {
  const staende = [new Map(), new Map()];
  for (let i = 0; i < 90; i++) { laufe(1); [a, b].forEach((p, nr) => staende[nr].set(`${p.z.schritt}/${p.z.still}/${p.z.countdown}/${p.z.pause?.still}`, p.k.pruefsumme(p.z))); }
  const gemeinsam = [...staende[0]].filter(([n]) => staende[1].has(n));
  assert.ok(gemeinsam.length > 10, 'beide laufen');
  for (const [n, summe] of gemeinsam) assert.equal(staende[1].get(n), summe, n);
}
const neuesLevel = (s, wer) => { for (const p of wer) p.k.setzeWelt(p.z, p.k.leererRaum()); s.laufe(30); };
const spielerVon = (p, platz) => p.z.spieler.find((s) => s.platz === platz);

test('Leitung weg: beide stehen, finden sich von selbst wieder und spielen nach 3 Sekunden weiter', () => {
  const s = imRun(), [a, b] = s.pc;
  s.reisse(); s.laufe(120);
  const { schritt } = a.z;
  assert.deepEqual([a, b].map((p) => [p.zustand(), p.abbruch().getrennt, p.abbruch().gegangen, p.abbruch().darfAllein]), [['steht', true, false, false], ['steht', true, false, false]]);
  assert.equal(a.k.spieleAllein(), false, 'erst nach 5 Sekunden');
  s.laufe(200);
  assert.equal(a.z.schritt, schritt);
  assert.deepEqual([a.abbruch().darfAllein, b.abbruch().darfAllein, a.abbruch().code], [true, true, 'TEST']);
  s.reisse(false);
  s.bis(() => a.zustand() === 'countdown' && b.zustand() === 'countdown');
  assert.ok(a.abbruch().countdown > 2.5);
  s.laufe(150);
  assert.equal(a.z.schritt, b.z.schritt);
  const stand = a.z.schritt;
  assert.ok(a.z.countdown > 0);
  s.laufe(100);
  assert.ok(a.z.schritt > stand && a.zustand() === null && b.zustand() === null);
  assert.equal(a.z.run.gilt, true);
  assert.deepEqual([a.z.spieler.length, a.k.onlineStand().platz, b.k.onlineStand().platz], [2, 0, 1]);
  gleich(s);
});

for (const [name, bleibt] of [['Spieler 1', 0], ['Spieler 2', 1]]) {
  test(`${name} spielt allein weiter, der andere schaut zu und steigt im nächsten Level ein`, () => {
    const s = imRun(), a = s.pc[bleibt], b = s.pc[1 - bleibt];
    spielerVon(a, 1 - bleibt).leben = spielerVon(b, 1 - bleibt).leben = 37;
    s.reisse(); s.laufe(320);
    const { schritt } = a.z;
    assert.equal(a.k.spieleAllein(), true);
    assert.deepEqual([a.z.spieler.length, a.z.run.gilt, a.zustand(), a.abbruch().andererDa, a.k.raumstand().zustand], [1, false, 'allein', false, 'wartet']);
    s.laufe(100);
    assert.equal(a.z.schritt, schritt + 100, 'er spielt sofort weiter');

    s.reisse(false);
    s.bis(() => b.zustand() === 'zuschauer');
    s.laufe(60);
    assert.deepEqual([a.zustand(), a.abbruch().andererDa, b.abbruch().steigtEin, b.z.spieler.length, b.abbruch().darfAllein], ['allein', true, true, 1, false]);
    gleich(s);

    // Drückt der Zuschauer Pause, stört das nicht.
    b.eingabe = { ...LEER, pause: true };
    s.laufe(20);
    b.eingabe = LEER;
    assert.equal(a.z.pause, null);

    // Die neue Map kommt wie im Spiel auf beiden im selben Schritt.
    const ziel = a.z.schritt + 30;
    for (let i = 0; i < 90; i++) {
      s.laufe(1);
      for (const p of s.pc) if (p.z.schritt === ziel && !p.neu) { p.neu = true; p.k.setzeWelt(p.z, p.k.leererRaum()); }
    }
    s.laufe(60);
    assert.deepEqual(s.pc.map((p) => [p.zustand(), p.z.spieler.map((o) => o.platz), p.z.abwesend, p.z.run.gilt]), [[null, [0, 1], null, false], [null, [0, 1], null, false]]);
    assert.equal(spielerVon(a, 1 - bleibt).leben, 37, 'mit dem Leben vom Abbruch');
    b.eingabe = { ...LEER, bewegen: { x: 1, y: 0 } };
    const x = spielerVon(a, 1 - bleibt).x;
    s.laufe(60);
    assert.ok(spielerVon(a, 1 - bleibt).x > x + 50, 'und er steuert ihn wieder');
    gleich(s);
    assert.equal(a.k.onlineStand().angeglichen, 0);
  });
}

test('Ein Zuschauer, dessen Fenster lange verdeckt war, holt auf', () => {
  const s = imRun(), [a, b] = s.pc;
  s.reisse(); s.laufe(320); a.k.spieleAllein(); s.reisse(false);
  s.bis(() => b.zustand() === 'zuschauer');
  const rechne = b.k.rechneOnline;
  b.k = { ...b.k, rechneOnline() {} };            // Nachrichten kommen an, gerechnet wird nicht
  s.laufe(600);
  b.k = { ...b.k, rechneOnline: rechne };
  assert.ok(a.z.schritt - b.z.schritt > 550);
  s.laufe(120);
  assert.ok(a.z.schritt - b.z.schritt < 20);
});

test('Der Zuschauer geht wieder: Der andere spielt ohne Unterbrechung weiter', () => {
  const s = imRun(), [a, b] = s.pc;
  s.reisse(); s.laufe(320); a.k.spieleAllein(); s.reisse(false);
  s.bis(() => a.abbruch()?.andererDa);
  b.k.verlasseRun();
  s.laufe(5);
  const { schritt } = a.z;
  s.laufe(60);
  assert.equal(a.z.schritt, schritt + 60);
  assert.deepEqual([a.zustand(), a.abbruch().andererDa, a.abbruch().steigtEin, a.k.raumstand().zustand], ['allein', false, true, 'wartet']);
  assert.deepEqual([b.z.phase, b.k.raumstand().zustand, b.zustand()], ['start', 'aus', null]);
  b.k.trittRaumBei('TEST');
  s.bis(() => b.zustand() === 'zuschauer');
  gleich(s);
});

test('Spieler 1 schließt sein Fenster und kommt mit einem neuen Fenster und dem Code zurück', () => {
  const s = imRun(), [a, b] = s.pc;
  a.v.verbinder.brichAb();
  a.fenster = false;
  s.laufe(60);
  assert.deepEqual([b.zustand(), b.abbruch().gegangen], ['steht', true]);
  const neu = zwei().pc[0];                       // frisch geöffnetes Spiel, das aber an derselben Leitung hängt
  const v = neu.k.neuerTestverbinder((n) => b.v.empfange(structuredClone(n)));
  neu.k.meldeVerbinderAn(v.verbinder);
  Object.assign(a, { k: neu.k, z: neu.z, v, fenster: true });
  neu.k.trittRaumBei('TEST');
  s.bis(() => a.zustand() === 'countdown');
  assert.deepEqual([a.k.onlineStand().platz, b.k.onlineStand().platz], [0, 1]);
  s.laufe(300);
  assert.deepEqual([a.zustand(), b.zustand()], [null, null]);
  gleich(s);
});

test('Wer selbst tot ist, darf nicht allein weiter', () => {
  const s = imRun(), [a, b] = s.pc;
  for (const p of s.pc) Object.assign(spielerVon(p, 0), { tot: true, leben: 0, totSeit: p.z.schritt });
  s.reisse(); s.laufe(400);
  assert.deepEqual([a.abbruch().darfAllein, b.abbruch().darfAllein, a.k.spieleAllein()], [false, true, false]);
});

test('Beide spielen allein weiter: Jeder behält seinen Run, bis beide wieder im Raum sind', () => {
  const s = imRun(), [a, b] = s.pc;
  s.reisse(); s.laufe(320);
  a.k.spieleAllein(); b.k.spieleAllein();
  s.reisse(false); s.laufe(200);
  assert.deepEqual([a.zustand(), a.abbruch().andererDa, b.zustand(), b.abbruch().andererDa], ['allein', false, 'allein', false]);
  assert.deepEqual([a.z.spieler[0].platz, b.z.spieler[0].platz], [0, 1]);

  a.k.verlasseRaum();
  a.k.trittRaumBei('TEST');
  s.bis(() => a.zustand() === 'zuschauer');
  assert.equal(b.abbruch().andererDa, true);
});

test('Neuer Run allein: Der andere schaut nur zu, zählt nicht mit und ist erst beim nächsten dabei', () => {
  const s = imRun(), [a, b] = s.pc;
  s.reisse(); s.laufe(320); a.k.spieleAllein();
  a.z.phase = 'verloren'; a.z.still = 100; a.k.neuerRunBitte(a.z);
  s.laufe(5);
  assert.deepEqual([a.z.phase, a.z.spieler.length, a.z.run.gilt, a.z.abwesend], ['laeuft', 1, true, null]);
  s.reisse(false);
  s.bis(() => b.zustand() === 'zuschauer');
  assert.equal(b.abbruch().steigtEin, false);
  const ziel = a.z.schritt + 30;
  for (let i = 0; i < 80; i++) { s.laufe(1); for (const p of s.pc) if (p.z.schritt === ziel && !p.neu) { p.neu = true; p.k.setzeWelt(p.z, p.k.leererRaum()); } }
  assert.deepEqual([a.z.spieler.length, b.z.spieler.length, a.z.run.gilt], [1, 1, true]);
  s.laufe(30);
  for (const p of s.pc) { p.z.phase = 'verloren'; p.z.still = 100; p.k.neuerRunBitte(p.z); }
  s.laufe(60);
  assert.deepEqual(s.pc.map((p) => [p.z.phase, p.z.spieler.length, p.z.abwesend, p.zustand()]), [['laeuft', 2, null, null], ['laeuft', 2, null, null]]);
});

test('Abbruch im Endscreen: Allein weiter löst die Sperre, der neue Run ist dann allein', () => {
  const s = imRun(), [a] = s.pc;
  for (const p of s.pc) { p.z.phase = 'verloren'; p.z.still = 100; }
  s.reisse(); s.laufe(320);
  assert.equal(a.k.spieleAllein(), true);
  assert.equal(a.z.spieler.length, 2, 'der Endscreen zeigt noch beide');
  a.k.neuerRunBitte(a.z);
  s.laufe(10);
  assert.deepEqual([a.z.phase, a.z.spieler.map((o) => o.platz)], ['laeuft', [0]]);
});

test('Solange das Spiel steht, bekommt nur steht() die Eingaben, gehaltene Tasten zählen nicht', () => {
  const s = imRun(), [a] = s.pc, kam = [];
  a.k.system({ name: 'tafel', steht: (z, eingabe, neu) => { if (neu.waehlen) kam.push(eingabe.waehlen); } });
  a.eingabe = { ...LEER, waehlen: true };
  s.laufe(30);
  s.reisse(); s.laufe(60);
  assert.deepEqual(kam, []);
  a.eingabe = LEER; s.laufe(5);
  a.eingabe = { ...LEER, waehlen: true }; s.laufe(20);
  assert.deepEqual(kam, [true]);
});

for (const da of [false, true]) {
  test(`Allein ins Menü, ${da ? 'während der andere zuschaut' : 'danach kommt der andere'}: Beide stehen wieder im gemeinsamen Raum`, () => {
    const s = imRun(), [a, b] = s.pc;
    s.reisse(); s.laufe(320); a.k.spieleAllein();
    if (da) { s.reisse(false); s.bis(() => b.zustand() === 'zuschauer'); }
    const ziel = a.z.schritt + 30;
    for (let i = 0; i < 60; i++) { s.laufe(1); for (const p of s.pc) if (p.z.schritt === ziel && p.z.abwesend && !p.neu) { p.neu = true; Object.assign(p.z, { phase: 'verloren', still: 100 }); p.k.insMenueBitte(p.z); } }
    if (!da) {
      assert.deepEqual([a.z.phase, a.k.raumstand().zustand], ['start', 'wartet']);
      s.reisse(false);
    }
    s.bis(() => s.pc.every((p) => p.z.phase === 'start' && p.k.raumstand().zustand === 'verbunden' && p.z.spieler.length === 2), 'beide im Raum');
    gleich(s);
    assert.deepEqual(s.pc.map((p) => [p.zustand(), p.z.abwesend]), [[null, null], [null, null]]);
  });
}
