// Malt Bodenluken und wie Gegner auftauchen. Unten liegt am Boden, oben über den Robotern.
import { PIXEL, figur, figurAus, maleFigur, maleSchein } from '../kern/pixel/bilder.js';
import { station } from '../kern/run.js';
import { SICHT_B, SICHT_H } from '../kern/werte.js';
import { ARTEN, NACHSPIEL, WARNUNG } from './auftritte.js';
import { biomDaten } from './biome.js';
import { LUKE, blitz, fallend, fallschatten, lichtkreis, luke, staub } from './bilder/auftritte.js';

const FALLEN = 14;                     // so viele Schritte vor der Landung sieht man ihn von oben kommen
const KLAPPEN = 18;                    // Schritte, bis eine Luke offen ist
const NACHHER = 8;                     // Einzelbilder nach dem Auftauchen

const imBild = (bild, o) => o.x > bild.links - 150 && o.x < bild.links + SICHT_B + 150 && o.y > bild.oben - 150 && o.y < bild.oben + SICHT_H + 150;
const alterVon = (z, a) => z.schritt - a.ab;
const kreis = (a) => Math.round(a.radius / PIXEL) + 4;                // etwas größer als der Gegner
const da = (z, bild, wie) => z.auftritte.filter((a) => a.wie === wie && alterVon(z, a) >= 0 && imBild(bild, a));

// Eigene Arten eines Bioms: t läuft während der Warnung von 0 bis 1 und danach noch bis 1.4 weiter.
function maleEigene(ctx, z, bild, ebene) {
  const eigene = biomDaten(z).auftritte;
  if (!eigene) return;
  for (const a of z.auftritte) {
    const male = !ARTEN[a.wie] && eigene[a.wie]?.[ebene];
    if (!male || alterVon(z, a) < 0 || !imBild(bild, a)) continue;
    ctx.save(); male(ctx, a, alterVon(z, a) / WARNUNG); ctx.restore();
  }
}

export function maleLuken(ctx, z, bild) {
  const violett = station(z).abschnitt > 1;
  const offen = da(z, bild, 'luke').filter((a) => !a.da);
  for (const l of (z.welt.tuerraeume ?? []).flatMap((t) => t.luken)) {
    if (!imBild(bild, l)) continue;
    const a = offen.find((o) => o.x === l.x && o.y === l.y), alter = a ? alterVon(z, a) : 0;
    const auf = Math.round(Math.min(1, alter / KLAPPEN) * 6) / 6, hoch = Math.round(Math.max(0, (alter - KLAPPEN) / (WARNUNG - KLAPPEN)) * 8) / 8;
    const r = a ? Math.round(a.radius / PIXEL) : 0;
    maleFigur(ctx, figur(`luke/${auf}/${hoch}/${r}/${violett}`, LUKE, LUKE, () => luke(auf, hoch, r, violett)), l.x, l.y);
    if (a && alter % 20 < 10) maleSchein(ctx, l.x, l.y, 34, 'rot', 0.45);
  }
}

export function maleAuftritteUnten(ctx, z, bild) {
  maleEigene(ctx, z, bild, 'unten');
  for (const a of da(z, bild, 'teleport').filter((o) => !o.da)) {
    const n = Math.floor(alterVon(z, a) / 4), r = kreis(a), t = (n * 4) / WARNUNG;
    maleSchein(ctx, a.x, a.y, Math.round(r * 2), 'mint', 0.2 + 0.4 * t);
    maleFigur(ctx, figurAus(`lichtkreis/${r}/${n}`, () => lichtkreis(r, n, t)), a.x, a.y);
  }
  for (const a of da(z, bild, 'decke').filter((o) => !o.da)) {
    const n = Math.floor((alterVon(z, a) / WARNUNG) * 12), r = kreis(a);
    maleFigur(ctx, figurAus(`fallschatten/${r}/${n}`, () => fallschatten(r, n / 12)), a.x, a.y);
  }
}

export function maleAuftritteOben(ctx, z, bild) {
  maleEigene(ctx, z, bild, 'oben');
  for (const a of da(z, bild, 'decke').filter((o) => !o.da && alterVon(z, o) >= WARNUNG - FALLEN)) {
    const rest = (WARNUNG - alterVon(z, a)) / FALLEN, r = Math.round((a.radius / PIXEL) * (1 + 0.9 * rest));
    maleFigur(ctx, figurAus(`fallend/${r}`, () => fallend(r)), a.x, a.y - rest * 90);
  }
  for (const a of z.auftritte) {
    const n = Math.floor(((alterVon(z, a) - WARNUNG) / NACHSPIEL) * NACHHER), r = Math.round(a.radius / PIXEL);
    if (!a.da || a.wie === 'luke' || !ARTEN[a.wie] || n < 0 || n >= NACHHER || !imBild(bild, a)) continue;
    const [name, mache] = a.wie === 'decke' ? ['staub', staub] : ['blitz', blitz];
    if (a.wie === 'teleport') maleSchein(ctx, a.x, a.y, r * 3, 'mint', 0.6 * (1 - n / NACHHER));
    maleFigur(ctx, figurAus(`${name}/${r}/${n}`, () => mache(r, n / NACHHER)), a.x, a.y);
  }
}
