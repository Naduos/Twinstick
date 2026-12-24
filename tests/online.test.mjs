import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, existsSync } from 'node:fs';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { LEER } from '../src/kern/eingabe/format.js';
import { system } from '../src/kern/systeme.js';
import { beginneRun, einZeiger, oeffneBeitritt } from '../src/kern/lauf.js';
import { TAKT } from '../src/kern/werte.js';
import { entpacke, packe } from '../src/kern/netz/paket.js';
import { alsText, pruefsumme, uebernimm } from '../src/kern/netz/spielstand.js';
import { GROESSTE, KLEINSTE, neuerGleichlauf } from '../src/kern/netz/gleichlauf.js';
import { erstelleRaum, meldeVerbinderAn, raumstand, trittRaumBei, verlasseRaum } from '../src/kern/netz/raum.js';
import { beendeOnline, onlineStand, setzeSpiel } from '../src/kern/netz/sitzung.js';
import { neuerTestverbinder } from '../src/kern/netz/testverbindung.js';
import { neueArena } from '../src/kern/bosse.js';
import { bossStation } from '../src/kern/run.js';
import { setzeWelt } from '../src/kern/welt.js';
import { erlaubeEinstellungen, lautstaerke, setzeLautstaerke } from '../src/kern/einstellungen.js';

const src = new URL('../src/', import.meta.url);
for (const d of readdirSync(src)) if (d !== 'kern' && existsSync(new URL(`${d}/index.js`, src))) await import(new URL(`${d}/index.js`, src));

let probe = null;
system({ name: 'probe', schritt: (z) => probe?.(z) });

// Wiederholbare Eingaben, die alles einmal drücken: fahren, zielen, Schultern, aufheben, Menüs, selten Pause.
function spieler(startwert) {
  let s = startwert;
  const w = () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return s / 4294967296; };
  let e = LEER, noch = 0;
  return () => {
    if (noch-- > 0) return e;
    noch = 5 + Math.floor(w() * 25);
    const r = (v) => Math.round(v * 1000) / 1000, stick = () => ({ x: r(w() * 1.4 - 0.7), y: r(w() * 1.4 - 0.7) });
    e = { ...LEER, bewegen: stick(), zielen: stick(), feuern: true, schulterL: w() < 0.3, schulterR: w() < 0.3, aufheben: w() < 0.3, fertig: w() < 0.3, waehlen: w() < 0.2, rechts: w() < 0.2, pause: w() < 0.03 };
    return e;
  };
}

function run(startwert, abschnitt = 0) {
  const z = neuesSpiel(startwert, 'start');
  oeffneBeitritt(z);
  spielSchritt(z, [LEER, LEER]);
  beginneRun(z);
  if (abschnitt) { z.run.nummer = bossStation(abschnitt) - 1; setzeWelt(z, neueArena(z, abschnitt)); }
  for (const s of z.spieler) s.maxLeben = s.leben = 3000;
  return z;
}

test('Eine Eingabe kommt nach dem Verschicken genauso an', () => {
  const e = { ...LEER, bewegen: { x: 0.123, y: -1 }, zielen: { x: 0, y: 0.5 }, geben: true, zurueck: true, zeiger: { x: 12, y: 700 } };
  assert.deepEqual(entpacke(JSON.parse(JSON.stringify(packe(e)))), e);
  assert.deepEqual(entpacke(packe(LEER)), { ...LEER });
});

for (const [name, abschnitt] of [['Level', 0], ['erster Boss', 1], ['zweiter Boss', 2]]) {
  test(`${name}: Ein verschickter Spielstand läuft genauso weiter wie das Original`, () => {
    const a = run(7, abschnitt), b = run(7, abschnitt), eins = spieler(3), zwei = spieler(4);
    for (let i = 1; i <= 2400; i++) {
      const eingaben = [eins(), zwei()];
      spielSchritt(a, eingaben); spielSchritt(b, eingaben);
      if (i % 97 === 0) uebernimm(b, alsText(b));
      if (i % 60 === 0) assert.equal(pruefsumme(b), pruefsumme(a), `nach ${i} Schritten`);
    }
  });
}

