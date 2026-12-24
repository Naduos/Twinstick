// Testverbindung ohne Internet: zwei Spiele nebeneinander in einem Fenster, als wären es zwei Computer.
//   dist/index.html#onlinetest   beide verbinden sich von selbst
//   dist/index.html#raumtest     beide warten auf das Menü: Raum erstellen und mit dem Code TEST beitreten
// Unten lässt sich einstellen, wie langsam und wie ungleichmäßig die Leitung ist. Man kann sie auch trennen und wieder
// verbinden, dann finden sich beide von selbst wieder.
// Mit zwei Controllern bekommt jede Hälfte einen. Tastatur und ein einzelner Controller gehören der Hälfte,
// die zuletzt angeklickt wurde.
import { waehleController } from '../eingabe/controller.js';
import { schreibe, lies, speichereUnter } from '../speicher.js';
import { erstelleRaum, meldeVerbinderAn, raumstand, trittRaumBei } from './raum.js';
import { abbruchStand } from './abbruch.js';
import { platzBei, wirdGast } from './lage.js';
import { onlineStand } from './sitzung.js';

export const TESTCODE = 'TEST';

// Eine Hälfte. schicke(nachricht) geht an die andere, zurück kommt die Funktion für deren Nachrichten.
export function neuerTestverbinder(schicke) {
  let offen = null, sucht = null, leitung = null, melde = null;      // melde: von wem die Leitung ist
  let lage = null, bleibt = false;                                   // siehe bleibe in raum.js

  function neueLeitung() {
    const davor = [];
    let beiText = null;
    leitung = {
      sende: (text) => schicke({ art: 'text', text }),
      get beiText() { return beiText; },
      set beiText(fn) { beiText = fn; while (davor.length) fn(davor.shift()); },
      beiEnde: null,
      schliesse() {
        if (leitung !== this) return;
        leitung = null;
        schicke({ art: 'ende', gegangen: true });
        wiederOffen();
      },
      kommt(text) { if (beiText) beiText(text); else davor.push(text); },
    };
    return leitung;
  }

  // Wer den Raum erstellt hat, wartet danach wieder mit demselben Code.
  function wiederOffen() {
    if (!melde?.erstellt) return;
    offen = melde.an;
    offen.code(TESTCODE);
  }

  const empfange = {
    beitritt({ code }) {
      if (!offen || code !== TESTCODE) { schicke({ art: 'keinRaum' }); return; }
      melde = { an: offen, erstellt: true };
      offen = null;
      bleibt = false;
      schicke({ art: 'angenommen', lage: lage?.() ?? null });
      melde.an.verbunden(neueLeitung(), { gast: false });
    },
    // Zwei, die denselben Raum offen halten, sagen sich, was los ist
    lage({ lage: andere }) {
      if (!bleibt || !wirdGast(lage(), andere)) return;
      sucht = offen;
      schicke({ art: 'beitritt', code: TESTCODE });
    },
    angenommen({ lage: andere }) {
      if (!sucht) { schicke({ art: 'ende', gegangen: true }); return; }
      melde = { an: sucht, erstellt: false };
      sucht = offen = null;
      bleibt = false;
      melde.an.verbunden(neueLeitung(), { gast: true, platz: platzBei(andere) });
    },
    keinRaum() { const wer = sucht; sucht = null; if (!bleibt) wer?.fehler('keinRaum'); },
    text({ text }) { leitung?.kommt(text); },
    ende({ gegangen }) {
      const alt = leitung;
      leitung = null;
      if (!alt) return;
      alt.beiEnde?.(gegangen);
      if (bleibt) return;
      if (melde && !melde.erstellt) melde.an.fehler(gegangen ? 'raumZu' : 'abgebrochen');
      wiederOffen();
    },
  };
  return {
    verbinder: {
      erstelle(melde) { offen = melde; melde.code(TESTCODE); schicke({ art: 'offen' }); },
      trittBei(code, melde) { sucht = melde; schicke({ art: 'beitritt', code }); },
      brichAb() { offen = sucht = melde = lage = null; bleibt = false; leitung?.schliesse(); },
      bleibe(neueLage) {
        lage = neueLage;
        bleibt = true;
        offen = melde?.an ?? offen;
        melde = null;
        leitung?.schliesse();
      },
    },
    gruesse() { if (bleibt) schicke({ art: 'lage', lage: lage() }); },       // immer wieder aufrufen
    empfange: (nachricht) => empfange[nachricht.art]?.(nachricht),
  };
}

// Läuft in jeder der beiden Hälften. nr ist 0 oder 1.
export function starteTesthaelfte(z, nr, vonSelbst) {
  speichereUnter(`onlinetest${nr + 1}`);
  if (nr === 1 && lies('lautstaerke') === null) schreibe('lautstaerke', 0);      // sonst hört man alles doppelt
  let dran = nr === 0;
  waehleController((pads) => (pads.length > 1 ? pads.slice(nr, nr + 1) : dran ? pads : []));

  const { verbinder, empfange, gruesse } = neuerTestverbinder((nachricht) => parent.postMessage({ nr, nachricht }, '*'));
  meldeVerbinderAn(verbinder);
  addEventListener('message', ({ source, data }) => {
    if (source !== parent) return;
    if (data.dran !== undefined) { dran = data.dran === nr; return; }
    if (data.nachricht.art === 'offen') { if (vonSelbst) trittRaumBei(TESTCODE); return; }
    if (data.nachricht.art === 'stoerung') { for (const s of z.spieler) s.x += 40; return; }
    empfange(data.nachricht);
  });
  addEventListener('pointerdown', () => parent.postMessage({ nr, dran: true }, '*'));
  setInterval(() => parent.postMessage({ nr, stand: abbruchStand() ?? onlineStand() ?? raumstand() }, '*'), 250);
  setInterval(gruesse, 1000);
  parent.postMessage({ nr, da: true }, '*');
  if (vonSelbst && nr === 0) erstelleRaum();
}

