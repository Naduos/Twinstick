// Der Spielzustand z ist reines JSON und ändert sich nur in spielSchritt().
// Gleicher Startwert + gleiche Eingaben = genau gleiches Spiel (wichtig für online).
import { alleSysteme, melde } from './systeme.js';
import { neuerZufall } from './zufall.js';
import { leererRaum, platzFuerNeuen } from './welt.js';
import { halteZusammen, richteKamera } from './kamera.js';

export function neuesSpiel(startwert) {
  const z = {
    schritt: 0,
    zufall: neuerZufall(startwert),
    welt: leererRaum(),
    kamera: { x: 0, y: 0, altX: 0, altY: 0 },
    spieler: [],
  };
  for (const s of alleSysteme()) s.start?.(z);
  richteKamera(z);
  z.kamera.altX = z.kamera.x; z.kamera.altY = z.kamera.y;
  return z;
}

function fuegeSpielerHinzu(z, platz) {
  const { x, y } = platzFuerNeuen(z, platz);
  const s = { platz, x, y, altX: x, altY: y, radius: 26 };
  z.spieler.push(s);
  z.spieler.sort((a, b) => a.platz - b.platz);
  for (const sys of alleSysteme()) sys.neuerSpieler?.(z, s);
  melde(z, 'spielerDabei', { spieler: s });
}

// Merkt sich alte Positionen, damit das Bild zwischen zwei Schritten weich bleibt.
function merkePositionen(z) {
  z.kamera.altX = z.kamera.x; z.kamera.altY = z.kamera.y;
  for (const liste of Object.values(z)) {
    if (!Array.isArray(liste)) continue;
    for (const o of liste) if (typeof o?.x === 'number') { o.altX = o.x; o.altY = o.y; }
  }
}

// eingaben: [Platz 1, Platz 2], ein Eintrag ist null, wenn dort niemand spielt.
export function spielSchritt(z, eingaben) {
  z.schritt++;
  merkePositionen(z);
  eingaben.forEach((e, platz) => {
    if (e && !z.spieler.some((s) => s.platz === platz)) fuegeSpielerHinzu(z, platz);
  });
  for (const s of alleSysteme()) s.schritt?.(z, eingaben);
  halteZusammen(z);
  richteKamera(z);
}
