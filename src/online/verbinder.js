// Findet den anderen Computer über den Raumcode. Der Ablauf steht in LIESMICH.md.
//
// Nachrichten, bis die Leitung steht:
//   Spieler 1 -> { art: 'raum', voll, fassung }   sobald jemand auftaucht
//   Spieler 2 -> { art: 'bitte', fassung }        ich möchte mitspielen, mein Kanal ist schon da
//   Spieler 1 -> { art: 'los' }                   du bist drin, mein Kanal ist auch da
//   Spieler 1 -> { art: 'voll' }                  ein anderer war schneller
import { neuerCode } from './code.js';
import { vergleiche } from './fassung.js';
import { neueLeitung } from './leitung.js';

const APP = 'twinstick-koop';
const VERMITTLER = 8;                // so viele werden gleichzeitig benutzt, falls einige ausfallen
const NACHLAUF = 400;                // ms, damit die letzte Nachricht noch ankommt, bevor alles zugeht

// tritt, sockets  joinRoom und getRelaySockets aus Trystero
// fassung         siehe fassung.js
// suchzeit        so viele ms wird höchstens gesucht
// extra           zusätzliche Einstellungen für Trystero, nur für Tests
export function neuerVerbinder({ tritt, sockets, fassung, suchzeit = 30000, extra = {} }) {
  let raum = null;
  const imAbschied = new Map();      // Code -> Funktion, die den alten Raum sofort schließt

  const netzDa = () => Object.values(sockets()).some((s) => s.readyState === 1);

  function verlasse(r) {
    if (r.zu) return;
    r.zu = true;
    if (raum === r) raum = null;
    clearTimeout(r.frist);
    clearInterval(r.warten);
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

  // Die gemeinsame Hälfte von Erstellen und Beitreten. bei[art](daten, wer) sind die Antworten auf Nachrichten.
  function oeffne(code, melde, bei, beiAnkunft) {
    if (raum) verlasse(raum);
    imAbschied.get(code)?.();
    const r = { code, melde, zu: false, zimmer: null, partner: null, leitung: null, gescheitert: false, frist: 0, warten: 0 };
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
    post.onMessage((daten, { peerId }) => { if (!r.zu && daten && Object.hasOwn(bei, daten.art)) bei[daten.art](r, daten, peerId); });
    r.zimmer.onPeerJoin(({ peerId }) => { if (!r.zu) beiAnkunft?.(r, peerId); });
    r.zimmer.onPeerLeave(({ peerId }) => { if (peerId === r.partner) r.leitung?.abgerissen(); });
    r.zimmer.onError(({ code: fehler }) => {
      if (fehler === 'relay-failed') scheitere(r, 'keinNetz');
      if (fehler === 'peer-connect-failed') r.gescheitert = true;
    });
    return r;
  }

  function verbinde(r, wer, fertig, zuEnde) {
    const verbindung = r.zimmer.getPeers()[wer]?.connection;
    if (!verbindung) return;                    // schon wieder weg
    r.partner = wer;
    const leitung = neueLeitung(verbindung, {
      fertig,
      zuEnde(gegangen) {
        if (r.leitung !== leitung) return;
        r.partner = r.leitung = null;
        if (!r.zu) zuEnde(gegangen);
      },
    });
    r.leitung = leitung;
  }

  const beimErsteller = {
    bitte(r, daten, wer) {
      if (r.partner) { if (r.partner !== wer) r.sende({ art: 'voll' }, wer); return; }
      const grund = vergleiche(fassung, daten.fassung);
      if (grund) { scheitere(r, grund); return; }
      verbinde(r, wer, () => {
        r.sende({ art: 'los' }, wer);
        r.melde.verbunden(r.leitung);
      }, () => r.melde.code(r.code));           // wieder Platz
    },
  };

  const beimBeitretenden = {
    raum(r, daten, wer) {
      if (r.partner) return;
      if (daten.voll) { scheitere(r, 'voll'); return; }
      const grund = vergleiche(fassung, daten.fassung);
      const bitte = () => r.sende({ art: 'bitte', fassung }, wer);
      if (grund) { bitte(); scheitere(r, grund); return; }       // Der andere soll es auch erfahren
      verbinde(r, wer, bitte, (gegangen) => {
        if (r.steht) scheitere(r, gegangen ? 'raumZu' : 'abgebrochen');
      });
    },
    voll(r, daten, wer) { if (wer === r.partner && !r.steht) scheitere(r, 'voll'); },
    los(r, daten, wer) {
      if (wer !== r.partner || r.steht) return;
      r.steht = true;
      clearTimeout(r.frist);
      r.melde.verbunden(r.leitung);
    },
  };

  return {
    erstelle(melde) {
      const r = oeffne(neuerCode(), melde, beimErsteller, (r, wer) => r.sende({ art: 'raum', voll: !!r.partner, fassung }, wer));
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
      const r = oeffne(code.toUpperCase(), melde, beimBeitretenden);
      if (r.zu) return;
      r.frist = setTimeout(() => scheitere(r, !netzDa() ? 'keinNetz' : r.gescheitert || r.partner ? 'keineVerbindung' : 'keinRaum'), suchzeit);
    },
    brichAb() {
      if (!raum) return;
      const r = raum;
      verlasse(r);                              // zuerst, dann meldet das Ende der Leitung nichts mehr
      r.leitung?.schliesse();
    },
  };
}
