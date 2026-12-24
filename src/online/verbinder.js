// Findet den anderen Computer über den Raumcode. Der Ablauf steht in LIESMICH.md.
//
// Nachrichten, bis die Leitung steht:
//   Gastgeber -> { art: 'raum', voll, fassung, lage }   sobald jemand auftaucht
//   Gast      -> { art: 'bitte', fassung, nr }          ich möchte mitspielen, mein Kanal mit dieser Nummer ist schon da
//   Gastgeber -> { art: 'los' }                         du bist drin, mein Kanal ist auch da
//   Gastgeber -> { art: 'voll' }                        ein anderer war schneller
//
// Was ein Raum gerade tut, steht in r.art:
//   'offen'   ich bin Gastgeber. Am Anfang ist das immer Spieler 1
//   'sucht'   ich bin Gast
//   'bleibt'  mitten im Run ist die Leitung weg. Beide halten den Raum mit demselben Code offen, dafür sagt lage() vom
//             Kern { platz, allein }: welcher Spieler hier sitzt und ob er schon allein weiterspielt. Wer wessen Gast wird,
//             entscheidet wirdGast. Ein neues Fenster kommt einfach mit 'sucht' dazu. Danach sind beide wieder 'offen' und 'sucht'
import { neuerCode } from './code.js';
import { vergleiche } from './fassung.js';
import { neueLeitung } from './leitung.js';

const APP = 'twinstick-koop';
const VERMITTLER = 8;                // so viele werden gleichzeitig benutzt, falls einige ausfallen
const STILL_AB = 1500;               // ms ohne Nachricht, ab dann ist der Mitspieler vielleicht schon weg
const GRUSS_ALLE = 3000;             // ms, so oft melden sich zwei, die sich wieder suchen
const VERSUCH = 10000;               // ms, dann gilt ein Versuch, die Leitung neu aufzubauen, als gescheitert
const NACHLAUF = 400;                // ms, damit die letzte Nachricht noch ankommt, bevor alles zugeht

// tritt, sockets  joinRoom und getRelaySockets aus Trystero
// fassung         siehe fassung.js
// suchzeit        so viele ms wird höchstens gesucht
// ruhe            siehe STILL_AB, gruss siehe GRUSS_ALLE, kürzer für Tests
// extra           zusätzliche Einstellungen für Trystero, nur für Tests
// Jede Leitung bekommt eine neue Nummer, eine alte ist auf derselben Verbindung vielleicht noch nicht ganz zu.
const neueNummer = () => 100 + crypto.getRandomValues(new Uint16Array(1))[0] % 900;

