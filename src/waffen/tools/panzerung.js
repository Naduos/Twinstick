// Mehr maximale Leben. Beim Einbauen kommen sie sofort dazu, beim Ausbauen gehen sie wieder verloren.
import { gegenstand, werteVon } from '../../kern/gegenstaende.js';
import { imNotfall } from './leben.js';

const HOECHSTSCHUTZ = 0.75;           // mehr Schaden fängt sie im Notfall nie ab
const BLITZ = 9;                      // Schritte, die die Platten nach einem Treffer aufleuchten

gegenstand('panzerung', {
  name: 'Panzerung', art: 'ruecken',
  keywords: ['leben'],
  werte: { leben: 50, notschutz: 0, teilen: 0 },
  besser: { leben: 'mehr' },
  animation: (z, s) => (z.schritt - s.panzer.getroffenAm < BLITZ && s.panzer.getroffenAm !== null ? 1 : 0),
  teile(nr = 0) {
    const teile = [{ form: 'kasten', x: 0.5, b: 5, h: 13, ecke: 1.5, farbe: 'metall', ton: 1 }];
    for (const y of [-4.2, 0, 4.2]) {
      teile.push(
        { form: 'kasten', x: 0.6, y, b: 5.4, h: 3.6, ecke: 0.8, farbe: 'metall', ton: nr ? 5 : 4, flach: nr > 0, rost: nr ? 0 : 0.2 },
        { form: 'kasten', x: 1.8, y, b: 1.2, h: 1.2, farbe: 'gelb', ton: nr ? 5 : 3, flach: true },
      );
    }
    return teile;
  },
});

export const neuerPanzer = () => ({ dazu: 0, schuld: 0, getroffenAm: null });

// schuld: Leben, die beim Ausbauen nicht mehr abgezogen werden konnten, weil mindestens 1 übrig bleibt.
// Beim nächsten Einbauen fehlen sie, sonst könnte man sich durch Ein- und Ausbauen heilen.
// Mit Teilen bekommt auch der Mitspieler etwas ab, egal wie weit er weg ist.
export function rechnePanzerung(z, s) {
  let leben = 0, schutz = 0;
  for (const p of z.spieler) {
    const g = p.slots.ruecken;
    if (g?.sorte !== 'panzerung') continue;
    const w = werteVon(g), anteil = p === s ? 1 : w.teilen;
    leben += Math.round(w.leben * anteil);
    schutz += w.notschutz * anteil;
  }
  s.schutz = imNotfall(s) ? Math.min(HOECHSTSCHUTZ, schutz) : 0;
  const d = leben - s.panzer.dazu;
  if (s.tot) s.panzer.schuld = 0;
  if (d === 0) return;
  s.panzer.dazu = leben;
  s.maxLeben += d;
  if (s.tot) return;
  const neu = s.leben + d - (d > 0 ? s.panzer.schuld : 0);
  if (d > 0) s.panzer.schuld = 0;
  if (neu < 1) s.panzer.schuld += 1 - neu;
  s.leben = Math.min(s.maxLeben, Math.max(1, neu));
}
