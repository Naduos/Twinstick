// Die Tafel, wenn das Spiel länger steht. Gilt nur an diesem Computer, darum steht hier nichts im Spielstand z.
import { ALLEIN_AB, abbruchStand, spieleAllein, verlasseRun } from '../../kern/netz/abbruch.js';
import { nachbar } from '../menues/logik.js';
import { trifft } from '../menues/onlineseiten.js';
import { kopiereCode } from '../menues/raum.js';

const RUHE = 30;                       // Schritte: Wer im Kampf gerade drückt, soll nicht aus Versehen etwas auswählen
const RICHTUNGEN = { links: [-1, 0], rechts: [1, 0], hoch: [0, -1], runter: [0, 1] };

const KOPIEREN = { text: 'Kopieren', x: 312, y: 116, b: 66, h: 15, klein: true, tun: kopiereCode };
const MENUE = { text: 'Ins Menü', x: 270, y: 153, b: 124, h: 20, tun: verlasseRun };
const ALLEIN = { text: 'Allein weiter', x: 77, y: 153, b: 172, h: 20, tun: spieleAllein };

// Der erste Punkt ist am Anfang ausgewählt.
export const tafelpunkte = ({ darfAllein, code }) => [
  ...(darfAllein ? [ALLEIN, MENUE] : [{ ...MENUE, x: 178 }]),
  ...(code ? [KOPIEREN] : []),
];

export const tafelOffen = (stand) => stand?.zustand === 'steht' && stand.seit >= ALLEIN_AB;

const neueTafel = () => ({ wahl: 0, schritte: 0, zeiger: null });
let tafel = neueTafel();
export const schliesseTafel = () => { tafel = neueTafel(); };
export const tafelwahl = () => tafel.wahl;

export function rechneTafel(eingabe, neu) {
  const stand = abbruchStand();
  if (!tafelOffen(stand)) { schliesseTafel(); return; }
  const punkte = tafelpunkte(stand), { zeiger } = eingabe, alt = tafel.zeiger;
  tafel.wahl = Math.min(tafel.wahl, punkte.length - 1);
  for (const [taste, [dx, dy]] of Object.entries(RICHTUNGEN)) if (neu[taste]) tafel.wahl = nachbar(punkte, tafel.wahl, dx, dy);
  const unter = zeiger ? punkte.findIndex((p) => trifft(p, zeiger)) : -1, bewegt = zeiger && alt && (zeiger.x !== alt.x || zeiger.y !== alt.y);
  tafel.zeiger = zeiger ? { ...zeiger } : null;
  if (unter >= 0 && (bewegt || neu.klick)) tafel.wahl = unter;
  if (++tafel.schritte <= RUHE) return;
  if (neu.waehlen || (neu.klick && unter >= 0)) punkte[tafel.wahl].tun();
}
