import { ENDE_AB } from '../../kern/lauf.js';
import { maleAusruestung, maleEntwickler, maleErweiterung } from '../entwickler/bild.js';
import { maleFlaeche } from '../stift.js';
import { B, H, dunkel, titel } from './bausteine.js';
import { maleEnde } from './endscreen.js';
import { menueVon } from './logik.js';
import { SEITEN } from './seiten.js';
import { maleAufschluesselung, maleStatistik } from './statistikbild.js';
import { maleBereit, maleCodeeingabe, maleOnline, maleRaumfehler, maleSuche, maleWarten } from './onlinebild.js';
import { maleBeitritt, maleHauptmenue, maleHintergrund } from './startbild.js';
import { maleEinstellungen, maleNachfrage, malePause, maleRekorde } from './tafeln.js';

const BILDER = {
  haupt: maleHauptmenue, beitritt: maleBeitritt, rekorde: maleRekorde, einstellungen: maleEinstellungen,
  pause: malePause, nachfrage: maleNachfrage, ende: maleEnde,
  statistik: maleStatistik, aufschluesselung: maleAufschluesselung,
  entwickler: maleEntwickler, ausruestung: maleAusruestung, erweiterung: maleErweiterung,
  online: maleOnline, warten: maleWarten, eingabe: maleCodeeingabe, suche: maleSuche, raumfehler: maleRaumfehler, bereit: maleBereit,
};
const DUNKEL = { pause: 0.66, einstellungen: 0.72, rekorde: 0.72, nachfrage: 0.76, raumfehler: 0.76, ende: 0.8, entwickler: 0.78, ausruestung: 0.8, erweiterung: 0.8, statistik: 0.84, aufschluesselung: 0.84 };
const OHNE_TITEL = ['entwickler', 'ausruestung', 'erweiterung'];

// Vor dem Endscreen wird es langsam dunkel, damit man das Ende noch sieht.
const abblenden = (z) => (z.phase === 'verloren' || z.phase === 'gewonnen' ? Math.max(0, Math.min(1, z.still / (ENDE_AB / 2) - 1)) : 0);

export function maleMenues(ctx, z) {
  const m = menueVon(z), start = z.phase === 'start', ab = m ? 0 : abblenden(z);
  if (!m && !ab) return;
  maleFlaeche(ctx, 'menues', 0, 0, B, H, (stift) => {
    if (start) maleHintergrund(stift, z, m);
    dunkel(stift, m ? DUNKEL[m.seite] ?? 0 : DUNKEL.ende * ab);
    if (!m) return;
    if (start && DUNKEL[m.seite] && !OHNE_TITEL.includes(m.seite)) titel(stift);
    BILDER[m.seite](stift, z, SEITEN[m.seite].punkte(z), m.wahl);
  });
}