// Zwei Computer mit einer Leitung, die laufzeit() Sekunden braucht. Der zweite hat 144 Bilder pro Sekunde.
function paar({ laufzeit = () => 0.03, z = [run(11), neuesSpiel(1, 'start')] } = {}) {
  const wege = [[], []], uhr = { zeit: 0 }, leitungen = [0, 1].map((nr) => ({
    sende(text) { const w = wege[1 - nr]; w.push({ ab: Math.max(w.at(-1)?.ab ?? 0, uhr.zeit + laufzeit(uhr.zeit)), text }); },
  }));
  const summen = [new Map(), new Map()], eingabe = [spieler(5), spieler(6)];
  const laeufe = [0, 1].map((platz) => neuerGleichlauf({ z: z[platz], platz, leitung: leitungen[platz] }));
  const naechstes = [0, 0.004], steht = [0, 0], letzter = [0, 0];
  const bis = (ende, davor = () => {}) => {
    while (uhr.zeit < ende) {
      const nr = naechstes[0] <= naechstes[1] ? 0 : 1, dauer = nr ? 1 / 144 : 1 / 60;
      uhr.zeit = naechstes[nr];
      naechstes[nr] += dauer;
      while (wege[nr][0]?.ab <= uhr.zeit) leitungen[nr].beiText(wege[nr].shift().text);
      davor(nr);
      laeufe[nr].bild(dauer, () => ({ eingabe: eingabe[nr](), tastatur: nr === 1 }));
      const s = laeufe[nr].stand();
      if (s.wartet) steht[nr] += dauer;
      if (s.schritt % 10 === 0 && letzter[nr] !== s.schritt) { letzter[nr] = s.schritt; summen[nr].set(s.schritt, pruefsumme(z[nr])); }
    }
  };
  const gleich = (ab = 0) => {
    let n = 0;
    for (const [schritt, wert] of summen[0]) if (schritt >= ab && summen[1].has(schritt)) { n++; assert.equal(summen[1].get(schritt), wert, `Schritt ${schritt}`); }
    return n;
  };
  return { laeufe, z, bis, gleich, steht, stand: (nr) => laeufe[nr].stand() };
}

test('Zwei Computer rechnen genau dasselbe, auch bei schwankender Leitung', () => {
  let n = 0;
  const p = paar({ laufzeit: () => 0.02 + ((n++ * 7) % 10) / 500 });
  p.bis(20);
  assert.ok(p.gleich() > 60);
  assert.ok(p.stand(0).schritt > 1050 && p.stand(1).schritt > 1050);
  assert.deepEqual([p.stand(0).angeglichen, p.stand(1).angeglichen, p.stand(0).fremdeTastatur, p.stand(1).fremdeTastatur], [0, 0, true, false]);
});

test('Die Verzögerung passt sich an, ist für beide gleich und läuft danach ruhig', () => {
  for (const [laufzeit, von, bis] of [[0.004, KLEINSTE, 4], [0.09, 6, 9], [0.16, 10, 14]]) {
    const p = paar({ laufzeit: () => laufzeit });
    p.bis(30);
    const v = p.stand(0).verzoegerung, vorher = [...p.steht];
    assert.equal(p.stand(1).verzoegerung, v);
    assert.ok(v >= von && v <= bis && v <= GROESSTE, `${laufzeit}: ${v}`);
    p.bis(45);
    assert.ok(p.steht[0] - vorher[0] < 0.2 && p.steht[1] - vorher[1] < 0.2, `${laufzeit}: steht ${p.steht.map((s, i) => s - vorher[i])}`);
  }
});

test('Hakt das Internet, hält das Spiel an und läuft danach gleich weiter', () => {
  const p = paar({ laufzeit: (t) => (t > 5 && t < 8 ? 8.03 - t : 0.03) });
  p.bis(7.5);
  assert.ok(p.stand(0).wartet > 1.5 && p.stand(1).wartet > 1.5);
  const { schritt } = p.stand(0);
  p.bis(12);
  assert.ok(p.stand(0).schritt > schritt + 200 && p.stand(0).schritt < schritt + 270, 'nichts im Zeitraffer nachholen');
  assert.equal(p.stand(0).wartet, 0);
  assert.ok(p.gleich() > 20);
});

test('Laufen die Spielstände auseinander, gilt der von Spieler 1', () => {
  for (const wer of [0, 1]) {
    const p = paar({ laufzeit: () => 0.05 });
    p.bis(4);
    let verstellt = false;
    p.bis(8, (nr) => { if (nr === wer && !verstellt) { p.z[wer].spieler[0].maxLeben = 1234; verstellt = true; } });
    assert.deepEqual([p.stand(0).angeglichen, p.stand(1).angeglichen], [1, 1]);
    assert.ok(p.gleich(420) > 3);
    assert.equal(p.z[0].spieler[0].maxLeben === 1234, wer === 0);
    assert.equal(p.z[1].spieler[0].maxLeben, p.z[0].spieler[0].maxLeben);
  }
});

test('Einstellungen ändern sich nur an dem Computer, an dem gedrückt wurde', () => {
  const da = lautstaerke();
  erlaubeEinstellungen(() => false);
  setzeLautstaerke(3);
  assert.equal(lautstaerke(), da);
  erlaubeEinstellungen(() => true);
  setzeLautstaerke(3);
  assert.equal(lautstaerke(), 3);
  erlaubeEinstellungen(null);

  // Beide rechnen den Druck von Spieler 2, aber nur bei Spieler 2 gilt er als selbst gedrückt
  const z = [run(11), neuesSpiel(1, 'start')], post = [[], []], gedrueckt = [0, 0], selbst = [0, 0];
  const l = [0, 1].map((nr) => ({ sende: (t) => post[1 - nr].push(t) }));
  const g = [0, 1].map((platz) => neuerGleichlauf({ z: z[platz], platz, leitung: l[platz] }));
  probe = (stand) => {
    const nr = z.indexOf(stand);
    if (stand.neu[1].rechts) gedrueckt[nr]++;
    if (g[nr].selbstGedrueckt(['rechts'])) selbst[nr]++;
  };
  for (let i = 0; i < 60; i++) for (const nr of [0, 1]) {
    while (post[nr].length) l[nr].beiText(post[nr].shift());
    g[nr].bild(TAKT * 1.01, () => ({ eingabe: { ...LEER, rechts: nr === 1 && i > 20 && i < 30 }, tastatur: false }));
  }
  probe = null;
  assert.deepEqual([gedrueckt, selbst], [[1, 1], [0, 1]]);
});

