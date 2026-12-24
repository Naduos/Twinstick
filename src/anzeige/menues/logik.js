// Bedienung aller Menüs. Beide Spieler steuern dieselbe Auswahl.
//
// z.menue ist null, solange nichts offen ist, sonst:
//   seite    eine aus seiten.js
//   wahl     der wievielte Menüpunkt ausgewählt ist
//   vorher   { seite, wahl }: dorthin geht es zurück, oder null
//   was      nur bei der Nachfrage: 'neuerRun' oder 'menue'
//   zeiger   wo die Maus zuletzt war. Nur eine bewegte Maus ändert die Auswahl
import { ENDE_AB } from '../../kern/lauf.js';
import { PIXEL } from '../../kern/pixel/bilder.js';
import { melde } from '../../kern/systeme.js';
import { SEITEN } from './seiten.js';
import { DURCHBRUCH, STOSS } from './szene/szene.js';

const neu = (seite) => ({ seite, wahl: 0, vorher: null, was: null, zeiger: null });

// Welches Menü gerade zu sehen ist, oder null
export function menueVon(z) {
  if (z.menue) return z.menue;
  if (z.phase === 'start') return neu('haupt');
  if (z.pause?.taste) return neu('pause');
  if ((z.phase === 'verloren' || z.phase === 'gewonnen') && z.still >= ENDE_AB) return neu('ende');
  return null;
}

const trifft = (p, x, y) => x >= p.x && x < p.x + p.b && y >= p.y && y < p.y + p.h;

function waehle(z, m, p, mitStart) {
  if (p.nurStart && !mitStart) return;
  p.tun?.(z, m);
}

function bewegeMitTasten(z, m, seite, punkte, taste) {
  const weiter = taste('runter') || (seite.quer && taste('rechts')), zurueck = taste('hoch') || (seite.quer && taste('links'));
  if (punkte.length && weiter !== zurueck) m.wahl = (m.wahl + (weiter ? 1 : punkte.length - 1)) % punkte.length;
  const p = punkte[m.wahl], seitlich = (taste('rechts') ? 1 : 0) - (taste('links') ? 1 : 0);
  if (seitlich) p?.seitlich?.(z, seitlich);
}

// Gibt true zurück, wenn etwas angeklickt wurde.
function bedieneMitMaus(z, m, punkte, eingaben) {
  for (const [platz, e] of eingaben.entries()) {
    if (!e?.zeiger) continue;
    const x = e.zeiger.x / PIXEL, y = e.zeiger.y / PIXEL, i = punkte.findIndex((p) => trifft(p, x, y));
    const bewegt = m.zeiger && (m.zeiger.x !== e.zeiger.x || m.zeiger.y !== e.zeiger.y), klick = z.neu[platz].klick;
    m.zeiger = { ...e.zeiger };
    if (i < 0) continue;
    if (bewegt || klick) m.wahl = i;
    if (!klick) continue;
    if (punkte[i].klick) punkte[i].klick(z, x); else waehle(z, m, punkte[i], true);
    return true;
  }
  return false;
}

// Für die Geräusche: Ein Roboter wirft sich gegen sein Gitter und bricht dann durch.
function meldeAusbruch(z) {
  for (const s of z.spieler) {
    const seit = z.still - s.dabeiSeit;
    if (seit === Math.round(STOSS * 60)) melde(z, 'gitterStoss', { spieler: s });
    if (seit === Math.round(DURCHBRUCH * 60)) melde(z, 'gitterBruch', { spieler: s });
  }
}

function bediene(z, m, eingaben) {
  const seite = SEITEN[m.seite], taste = (t) => z.neu.some((n) => n[t]);
  if (taste('zurueck') || (z.pause?.tiefer && taste('pause'))) { seite.zurueck?.(z, m); return; }
  const punkte = seite.punkte(z);
  bewegeMitTasten(z, m, seite, punkte, taste);
  if (bedieneMitMaus(z, m, punkte, eingaben)) return;
  if (taste('waehlen') || taste('start')) { const p = punkte[m.wahl]; if (p && (taste('waehlen') || p.nurStart)) waehle(z, m, p, taste('start')); }
}

export function rechneMenues(z, eingaben) {
  const m = menueVon(z);
  if (!m) return;
  z.menue = m;
  if (z.phase === 'start') meldeAusbruch(z);
  bediene(z, m, eingaben);
  if (z.pause) z.pause.tiefer = m.seite !== 'pause';
}
