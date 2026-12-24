// "#boss5" beginnt ohne Run davor. Damit der Kampf so lange dauert wie im echten Spiel, bekommt dort jeder eine
// mittlere Ausrüstung, wie man sie nach neun Leveln etwa hat.
import { alleSorten, neuerGegenstand } from '../kern/gegenstaende.js';

const WAFFE = [['mehrSchaden', 'meisterlich'], ['schnellfeuer', 'selten'], ['doppelschuss', 'selten'], ['mehrSchaden', 'selten'], ['durchschlag', 'selten']];
const TOOLS = { schulterL: 'raketenwerfer', schulterR: 'schildgenerator', ruecken: 'panzerung' };

export function gibTestausruestung(z) {
  const gibtEs = new Set(['erweiterung', 'schulter', 'ruecken'].flatMap((art) => alleSorten(art)));
  for (const s of z.spieler) {
    const { standardwaffe } = s.slots;
    if (standardwaffe) standardwaffe.erweiterungen = WAFFE.filter(([sorte]) => gibtEs.has(sorte)).map(([sorte, wie]) => neuerGegenstand(z, sorte, wie));
    for (const [slot, sorte] of Object.entries(TOOLS)) if (gibtEs.has(sorte)) s.slots[slot] = neuerGegenstand(z, sorte, 'meisterlich');
  }
}