export function neuerVerbinder({ tritt, sockets, fassung, suchzeit = 30000, ruhe = STILL_AB, gruss = GRUSS_ALLE, extra = {} }) {
  let raum = null;
  const imAbschied = new Map();      // Code -> Funktion, die den alten Raum sofort schließt

  const netzDa = () => Object.values(sockets()).some((s) => s.readyState === 1);

  function verlasse(r) {
    if (r.zu) return;
    r.zu = true;
    if (raum === r) raum = null;
    clearTimeout(r.frist);
    clearInterval(r.warten);
    clearInterval(r.gruesse);
    clearTimeout(r.versuch);
    const schluss = () => {
      clearTimeout(wecker);
      if (imAbschied.get(r.code) === schluss) imAbschied.delete(r.code);
      r.zimmer?.leave().catch(() => {});
    };
    const wecker = setTimeout(schluss, NACHLAUF);
    imAbschied.set(r.code, schluss);
  }

  function scheitere(r, grund) {
    if (r.zu) return;
    verlasse(r);
    r.melde.fehler(grund);
  }

  // Die gemeinsame Hälfte von Erstellen und Beitreten.
  function oeffne(code, melde, art) {
    if (raum) verlasse(raum);
    imAbschied.get(code)?.();
    const r = {
      code, melde, art, zu: false, zimmer: null, lage: null, partner: null, leitung: null, steht: false,
      platz: 1, gescheitert: false, belegt: false, frist: 0, warten: 0, gruesse: 0, versuch: 0,
    };
    raum = r;
    if (globalThis.navigator?.onLine === false) { scheitere(r, 'keinNetz'); return r; }
    try {
      r.zimmer = tritt({ appId: APP, identity: 'none', ...extra, relayConfig: { redundancy: VERMITTLER, warnOnRelayFailure: false, ...extra.relayConfig } }, code);
    } catch {
      scheitere(r, 'keineVerbindung');          // Dieser Browser kann keine direkten Verbindungen
      return r;
    }
    const post = r.zimmer.makeAction('hallo');
    r.sende = (daten, wer) => post.send(daten, { target: wer }).catch(() => {});
    post.onMessage((daten, { peerId }) => { if (!r.zu && daten && Object.hasOwn(empfange, daten.art)) empfange[daten.art](r, daten, peerId); });
    r.zimmer.onPeerJoin(({ peerId }) => { begruesse(r, peerId); });
    r.zimmer.onPeerLeave(({ peerId }) => { if (peerId === r.partner) r.leitung?.abgerissen(); });
    r.zimmer.onError(({ code: fehler }) => {
      if (fehler === 'relay-failed' && !r.lage) scheitere(r, 'keinNetz');       // mitten im Run weiter warten
      if (fehler === 'peer-connect-failed') r.gescheitert = true;
    });
    return r;
  }

  // Sagt einem Neuen, was hier los ist. Kommt vom Mitspieler gerade nichts, hat er vielleicht sein Fenster geschlossen
  // und steht selbst wieder vor der Tür. Dann erst abwarten, ob seine alte Leitung zu Ende geht.
  function begruesse(r, wer) {
    if (r.zu || r.art === 'sucht' || r.partner === wer || !r.zimmer.getPeers()[wer]) return;
    const still = !!r.leitung && r.leitung.still() > ruhe;
    r.sende({ art: 'raum', voll: !!r.partner, still, fassung, lage: r.lage?.() ?? null }, wer);
    if (still) setTimeout(() => begruesse(r, wer), ruhe / 3);
  }

  const begruesseAlle = (r) => { for (const wer of Object.keys(r.zimmer.getPeers())) begruesse(r, wer); };

  // Zwei halten denselben Raum offen: Wer noch wartet, kommt zu dem, der schon allein spielt, sonst Spieler 2 zu Spieler 1.
  // Spielen beide allein, behält jeder seinen Run.
  function wirdGast(meine, andere) {
    if (!andere || meine.allein || meine.platz === andere.platz) return false;
    return andere.allein || meine.platz === 1;
  }

  // zuEnde(gegangen, stand) kommt, wenn die Leitung weg ist, stand sagt, ob sie schon stand.
  // Hat der Kern dabei bleibe(...) gerufen, bleibt der Raum einfach offen.
  function verbinde(r, wer, nr, fertig, zuEnde) {
    const verbindung = r.zimmer.getPeers()[wer]?.connection;
    if (!verbindung) return;                    // schon wieder weg
    r.partner = wer;
    const leitung = neueLeitung(verbindung, nr, {
      fertig,
      zuEnde(gegangen) {
        if (r.leitung !== leitung) return;
        const stand = r.steht;
        clearTimeout(r.versuch);
        r.partner = r.leitung = null;
        r.steht = false;
        if (r.zu) return;
        if (r.art === 'bleibt') begruesseAlle(r);
        else zuEnde(gegangen, stand);
      },
    });
    r.leitung = leitung;
  }

  function steht(r, art, wer) {
    r.art = art;
    r.steht = true;
    clearTimeout(r.frist);
    clearTimeout(r.versuch);
    clearInterval(r.gruesse);
    r.melde.verbunden(r.leitung, wer);
  }

  const empfange = {
    raum(r, daten, wer) {
      if (r.steht && r.partner === wer) r.leitung.abgerissen();   // Er sucht mich schon wieder, also ist die Leitung weg
      if (r.zu || r.partner || r.art === 'offen') return;
      const zurueck = r.art === 'bleibt';
      if (zurueck && (daten.voll || !wirdGast(r.lage(), daten.lage))) return;
      if (daten.voll) {
        if (daten.still) r.belegt = true;       // vielleicht wird gleich etwas frei
        else scheitere(r, 'voll');
        return;
      }
      const grund = vergleiche(fassung, daten.fassung);
      if (grund) {
        r.sende({ art: 'bitte', fassung }, wer);                 // Der andere soll es auch erfahren
        if (!zurueck) scheitere(r, grund);
        return;
      }
      const nr = neueNummer(), platz = daten.lage ? 1 - daten.lage.platz : 1;
      r.platz = platz;
      verbinde(r, wer, nr, () => r.sende({ art: 'bitte', fassung, nr }, wer), (gegangen, stand) => {
        if (stand) scheitere(r, gegangen ? 'raumZu' : 'abgebrochen');
      });
      const { leitung } = r;
      if (zurueck && leitung) r.versuch = setTimeout(() => leitung.abgerissen(), VERSUCH);
    },
    bitte(r, daten, wer) {
      if (r.art === 'sucht') return;
      if (r.partner && r.partner !== wer) { r.sende({ art: 'voll' }, wer); return; }
      const grund = vergleiche(fassung, daten.fassung);
      if (grund) { if (r.art === 'offen' && !r.partner) scheitere(r, grund); return; }       // mitten im Run weiter warten
      r.leitung?.abgerissen();                  // Er hat schon gemerkt, dass die alte Leitung weg ist, ich noch nicht
      if (r.zu) return;
      verbinde(r, wer, daten.nr, () => {
        r.sende({ art: 'los' }, wer);
        steht(r, 'offen', { gast: false });
      }, () => r.melde.code(r.code));           // wieder Platz
    },
    voll(r, daten, wer) {
      if (wer !== r.partner || r.steht) return;
      if (r.art === 'sucht') scheitere(r, 'voll');
      else r.leitung.abgerissen();
    },
    los(r, daten, wer) {
      if (wer !== r.partner || r.steht || r.art === 'offen') return;
      steht(r, 'sucht', { gast: true, platz: r.platz });
    },
  };

  return {
    erstelle(melde) {
      const r = oeffne(neuerCode(), melde, 'offen');
      if (r.zu) return;
      const offen = () => {
        if (!netzDa()) return;
        clearInterval(r.warten);
        clearTimeout(r.frist);
        melde.code(r.code);
      };
      r.warten = setInterval(offen, 100);
      r.frist = setTimeout(() => scheitere(r, 'keinNetz'), suchzeit);
    },
    trittBei(code, melde) {
      const r = oeffne(code.toUpperCase(), melde, 'sucht');
      if (r.zu) return;
      r.frist = setTimeout(() => scheitere(r, r.belegt ? 'voll' : !netzDa() ? 'keinNetz' : r.gescheitert || r.partner ? 'keineVerbindung' : 'keinRaum'), suchzeit);
    },
    // Mitten im Run ist die Leitung weg, oder einer spielt allein weiter: Der Raum bleibt mit demselben Code offen, und
    // die beiden suchen sich wieder. Steht noch eine Leitung, geht sie zu. Noch einmal rufen, wenn sich die lage() ändert.
    bleibe(lage) {
      const r = raum;
      if (!r) return;
      r.lage = lage;
      r.art = 'bleibt';
      r.leitung?.schliesse();
      clearInterval(r.gruesse);
      r.gruesse = setInterval(() => begruesseAlle(r), gruss);
      begruesseAlle(r);
    },
    // Das Fenster geht zu. Der andere soll es sofort merken und nicht erst, wenn lange nichts mehr kommt.
    fensterZu() {
      if (!raum?.leitung) return;
      const verbindung = raum.zimmer.getPeers()[raum.partner]?.connection;
      raum.leitung.schliesse();
      verbindung?.close?.();
    },
    brichAb() {
      if (!raum) return;
      const r = raum;
      verlasse(r);                              // zuerst, dann meldet das Ende der Leitung nichts mehr
      r.leitung?.schliesse();
    },
  };
}
