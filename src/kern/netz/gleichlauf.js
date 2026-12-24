// Lässt dasselbe Spiel auf zwei Computern im Gleichschritt laufen.
//
// Verschickt werden nur die Eingaben. Ein Schritt wird erst gerechnet, wenn die Eingaben von beiden da sind,
// darum kommt auf beiden Computern dasselbe heraus. Eine Eingabe gilt erst ein paar Schritte später
// (verzoegerung), damit sie rechtzeitig beim anderen ist. Fehlt sie trotzdem, steht das Spiel solange.
//
// Fehlt ein Spieler im Run (z.abwesend), wartet niemand auf ihn: Er schaut nur zu und holt auf, wenn er zurückliegt.
//
// Hier gibt es kein Internet und keine Uhr: Die Leitung kommt von außen, die Zeit über bild(sekunden, lies).
//
// Nachrichten, alle als JSON-Liste:
//   ['e', nr, eingabe, tastatur]        Eingabe für Schritt nr
//   ['s', runde, nr, teil, teile, text] ganzer Spielstand nach Schritt nr, in Stücken
//   ['p', runde, nr, summe]             Prüfsumme nach Schritt nr, an den, dessen Stand gilt. Das ist Platz 0, oder wer allein spielt
//   ['r', reserve]                      wie knapp die Eingaben des anderen zuletzt ankamen, in Schritten
//   ['v', verzoegerung]                 neue Verzögerung für beide, bestimmt Platz 0
import { TAKT } from '../werte.js';
import { spielSchritt } from '../spiel.js';
import { LEER } from '../eingabe/format.js';
import { entpacke, packe } from './paket.js';
import { alsText, pruefsumme, uebernimm } from './spielstand.js';

export const PRUEFE_ALLE = 60;        // Schritte zwischen zwei Prüfsummen
export const KLEINSTE = 2, GROESSTE = 18;      // Verzögerung in Schritten: 0,03 bis 0,3 Sekunden
const ANFANG = 6;
const FENSTER = 60;                   // so viele Schritte lang wird die Reserve gemessen
const RUHE = 8;                       // so viele Fenster muss es gut laufen, bevor die Verzögerung kleiner wird
const AUSSETZER = 30;                 // steht das Spiel länger, war es keine langsame Leitung
const STUECK = 16000;                 // Zeichen pro Nachricht, größere schafft nicht jede Verbindung
const ZURUECK = 12, AUFHOLEN = 8;     // Liegt ein Zuschauer mehr als so viele Schritte zurück, rechnet er pro Bild mehrere
const MERKE = 600;                    // so viele alte Eingaben bleiben für das Angleichen liegen

