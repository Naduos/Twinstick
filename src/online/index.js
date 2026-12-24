// Echte Verbindung zwischen zwei Computern. Das Menü dazu gehört zu "anzeige" und redet nur mit src/kern/netz/raum.js.
import { getRelaySockets, joinRoom } from 'trystero';
import { meldeVerbinderAn } from '../kern/netz/raum.js';
import { eigeneFassung } from './fassung.js';
import { neuerVerbinder } from './verbinder.js';

const verbinder = neuerVerbinder({ tritt: joinRoom, sockets: getRelaySockets, fassung: eigeneFassung() });
meldeVerbinderAn(verbinder);
globalThis.addEventListener?.('pagehide', () => verbinder.fensterZu());
