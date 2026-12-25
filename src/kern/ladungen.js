// Tools mit mehreren Ladungen. Sie laden nacheinander auf, jede braucht den ganzen Cooldown.
// Der Wert ladungen sagt, wie viele ein Gegenstand zusätzlich hat. Im Gegenstand stehen nur:
//   ladezeit    Schritte für eine Ladung, vom letzten Benutzen
//   vollAb      ab diesem Schritt sind alle wieder da. Fehlt es, war das Tool noch nie benutzt
//   benutztAm   letztes Benutzen
//   bereitAb    ab diesem Schritt ist mindestens eine da
import { werteVon } from './gegenstaende.js';

const hoechstens = (g) => 1 + (werteVon(g).ladungen ?? 0);

// { bereit, alle, anteil }: Ladungen, die da sind, alle, die es gibt, und wie weit die nächste ist (1 = nichts lädt)
export function ladestand(z, g) {
  const alle = hoechstens(g), offen = Math.max(0, (g.vollAb ?? 0) - z.schritt);
  if (!offen) return { bereit: alle, alle, anteil: 1 };
  const fehlt = Math.ceil(offen / g.ladezeit);
  return { bereit: Math.max(0, alle - fehlt), alle, anteil: fehlt - offen / g.ladezeit };
}

export function verbraucheLadung(z, g, ladezeit) {
  g.benutztAm = z.schritt;
  g.ladezeit = ladezeit;
  g.vollAb = Math.max(g.vollAb ?? 0, z.schritt) + ladezeit;
  stimmeAb(z, g);
}

// Einmal pro Schritt, denn beim Umbauen ändert sich, wie viele Ladungen es gibt.
export function stimmeAb(z, g) {
  if (!(g.vollAb > z.schritt)) return;
  const alle = hoechstens(g);
  g.vollAb = Math.min(g.vollAb, z.schritt + alle * g.ladezeit);
  g.bereitAb = g.vollAb - (alle - 1) * g.ladezeit;
}
