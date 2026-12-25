// Wie viel Schaden jeder Spieler mit welcher Waffe gemacht hat, im Pausemenü und auf dem Endscreen.
// Gezählt wird im Kern, siehe herkunft.js dort. Aufbau der Seiten wie in seiten.js.
//
// Auf der Seite aufschluesselung stehen in z.menue: werSt (Platz), waffe und zurZeile (Punkt auf der Übersicht).
import { GRUND } from '../../kern/herkunft.js';

const EIGENER_SCHADEN = ['brennen', 'kettenblitz', 'splitter', 'explosiv', 'nachbeben', 'streubombe', 'kernschmelze'];
const ZU_WENIG = 0.5;                 // was gerundet 0 ist, steht nicht da
const TAFEL_B = 230, LUECKE = 4, OBEN = 60;
export const ZEILE_H = 22;

// Links Spieler 1, rechts Spieler 2. Allein steht die Tafel in der Mitte.
export const tafeln = (z) => {
  const links = 240 - (z.spieler.length * (TAFEL_B + LUECKE) - LUECKE) / 2;
  return z.spieler.map((s, i) => ({ s, x: links + i * (TAFEL_B + LUECKE), b: TAFEL_B }));
};

const summe = (teile) => Object.values(teile).reduce((a, b) => a + b, 0);

// [{ waffe, menge }], die stärkste zuerst
export const waffenVon = (s) => Object.entries(s.statistik).map(([waffe, teile]) => ({ waffe, menge: summe(teile) }))
  .filter((w) => w.menge >= ZU_WENIG).sort((a, b) => b.menge - a.menge);

// [{ teil, menge, art }], zuerst der Grundschaden, dann der Größe nach. art: 'grund', 'eigen', 'mehr' oder 'minus'
export const teileVon = (s, waffe) => Object.entries(s.statistik[waffe] ?? {}).filter(([teil, menge]) => teil === GRUND || Math.abs(menge) >= ZU_WENIG)
  .map(([teil, menge]) => ({ teil, menge, art: menge < 0 ? 'minus' : teil === GRUND ? 'grund' : EIGENER_SCHADEN.includes(teil) ? 'eigen' : 'mehr' }))
  .sort((a, b) => (b.teil === GRUND) - (a.teil === GRUND) || b.menge - a.menge);

const zeilen = (z) => tafeln(z).flatMap(({ s, x, b }) => waffenVon(s).map((w, i) => ({ ...w, s, x: x + 4, y: OBEN + i * ZEILE_H, b: b - 8, h: ZEILE_H - 1 })));

const zeige = ({ s, waffe }) => (z, m) => Object.assign(m, { seite: 'aufschluesselung', werSt: s.platz, waffe, zurZeile: m.wahl, wahl: 0 });

// Vor und zurück durch alle Waffen beider Spieler
function blaettere(z, r) {
  const m = z.menue, alle = zeilen(z), jetzt = alle.findIndex((p) => p.s.platz === m.werSt && p.waffe === m.waffe);
  if (!alle.length) return;
  const i = (jetzt + r + alle.length) % alle.length;
  Object.assign(m, { werSt: alle[i].s.platz, waffe: alle[i].waffe, zurZeile: i });
}

export const STATISTIKSEITEN = {
  statistik: {
    flaeche: true,
    punkte: (z) => zeilen(z).map((p) => ({ ...p, text: p.waffe, klein: true, tun: zeige(p) })),
    zurueck: (z, m) => Object.assign(m, m.vorher, { vorher: null }),
  },
  aufschluesselung: {
    schultern: true,
    // Die ganze Tafel ist ein Punkt: Ein Klick links blättert zurück, rechts weiter.
    punkte: () => [{ text: 'Aufschlüsselung', x: 8, y: 14, b: 464, h: 226, seitlich: blaettere, klick: (z, x) => blaettere(z, x < 240 ? -1 : 1) }],
    zurueck: (z, m) => Object.assign(m, { seite: 'statistik', wahl: m.zurZeile }),
  },
};
