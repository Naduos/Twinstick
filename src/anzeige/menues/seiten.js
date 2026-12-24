// Alle Seiten der Menüs mit ihren Punkten. Malen und Maus benutzen dieselben Zahlen, in Bildpunkten.
//   punkte(z)   Liste von { text, x, y, b, h, tun }, x und y ist die Ecke links oben
//               klick(z, x) statt tun für die Maus, seitlich(z, -1 oder 1) für links und rechts,
//               nurStart: Der Knopf A reicht nicht, damit niemand den Run aus Versehen beginnt
//   zurueck     was B, Esc und die rechte Maustaste tun
//   quer        die Punkte stehen nebeneinander
//   flaeche     die Punkte stehen in Zeilen und Spalten
// Die Seiten für online stehen in onlineseiten.js.
import { LAUTSTAERKE_MAX, lautstaerke, schalteVollbild, setzeLautstaerke, setzeVibration, vibration } from '../../kern/einstellungen.js';
import { beginneRun, insMenueBitte, neuerRunBitte, oeffneBeitritt, weiter } from '../../kern/lauf.js';
import { abbruchStand } from '../../kern/netz/abbruch.js';
import { mitVerbinder } from '../../kern/netz/raum.js';
import { kopiereCode } from './raum.js';
import { ONLINESEITEN, zuOnline } from './onlineseiten.js';

// Online allein weitergespielt, und der andere ist noch nicht zurück. Schaut er zu, ist das auf beiden Computern false,
// denn das Menü muss auf beiden gleich sein.
export function fehltMitspieler() {
  const stand = abbruchStand();
  return stand?.zustand === 'allein' && !stand.andererDa;
}

export const REGLER = { x: 264, schritt: 9 };          // zehn Felder nebeneinander

const punkt = (text, mitte, y, b, tun, mehr) => ({ text, x: mitte - b / 2, y: y - 10, b, h: 20, tun, ...mehr });

const zu = (seite, was = null) => (z, m) => Object.assign(m, { vorher: { seite: m.seite, wahl: m.wahl }, seite, wahl: 0, was });
const zurueck = (z, m) => Object.assign(m, m.vorher, { vorher: null });

const schalteVibration = () => setzeVibration(!vibration());

function klickAufRegler(z, x) {
  if (x >= REGLER.x - REGLER.schritt) setzeLautstaerke(Math.min(LAUTSTAERKE_MAX, Math.ceil((x - REGLER.x) / REGLER.schritt)));
}

const zeile = (text, y, mehr) => ({ text, x: 90, y: y - 14, b: 300, h: 28, ...mehr });

export const SEITEN = {
  ...ONLINESEITEN,
  haupt: {
    punkte: () => [
      ['Spielen', (z, m) => { oeffneBeitritt(z); m.seite = 'beitritt'; }],
      ...(mitVerbinder() ? [['Online', zuOnline]] : []),
      ['Rekorde', zu('rekorde')],
      ['Einstellungen', zu('einstellungen')],
    ].map(([text, tun], i, alle) => (alle.length > 3 ? punkt(text, 240, 102 + i * 26, 164, tun) : punkt(text, 240, 112 + i * 28, 164, tun))),
  },
  beitritt: {
    punkte: () => [punkt('Run starten', 240, 150, 150, (z) => { if (z.spieler.length) beginneRun(z); }, { nurStart: true })],
    zurueck: insMenueBitte,
  },
  rekorde: { punkte: () => [], zurueck },
  einstellungen: {
    punkte: () => [
      zeile('Lautstärke', 112, { seitlich: (z, r) => setzeLautstaerke(lautstaerke() + r), klick: klickAufRegler }),
      zeile('Vibration', 145, { seitlich: schalteVibration, tun: schalteVibration }),
      zeile('Vollbild', 178, { tun: schalteVollbild }),
    ],
    zurueck,
  },
  pause: {
    punkte: () => [
      ['Weiter', weiter],
      ['Einstellungen', zu('einstellungen')],
      ['Neuer Run', zu('nachfrage', 'neuerRun')],
      ['Ins Menü', zu('nachfrage', 'menue')],
      ...(fehltMitspieler() ? [['Code kopieren', kopiereCode]] : []),
    ].map(([text, tun], i, alle) => (alle.length > 4 ? punkt(text, 240, 86 + i * 25, 170, tun) : punkt(text, 240, 100 + i * 29, 170, tun))),
    zurueck: weiter,
  },
  nachfrage: {
    quer: true,
    punkte: () => [
      punkt('Nein', 170, 155, 110, zurueck),
      punkt('Ja', 310, 155, 110, (z, m) => (m.was === 'neuerRun' ? neuerRunBitte : insMenueBitte)(z)),
    ],
    zurueck,
  },
  ende: {
    quer: true,
    punkte: () => [punkt('Neuer Run', 170, 217, 130, neuerRunBitte), punkt('Ins Menü', 310, 217, 130, insMenueBitte)],
  },
};