// z         der Spielstand, wird hier verändert
// platz     0 oder 1: welcher Spieler an diesem Computer sitzt
// leitung   siehe sitzung.js
// geber     true: Mit meinem Spielstand geht es los. Genau einer von beiden ist geber
export function neuerGleichlauf({ z, platz, leitung, geber = platz === 0 }) {
  const eigene = new Map(), fremde = new Map(), summen = new Map(), fremdeSummen = new Map();
  let schritt = 0, weitester = 0, bereit = false, runde = 0, stuecke = [];
  let eigeneBis = 0, fremdeBis = 0, verzoegerung = ANFANG;
  let rest = 0, tempo = 1, stehtSeit = 0;
  let fenster = 0, knappste = Infinity, meineReserve = null, fremdeReserve = null, guteFenster = 0, kleinsterRest = Infinity, warteAb = 2;
  let angeglichen = 0, fremdeTastatur = false, eigenerSchritt = false;

  const sende = (...nachricht) => leitung.sende(JSON.stringify(nachricht));

  // Auf beiden Computern gleich, weil es aus dem Spielstand kommt
  const fehlt = (p) => z.abwesend?.platz === p;
  const gilt = () => (z.abwesend ? !fehlt(platz) : platz === 0);
  const eingabeVon = (p, liste, nr) => (fehlt(p) ? null : entpacke(liste.get(nr) ?? packe(LEER)));

  function schickeStand() {
    const text = alsText(z), teile = Math.ceil(text.length / STUECK);
    runde++;
    for (let i = 0; i < teile; i++) sende('s', runde, schritt, i, teile, text.slice(i * STUECK, (i + 1) * STUECK));
    // Auch der Absender liest den Text wieder ein, damit beide wirklich vom selben Stand weiterrechnen.
    uebernimm(z, text);
    summen.clear(); fremdeSummen.clear();
  }

  function nimmStand(nr, text) {
    const ziel = bereit ? schritt : nr;
    uebernimm(z, text);
    schritt = nr;
    if (!bereit) { eigeneBis = fremdeBis = weitester = nr; bereit = true; return; }
    angeglichen++;
    // War dieser Computer schon weiter, rechnet er die Schritte noch einmal mit denselben Eingaben.
    while (schritt < ziel) rechne();
  }

  function vergleiche(nr) {
    if (!summen.has(nr) || !fremdeSummen.has(nr)) return;
    const gleich = summen.get(nr) === fremdeSummen.get(nr);
    summen.delete(nr); fremdeSummen.delete(nr);
    if (gleich) return;
    angeglichen++;
    schickeStand();
  }

  function rechne() {
    const nr = schritt + 1, eingaben = [];
    eingaben[platz] = eingabeVon(platz, eigene, nr);
    eingaben[1 - platz] = eingabeVon(1 - platz, fremde, nr);
    schritt = nr;
    eigenerSchritt = nr > weitester;             // beim zweiten Rechnen keine Einstellungen noch einmal ändern
    spielSchritt(z, eingaben);
    eigenerSchritt = false;
    weitester = Math.max(weitester, nr);
    eigene.delete(nr - MERKE); fremde.delete(nr - MERKE);
    if (nr % PRUEFE_ALLE) return;
    if (!gilt()) { sende('p', runde, nr, pruefsumme(z)); return; }
    summen.set(nr, pruefsumme(z));
    vergleiche(nr);
  }

  // Die gelesene Eingabe gilt für alle Schritte, für die noch nichts verschickt ist: meistens genau einer,
  // nach einer größeren Verzögerung mehrere, nach einer kleineren keiner.
  function lieferEingabe(lies) {
    if (eigeneBis >= schritt + 1 + verzoegerung) return;
    const { eingabe, tastatur } = lies(), paket = packe(eingabe);
    while (eigeneBis < schritt + 1 + verzoegerung) {
      eigene.set(++eigeneBis, paket);
      sende('e', eigeneBis, paket, tastatur ? 1 : 0);
    }
  }

  // Hat der andere mehr Reserve, ist dieser Computer etwas voraus und läuft kurz eine Spur langsamer.
  function gleicheTempoAn() {
    const voraus = (fremdeReserve - meineReserve) / 2;
    tempo = voraus > 0.5 ? 1 - Math.min(3, voraus * 0.6) / FENSTER : 1;
  }

  function bestimmeVerzoegerung() {
    if (warteAb > 0) { warteAb--; return; }      // nach einer Änderung erst neu messen
    const reserve = (meineReserve + fremdeReserve) / 2;
    let neu = verzoegerung;
    if (reserve < 0.5) neu += reserve < -1 ? 2 : 1;
    else {
      kleinsterRest = Math.min(kleinsterRest, reserve);
      if (++guteFenster < RUHE) return;
      if (kleinsterRest >= 2) neu -= Math.floor(kleinsterRest - 1);
    }
    guteFenster = 0; kleinsterRest = Infinity;
    neu = Math.max(KLEINSTE, Math.min(GROESSTE, neu));
    if (neu === verzoegerung) return;
    verzoegerung = neu; warteAb = 2;
    sende('v', neu);
  }

  function miss(reserve) {
    if (z.abwesend) { fenster = 0; knappste = Infinity; tempo = 1; return; }
    knappste = Math.min(knappste, reserve);
    if (++fenster < FENSTER) return;
    if (knappste > -AUSSETZER) {
      meineReserve = knappste;
      sende('r', knappste);
      if (fremdeReserve !== null) {
        gleicheTempoAn();
        if (platz === 0) bestimmeVerzoegerung();
      }
    }
    fenster = 0; knappste = Infinity;
  }

  const empfange = {
    e(nr, paket, tastatur) { fremde.set(nr, paket); fremdeBis = nr; fremdeTastatur = !!tastatur; },
    s(neueRunde, nr, teil, teile, text) {
      if (teil === 0) stuecke = [];
      stuecke.push(text);
      if (teil < teile - 1) return;
      runde = neueRunde;
      nimmStand(nr, stuecke.join(''));
      stuecke = [];
    },
    p(alteRunde, nr, wert) { if (alteRunde === runde) { fremdeSummen.set(nr, wert); vergleiche(nr); } },
    r(reserve) { fremdeReserve = reserve; },
    v(neu) { verzoegerung = neu; },
  };
  leitung.beiText = (text) => {
    const [art, ...daten] = JSON.parse(text);
    empfange[art]?.(...daten);
  };

  if (geber) { schickeStand(); bereit = true; }

  return {
    // Einmal pro Bild. lies() gibt { eingabe, tastatur } von diesem Computer.
    // Zurück kommt, wie weit das Bild zwischen zwei Schritten ist (0 bis 1).
    bild(sekunden, lies) {
      if (!bereit) { stehtSeit += sekunden; return 0; }
      rest += Math.min(0.1, sekunden) * tempo;
      if (fehlt(platz)) rest += Math.max(0, Math.min(AUFHOLEN, fremdeBis - schritt - ZURUECK)) * TAKT;
      while (rest >= TAKT) {
        lieferEingabe(lies);
        if (!fremde.has(schritt + 1) && !fehlt(1 - platz)) {          // warten, und danach nichts im Zeitraffer nachholen
          stehtSeit += sekunden;
          knappste = Math.min(knappste, -Math.ceil(stehtSeit / TAKT));
          rest = TAKT;
          return 1;
        }
        stehtSeit = 0;
        rechne();
        miss(fremdeBis - schritt);
        rest -= TAKT;
      }
      return rest / TAKT;
    },
    // Hat der Spieler an diesem Computer im gerade gerechneten Schritt eine dieser Tasten neu gedrückt?
    selbstGedrueckt: (tasten) => eigenerSchritt && tasten.some((t) => z.neu[platz][t]),
    stand: () => ({ bereit, schritt, verzoegerung, wartet: stehtSeit, angeglichen, fremdeTastatur }),
  };
}
