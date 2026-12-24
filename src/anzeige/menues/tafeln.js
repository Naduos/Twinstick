// Rekorde, Einstellungen, Pause und die Nachfrage.
import { LAUTSTAERKE_MAX, lautstaerke, vibration, vollbild, vollbildAbgelehnt } from '../../kern/einstellungen.js';
import { REIHEN, UMRISS } from '../../kern/pixel/farben.js';
import { raumstand } from '../../kern/netz/raum.js';
import { rekorde } from '../../kern/rekorde.js';
import { MITTE, WAEHLEN, ZURUECK, hinweis, malePunkte, malePunktrahmen, tafel } from './bausteine.js';
import { maleCode } from './onlinebild.js';
import { kopiertext } from './raum.js';
import { REGLER, fehltMitspieler } from './seiten.js';
import { stationstext, zeittext } from './texte.js';

const ZEILEN = [
  ['Schnellster', 'Sieg', (r) => r.zeit && zeittext(r.zeit)],
  ['Weitestes', 'Level', (r) => (r.zeit ? 'Sieg' : r.station && stationstext(r.station))],
  ['Meiste', 'Gegner', (r) => r.besiegt && String(r.besiegt)],
];

export function maleRekorde(m) {
  const { allein, zuZweit } = rekorde();
  tafel(m, 60, 58, 360, 164);
  m.text('Rekorde', MITTE, 74, 'mint', 2);
  m.text('Allein', 214, 98, 'gelb');
  m.text('Zu zweit', 340, 98, 'gelb');
  ZEILEN.forEach(([oben, unten, wert], i) => {
    const y = 122 + i * 34;
    m.kasten(68, y - 15, 344, 1, REIHEN.wand[4]);
    m.textAb(oben, 72, y - 5);
    m.textAb(unten, 72, y + 6);
    for (const [liste, x] of [[allein, 214], [zuZweit, 340]]) {
      const w = wert(liste);
      m.text(w ?? 'noch keiner', x, y, w ? 'metall' : 'rauch', w ? 2 : 1);
    }
  });
  hinweis(m, 250, ZURUECK);
}

function maleRegler(m, y, wert) {
  for (let i = 0; i < LAUTSTAERKE_MAX; i++) {
    const x = REGLER.x + i * REGLER.schritt;
    m.kasten(x, y - 6, 7, 12, UMRISS);
    m.kasten(x + 1, y - 5, 5, 10, i < wert ? REIHEN.mint[i < wert - 1 ? 3 : 4] : REIHEN.wand[3]);
  }
}

export function maleEinstellungen(m, z, punkte, wahl) {
  tafel(m, 80, 62, 320, 146);
  m.text('Einstellungen', MITTE, 80, 'mint', 2);
  const schalter = [null, vibration(), vollbild()];
  punkte.forEach((p, i) => {
    const y = p.y + p.h / 2, farbe = i === wahl ? 'gelb' : 'metall';
    malePunktrahmen(m, p, i === wahl, 3);
    m.textAb(p.text, p.x + 8, y, farbe, 2);
    if (i) m.text(schalter[i] ? 'An' : 'Aus', 340, y, schalter[i] ? 'mint' : 'rauch', 2);
    else { maleRegler(m, y, lautstaerke()); m.text(String(lautstaerke()), 372, y, farbe, 2); }
  });
  if (vollbildAbgelehnt()) m.text('Vollbild bitte mit Enter oder Maus', MITTE, 222, 'gelb');
  hinweis(m, 250, [['A', 'Enter'], 'Ändern'], ZURUECK);
}

export function malePause(m, z, punkte, wahl) {
  const { code } = raumstand(), mitCode = fehltMitspieler() && code, kopiert = kopiertext() ?? ['Raumcode für deinen Mitspieler'];
  m.text('Pause', MITTE, mitCode ? 34 : 42, 'gelb', 4);
  m.text(stationstext(z.run.nummer), MITTE, mitCode ? 60 : 70);
  malePunkte(m, punkte, wahl);
  if (mitCode) {
    m.text(kopiert[0], MITTE, 206, kopiert[1]);
    maleCode(m, code, 213, 2);
  }
  hinweis(m, mitCode ? 254 : 250, WAEHLEN, [['Start', 'Esc'], 'Weiter']);
}

export function maleNachfrage(m, z, punkte, wahl) {
  tafel(m, 80, 76, 320, 112, 'rot', 3);
  m.text('Run wirklich abbrechen?', MITTE, 96, 'rot', 2);
  m.text('Er zählt dann für keinen Rekord.', MITTE, 120);
  malePunkte(m, punkte, wahl);
  hinweis(m, 250, WAEHLEN, ZURUECK);
}