test('In gemeinsamen Menüs zählt nur die zuletzt bewegte Maus', () => {
  const z = run(3), mit = (x) => ({ ...LEER, zeiger: { x, y: 5 } }), wer = (e) => einZeiger(z, e).map((p) => !!p.zeiger);
  assert.deepEqual(wer([mit(1), mit(1)]), [true, false]);
  assert.deepEqual(wer([mit(1), mit(2)]), [false, true]);
  assert.deepEqual(wer([mit(1), mit(2)]), [false, true]);
  assert.deepEqual(wer([mit(9), mit(2)]), [true, false]);
});

test('Testverbindung: falscher Code, Beitritt, Nachrichten vor dem Zuhören und Ende', () => {
  const post = [], h = [];
  for (const nr of [0, 1]) h[nr] = neuerTestverbinder((n) => post.push([1 - nr, n]));
  const stelleZu = () => { while (post.length) { const [nr, n] = post.shift(); h[nr].empfange(n); } };
  const log = [], leitung = [], melde = (nr) => ({ code: (c) => log.push(c), verbunden: (l) => { leitung[nr] = l; }, fehler: (g) => log.push(g) });
  h[1].verbinder.trittBei('TEST', melde(1)); stelleZu();
  h[0].verbinder.erstelle(melde(0));
  h[1].verbinder.trittBei('FALSCH', melde(1)); stelleZu();
  h[1].verbinder.trittBei('TEST', melde(1)); stelleZu();
  assert.deepEqual(log, ['keinRaum', 'TEST', 'keinRaum']);
  leitung[0].sende('a'); leitung[0].sende('b'); stelleZu();
  leitung[1].beiText = (t) => log.push(t);
  assert.deepEqual(log.slice(3), ['a', 'b']);
  leitung[1].beiEnde = (gegangen) => log.push(gegangen);
  leitung[0].schliesse(); stelleZu();
  assert.deepEqual(log.slice(5), ['TEST', true, 'raumZu'], 'der Raum ist wieder offen, der andere weiß Bescheid');
  h[1].verbinder.trittBei('TEST', melde(1)); stelleZu();
  leitung[0].sende('c'); leitung[1].beiText = (t) => log.push(t); stelleZu();
  assert.equal(log.at(-1), 'c', 'und man kann wieder beitreten');
});

test('Raum: vor dem Start bleibt er für Spieler 1 offen, mitten im Run bleibt es bei verbunden', () => {
  const z = neuesSpiel(5, 'start');
  setzeSpiel(z);
  let melde, zu = 0;
  const leitung = () => ({ sende() {}, schliesse() { zu++; } });
  meldeVerbinderAn({ erstelle: (m) => { melde = m; m.code('ABCD'); }, trittBei: (code, m) => { melde = m; }, brichAb() {} });

  erstelleRaum();
  melde.verbunden(leitung());
  assert.equal(raumstand().zustand, 'verbunden');
  assert.ok(z.online);
  oeffneBeitritt(z); spielSchritt(z, [LEER, LEER]);
  assert.equal(z.spieler.length, 2);
  melde.code('ABCD');
  assert.deepEqual([z.online, z.beitritt, z.spieler.length], [null, false, 0], 'alle sitzen wieder in ihren Zellen');
  assert.deepEqual(raumstand(), { zustand: 'wartet', code: 'ABCD', grund: null });
  assert.equal(onlineStand(), null);

  const l = leitung();
  melde.verbunden(l);
  z.phase = 'laeuft';
  l.beiEnde(true);
  melde.code('ABCD');
  assert.equal(raumstand().zustand, 'verbunden');
  assert.ok(onlineStand().getrennt && onlineStand().gegangen);
  zu = 0;
  melde.verbunden(leitung());
  assert.equal(zu, 1, 'ein neuer Gast darf den laufenden Run nicht überschreiben');
  verlasseRaum();
  assert.equal(onlineStand(), null);

  z.phase = 'start';
  trittRaumBei('ABCD');
  melde.verbunden(leitung());
  melde.fehler('raumZu');
  assert.equal(raumstand().grund, 'raumZu');
  assert.equal(onlineStand(), null);
  verlasseRaum();
  beendeOnline();
});
