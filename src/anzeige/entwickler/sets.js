// Fertige Ausrüstungen. Die Kurzform: h, s, m und l stehen für die Seltenheiten von häufig bis legendär.
import { leereAusruestung, pruefeAusruestung } from '../../kern/entwickler.js';
import { alleVerbesserungen } from '../../kern/verbesserungen.js';

const STUFEN = { h: 'haeufig', s: 'selten', m: 'meisterlich', l: 'legendaer' };
const teil = (text) => { const [sorte, kurz] = text.split(' '); return { sorte, seltenheit: STUFEN[kurz] }; };
const tool = (text, ...erweiterungen) => ({ ...teil(text), erweiterungen: erweiterungen.map(teil) });
const waffe = (plaetze, ...erweiterungen) => ({ ...tool('standardwaffe h', ...erweiterungen), plaetze });

export const SETS = [
  { name: 'Nur Standardwaffe', ausruestung: leereAusruestung },
  { name: 'Wie nach Level 3', ausruestung: () => ({
    slots: {
      standardwaffe: waffe(3, 'mehrSchaden s', 'schnellfeuer h', 'doppelschuss h'),
      schulterL: tool('raketenwerfer h', 'mehrSchaden h', 'groesse h'),
      schulterR: tool('schildgenerator s', 'langzeit h', 'schnellfeuer h'),
      ruecken: tool('panzerung h', 'verstaerkung h'),
    },
    karten: [],
  }) },
  { name: 'Wie nach Level 6', ausruestung: () => ({
    slots: {
      standardwaffe: waffe(4, 'mehrSchaden m', 'schnellfeuer s', 'doppelschuss s', 'brennen s'),
      schulterL: tool('raketenwerfer s', 'mehrSchaden s', 'groesse s', 'splitter h'),
      schulterR: tool('schildgenerator m', 'langzeit s', 'schnellfeuer s', 'verstaerkung s'),
      ruecken: tool('panzerung s', 'verstaerkung s', 'verstaerkung h'),
    },
    karten: ['speedboost'],
  }) },
  { name: 'Wie nach Level 9', ausruestung: () => ({
    slots: {
      standardwaffe: waffe(5, 'mehrSchaden l', 'schnellfeuer m', 'doppelschuss m', 'streuschuss s', 'brennen m'),
      schulterL: tool('raketenwerfer m', 'mehrSchaden m', 'groesse m', 'splitter s', 'doppelschuss s'),
      schulterR: tool('schildgenerator l', 'langzeit m', 'schnellfeuer m', 'verstaerkung m', 'langzeit s'),
      ruecken: tool('panzerung m', 'verstaerkung m', 'verstaerkung m', 'verstaerkung s'),
    },
    karten: ['speedboost', 'notfallkern'],
  }) },
  { name: 'Alles legendär', ausruestung: () => ({
    slots: {
      standardwaffe: waffe(5, 'mehrSchaden l', 'schnellfeuer l', 'doppelschuss l', 'streuschuss l', 'brennen l'),
      schulterL: tool('raketenwerfer l', 'mehrSchaden l', 'groesse l', 'splitter l', 'doppelschuss l', 'schnellfeuer l'),
      schulterR: tool('schildgenerator l', 'langzeit l', 'langzeit l', 'schnellfeuer l', 'verstaerkung l', 'verstaerkung l'),
      ruecken: tool('panzerung l', 'verstaerkung l', 'verstaerkung l', 'verstaerkung l', 'verstaerkung l', 'verstaerkung l'),
    },
    karten: alleVerbesserungen(),
  }) },
];

export const gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export const setVon = (i) => pruefeAusruestung(SETS[i].ausruestung());
export const welchesSet = (a) => SETS.findIndex((_, i) => gleich(setVon(i), a));       // -1: selbst zusammengestellt
