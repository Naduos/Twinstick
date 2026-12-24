// Die Seiten zum Erstellen und Beitreten. Aufbau wie in seiten.js.
//
// Bis zur Verbindung läuft das Menü nur an diesem Computer, danach auf beiden gleich. Darum gibt es zwei Teile:
//   gleicheAb     vor der Verbindung: öffnet die Seite, die zum Stand der Verbindung passt
//   rechneRaum    danach, solange z.online gilt: Bereit und Verlassen, für jeden Spieler einzeln
import { holeGetippt, lausche } from '../../kern/eingabe/tippen.js';
import { PIXEL } from '../../kern/pixel/bilder.js';
import { beginneRun, oeffneBeitritt } from '../../kern/lauf.js';
import { raumstand, verlasseRaum } from '../../kern/netz/raum.js';
import { letzterRun } from '../abbruch/letzterRun.js';
import { BUCHSTABEN, CODELAENGE, alsGast, codeAus, geheRaus, kopiereCode, meinPlatz, nochmal, oeffneRaum, sucheRaum } from './raum.js';

const MITTE = 240, SPALTEN = 6, VERBINDEN = BUCHSTABEN.length + 1;
const RUHE = 30;                      // Schritte: Wer beim Verbinden noch eine Taste hält, ist nicht gleich bereit

export const trifft = (p, { x, y }) => x >= p.x * PIXEL && x < (p.x + p.b) * PIXEL && y >= p.y * PIXEL && y < (p.y + p.h) * PIXEL;
const punkt = (text, y, b, tun, mitte = MITTE) => ({ text, x: mitte - b / 2, y: y - 10, b, h: 20, tun });

// code bleibt stehen, damit man ihn nach einem Fehler ändern kann
const geh = (z, m, seite, wahl = 0) => Object.assign(m, { seite, wahl, vorher: null, was: null, code: m.code ?? '', seit: z.still });
export const zuOnline = (z, m) => geh(z, m, 'online');
const zumCode = (z, m) => { geh(z, m, 'eingabe'); if (m.code.length === CODELAENGE) m.wahl = VERBINDEN; };
const verlasse = (z, m) => { verlasseRaum(); zuOnline(z, m); };
const brichAb = (z, m) => { verlasseRaum(); zumCode(z, m); };
const nachFehler = (z, m) => (alsGast() && raumstand().grund !== 'raumZu' ? brichAb : verlasse)(z, m);

function dazu(z, m, zeichen) {
  if (m.code.length < CODELAENGE && BUCHSTABEN.includes(zeichen)) m.code += zeichen;
  if (m.code.length === CODELAENGE) m.wahl = VERBINDEN;
}
const loesche = (z, m) => { m.code = m.code.slice(0, -1); };
const verbinde = (z, m) => { if (m.code.length === CODELAENGE) sucheRaum(m.code); };

const TASTENFELD = [
  ...BUCHSTABEN.map((text, i) => ({ text, x: 160 + (i % SPALTEN) * 27, y: 114 + Math.floor(i / SPALTEN) * 20, b: 25, h: 17, tun: (z, m) => dazu(z, m, text) })),
  { text: 'Löschen', x: 160, y: 196, b: 79, h: 15, tun: loesche },
  { text: 'Verbinden', x: 241, y: 196, b: 79, h: 15, tun: verbinde },
].map((p) => ({ ...p, klein: true }));

export const ONLINESEITEN = {
  online: {
    punkte: () => {
      const code = letzterRun(), liste = [['Erstellen', oeffneRaum, 'Neuen Raum öffnen'], ['Beitreten', zumCode, 'Mit einem Code']];
      if (code) liste.unshift(['Zurück zum Run', () => sucheRaum(code), `Raum ${code}`]);
      return liste.map(([text, tun, dazu], i) => ({ ...(code ? punkt(text, 114 + i * 26, 178, tun) : punkt(text, 122 + i * 28, 150, tun)), dazu }));
    },
    zurueck: (z, m) => geh(z, m, 'haupt', 1),
  },
  warten: { punkte: () => (raumstand().code ? [punkt('Kopieren', 148, 120, kopiereCode)] : []), zurueck: verlasse },
  eingabe: { flaeche: true, punkte: () => TASTENFELD, zurueck: zuOnline },
  suche: { punkte: () => [punkt('Abbrechen', 178, 130, brichAb)], zurueck: brichAb },
  raumfehler: {
    quer: true,
    punkte: () => (raumstand().grund === 'raumZu'
      ? [punkt('Zurück', 172, 130, nachFehler)]
      : [punkt('Nochmal', 172, 110, nochmal, 170), punkt('Zurück', 172, 110, nachFehler, 310)]),
    zurueck: nachFehler,
  },
  bereit: { punkte: () => [punkt('Bereit', 138, 130)] },          // bedient wird sie in rechneRaum
};

const SEITE_ZU = { wartet: 'warten', fehler: 'raumfehler' }, AUS_DEM_RAUM = ['warten', 'suche', 'raumfehler', 'bereit'];

export function gleicheAb(z, m) {
  const { zustand } = raumstand();
  const soll = zustand === 'sucht' ? (alsGast() ? 'suche' : 'warten') : SEITE_ZU[zustand] ?? (AUS_DEM_RAUM.includes(m.seite) && zustand === 'aus' ? 'online' : null);
  if (!soll || soll === m.seite) return;
  const ausDemRaum = m.seite === 'bereit';
  geh(z, m, soll);
  if (soll === 'raumfehler' && alsGast()) m.code = alsGast();
  if (ausDemRaum && soll === 'warten') m.seit = -1e6;             // Roboter 1 ist schon draußen
}

// Nur auf der Seite mit dem Tastenfeld werden Buchstaben getippt.
export const hoereZu = (m) => lausche(m.seite === 'eingabe');
export function tippe(z, m) {
  if (m.seite !== 'eingabe') return;
  for (const { zeichen, loeschen, text } of holeGetippt()) {
    if (zeichen) dazu(z, m, zeichen);
    if (loeschen) loesche(z, m);
    if (text) { m.code = ''; for (const b of codeAus(text)) dazu(z, m, b); }
  }
}

export function rechneRaum(z, m, eingaben) {
  if (!z.beitritt) oeffneBeitritt(z);
  m.bereit ??= [false, false];
  const [knopf] = ONLINESEITEN.bereit.punkte();
  if (z.still < RUHE || z.spieler.length < 2) return;
  z.neu.forEach((neu, platz) => {
    const ort = eingaben[platz]?.zeiger, geklickt = neu.klick && ort && trifft(knopf, ort);
    if (neu.waehlen || neu.start || geklickt) m.bereit[platz] = !m.bereit[platz];
    if (neu.zurueck) { m.bereit[platz] = false; if (platz === meinPlatz()) geheRaus(); }
  });
  if (m.bereit[0] && m.bereit[1]) beginneRun(z);
}
