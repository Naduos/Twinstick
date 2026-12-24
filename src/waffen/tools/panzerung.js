// Mehr maximale Leben. Beim Einbauen kommen sie sofort dazu, beim Ausbauen gehen sie wieder verloren.
import { gegenstand, werteVon } from '../../kern/gegenstaende.js';

const BLITZ = 9;                      // Schritte, die die Platten nach einem Treffer aufleuchten

gegenstand('panzerung', {
  name: 'Panzerung', art: 'ruecken',
  keywords: ['leben'],
  werte: { leben: 50 },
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
export function rechnePanzerung(s) {
  const g = s.slots.ruecken, soll = g?.sorte === 'panzerung' ? Math.round(werteVon(g).leben) : 0, d = soll - s.panzer.dazu;
  if (s.tot) s.panzer.schuld = 0;
  if (d === 0) return;
  s.panzer.dazu = soll;
  s.maxLeben += d;
  if (s.tot) return;
  const neu = s.leben + d - (d > 0 ? s.panzer.schuld : 0);
  if (d > 0) s.panzer.schuld = 0;
  if (neu < 1) s.panzer.schuld += 1 - neu;
  s.leben = Math.min(s.maxLeben, Math.max(1, neu));
}
