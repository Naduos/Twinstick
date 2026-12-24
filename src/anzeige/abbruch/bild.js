// Malt alles zum Online-Abbruch: kleine Zettel oben im Bild, die große Tafel und den Countdown.
import { balkenVon } from '../../kern/bossbalken.js';
import { textbreite } from '../../kern/pixel/schrift.js';
import { B, H, MITTE, WAEHLEN, dunkel, hinweis, malePunkte, malePunktrahmen, tafel } from '../menues/bausteine.js';
import { maleCode } from '../menues/onlinebild.js';
import { kopiertext } from '../menues/raum.js';
import { maleFlaeche } from '../stift.js';
import { schliesseTafel, tafelOffen, tafelpunkte, tafelwahl } from './tafel.js';

const HINWEIS_AB = 1, ZURUECK_DAUER = 4;               // Sekunden

function maleZettel(ctx, z, zeilen, reihe) {
  const b = Math.max(...zeilen.map((t) => textbreite(t))) + 20, h = zeilen.length * 12 + 8;
  maleFlaeche(ctx, 'abbruchzettel', 0, balkenVon(z) ? 34 : 14, B, 40, (m) => {
    tafel(m, Math.round(MITTE - b / 2), 1, b, h, reihe);
    zeilen.forEach((t, i) => m.text(t, MITTE, 11 + i * 12, i ? 'metall' : reihe));
  });
}

const WANN = (steigtEin) => (steigtEin ? 'Level' : 'Run');
export const ZEILEN = {
  warte: ['Warte auf Mitspieler...'],
  zurueck: (steigtEin) => ['Mitspieler ist zurück', `Dabei ab dem nächsten ${WANN(steigtEin)}`],
  schaue: (steigtEin) => [`Du bist ab dem nächsten ${WANN(steigtEin)} wieder dabei`],
};

// Seit wann der andere wieder zuschaut, nur für die Anzeige an diesem Computer
let daSeit = null;
export function maleHinweise(ctx, z, stand) {
  const da = stand?.zustand === 'allein' && stand.andererDa;
  if (!da) daSeit = null; else daSeit ??= performance.now();
  if (z.phase !== 'laeuft' || z.pause) return;         // Menüs brauchen den Platz
  if (da && performance.now() - daSeit < ZURUECK_DAUER * 1000) maleZettel(ctx, z, ZEILEN.zurueck(stand.steigtEin), 'mint');
  if (stand?.zustand === 'zuschauer') maleZettel(ctx, z, ZEILEN.schaue(stand.steigtEin), 'mint');
}

// [Überschrift, Zeile, Zeile]
export const tafeltext = ({ gegangen }) => (gegangen
  ? ['Mitspieler ist weg', 'Sein Spiel wurde geschlossen.', 'Mit diesem Code geht es zurück.']
  : ['Verbindung weg', 'Dein Mitspieler wird gesucht.', 'Ihr findet euch von selbst wieder.']);

export function maleWarten(ctx, z, stand) {
  if (!tafelOffen(stand)) {
    schliesseTafel();
    if (stand.seit >= HINWEIS_AB) maleZettel(ctx, z, ZEILEN.warte, 'gelb');
    return;
  }
  const punkte = tafelpunkte(stand), wahl = tafelwahl(), [titel, ...zeilen] = tafeltext(stand), kopiert = kopiertext();
  const warnt = stand.darfAllein && z.phase === 'laeuft';       // nach dem Ende ist der Rekord schon gezählt
  maleFlaeche(ctx, 'abbruch', 0, 0, B, H, (m) => {
    dunkel(m, 0.7);
    tafel(m, 70, 40, 340, warnt ? 170 : 150, 'gelb', 3);
    m.text(titel, MITTE, 60, 'gelb', 2);
    zeilen.forEach((t, i) => m.text(t, MITTE, 82 + i * 12));
    if (stand.code) maleCode(m, stand.code, 108, 3);
    if (kopiert) m.text(kopiert[0], MITTE, 146, kopiert[1]);
    punkte.forEach((p, i) => {
      if (!p.klein) { malePunkte(m, [p], i === wahl ? 0 : -1); return; }
      malePunktrahmen(m, p, i === wahl);
      m.text(p.text, p.x + p.b / 2, p.y + 8, i === wahl ? 'gelb' : 'metall');
    });
    if (warnt) {
      m.text('Allein weiter: Der Run zählt', MITTE, 186, 'gelb');
      m.text('dann für keinen Rekord.', MITTE, 197, 'gelb');
    }
    hinweis(m, 250, WAEHLEN);
  });
}

export function maleCountdown(ctx, { countdown }) {
  maleFlaeche(ctx, 'abbruch', 0, 0, B, H, (m) => {
    dunkel(m, 0.35);
    m.text('Mitspieler ist zurück', MITTE, 88, 'mint', 2);
    m.text(String(Math.ceil(countdown)), MITTE, 130, 'gelb', 7);
    m.text('Gleich geht es weiter', MITTE, 172);
  });
}