const beschreibeAbbruch = (s) => ({
  steht: `steht seit ${Math.floor(s.seit)} s${s.getrennt ? ', Leitung weg' : ''}${s.darfAllein ? ', darf allein weiter' : ''}`,
  countdown: `weiter in ${Math.ceil(s.countdown)}`,
  allein: `spielt allein${s.andererDa ? ', der andere schaut zu' : ''}`,
  zuschauer: `schaut zu${s.steigtEin ? ', steigt im nächsten Level ein' : ''}`,
}[s.zustand]);

const beschreibe = (s) => {
  if (!s) return 'lädt';
  if (s.seit !== undefined) return beschreibeAbbruch(s);
  if (s.zustand) return { aus: 'nicht verbunden', sucht: 'sucht', wartet: `Raum offen, Code ${s.code}`, verbunden: 'verbunden', fehler: `Fehler: ${s.grund}` }[s.zustand];
  if (!s.bereit) return 'holt den Spielstand';
  if (s.wartet > 0.25) return 'wartet auf den anderen';
  return `läuft, Verzögerung ${Math.round((s.verzoegerung * 1000) / 60)} ms, angeglichen: ${s.angeglichen}`;
};

// Die äußere Seite: zwei Hälften und dazwischen die Leitung.
export function starteTestseite(art) {
  document.body.innerHTML = `
    <style>
      #haelften { display: flex; gap: 6px; height: calc(100% - 92px); }
      #haelften iframe { flex: 1; min-width: 0; border: 2px solid #1c2530; }
      #haelften iframe.dran { border-color: #3fd8ff; }
      #regler { display: flex; flex-wrap: wrap; gap: 6px 24px; align-items: center; padding: 8px 14px; font-size: 14px; }
      #regler label { display: flex; gap: 8px; align-items: center; }
    </style>
    <div id="haelften"></div>
    <div id="regler">
      <label>Laufzeit <input id="laufzeit" type="range" min="0" max="250" value="30"> <span></span></label>
      <label>Schwankung <input id="schwankung" type="range" min="0" max="150" value="5"> <span></span></label>
      <button id="stoerung">Spielstand rechts verfälschen</button>
      <button id="trennen">Leitung trennen</button>
      <span id="stand0"></span><span id="stand1"></span>
    </div>`;
  const el = (id) => document.getElementById(id);
  const wert = (id) => Number(el(id).value);
  const zeige = () => { for (const id of ['laufzeit', 'schwankung']) el(id).nextElementSibling.textContent = `${wert(id)} ms`; };
  for (const id of ['laufzeit', 'schwankung']) el(id).addEventListener('input', zeige);
  zeige();

  const haelften = [0, 1].map((nr) => {
    const rahmen = document.createElement('iframe');
    rahmen.allow = 'gamepad *; autoplay *; fullscreen *';
    rahmen.src = `${location.href.split('#')[0]}#${art}${nr + 1}`;
    rahmen.classList.toggle('dran', nr === 0);
    return { rahmen, da: false, davor: [], unterwegs: [], frueh: 0 };
  });
  const gib = (nr, daten) => haelften[nr].rahmen.contentWindow.postMessage(daten, '*');

  let getrennt = false;

  // Jede Nachricht kommt später an, aber nie vor einer früheren.
  function leite(nach, nachricht) {
    const h = haelften[nach];
    if (getrennt) return;
    if (!h.da) { h.davor.push(nachricht); return; }
    const jetzt = performance.now();
    h.frueh = Math.max(h.frueh, jetzt + wert('laufzeit') + Math.random() * wert('schwankung'));
    h.unterwegs.push(nachricht);
    setTimeout(() => gib(nach, { nachricht: h.unterwegs.shift() }), h.frueh - jetzt);      // Wecker klingeln nicht immer der Reihe nach
  }

  addEventListener('message', ({ source, data }) => {
    const nr = haelften.findIndex((h) => h.rahmen.contentWindow === source);
    if (nr < 0) return;
    if (data.nachricht) leite(1 - nr, data.nachricht);
    if (data.stand) el(`stand${nr}`).textContent = `${nr ? 'Rechts' : 'Links'}: ${beschreibe(data.stand)}`;
    if (data.dran) {
      haelften.forEach((h, i) => { h.rahmen.classList.toggle('dran', i === nr); gib(i, { dran: nr }); });
    }
    if (data.da) {
      haelften[nr].da = true;
      for (const n of haelften[nr].davor.splice(0)) leite(nr, n);
    }
  });
  el('trennen').addEventListener('click', () => {
    getrennt = !getrennt;
    el('trennen').textContent = getrennt ? 'Leitung verbinden' : 'Leitung trennen';
    if (getrennt) for (const nr of [0, 1]) gib(nr, { nachricht: { art: 'ende', gegangen: false } });
  });
  el('stoerung').addEventListener('click', () => gib(1, { nachricht: { art: 'stoerung' } }));
  el('haelften').append(...haelften.map((h) => h.rahmen));
}
