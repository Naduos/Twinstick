// Bedienung aller Menüs. Beide Spieler steuern dieselbe Auswahl, nur "Bereit" vor einem Online-Run drückt jeder für sich.
//
// z.menue ist null, solange nichts offen ist, sonst:
//   seite    eine aus seiten.js
//   wahl     der wievielte Menüpunkt ausgewählt ist
//   vorher   { seite, wahl }: dorthin geht es zurück, oder null
//   was      nur bei der Nachfrage: 'neuerRun' oder 'menue'
//   code, seit, bereit   nur für online: eingegebener Code, Schritt beim Öffnen der Seite, wer bereit ist
//   wer, slot, stelle, stufe, zurWahl, entwickler   nur im Entwicklermenü, siehe ../entwickler/seiten.js
//   werSt, waffe, zurZeile   nur in der Aufschlüsselung, siehe statistik.js
//   zeiger   wo die Maus zuletzt war. Nur eine bewegte Maus ändert die Auswahl
import { ENDE_AB } from '../../kern/lauf.js';
import { PIXEL } from '../../kern/pixel/bilder.js';
import { melde } from '../../kern/systeme.js';
import { gleicheAb, hoereZu, rechneRaum, tippe, trifft } from './onlineseiten.js';
import { SEITEN } from './seiten.js';
import { DURCHBRUCH, STOSS } from './szene/szene.js';

const neu = (seite) => ({ seite, wahl: 0, vorher: null, was: null, zeiger: null });

// Welches Menü gerade zu sehen ist, oder null
export function menueVon(z) {
  if (z.menue) return z.menue;
  if (z.phase === 'start') return neu(z.online ? 'bereit' : 'haupt');
  if (z.pause?.taste) return neu('pause');
  if ((z.phase === 'verloren' || z.phase === 'gewonnen') && z.still >= ENDE_AB) return neu('ende');
  return null;
}

function waehle(z, m, p, mitStart) {
  if (p.nurStart && !mitStart) return;
  p.tun?.(z, m);
}

// Der nächste Punkt in einer Richtung. Am Rand geht es auf der anderen Seite weiter.
export function nachbar(punkte, wahl, dx, dy) {
  const mitte = (p) => ({ x: p.x + p.b / 2, y: p.y + p.h / 2 }), von = mitte(punkte[wahl]);
  let beste = wahl, wert = Infinity;
  punkte.forEach((p, i) => {
    const m = mitte(p), vor = (m.x - von.x) * dx + (m.y - von.y) * dy, daneben = Math.abs((m.x - von.x) * dy) + Math.abs((m.y - von.y) * dx);
    if (vor === 0 || (dx && daneben > p.h / 2)) return;
    const w = (vor > 0 ? vor : 1000 + vor) + daneben * 0.5;
    if (w < wert) { wert = w; beste = i; }
  });
  return beste;
}

function bewegeMitTasten(z, m, seite, punkte, taste) {
  if (seite.flaeche) {
    if (!punkte.length) return;
    const dx = (taste('rechts') ? 1 : 0) - (taste('links') ? 1 : 0), dy = (taste('runter') ? 1 : 0) - (taste('hoch') ? 1 : 0);
    if (dx) m.wahl = nachbar(punkte, m.wahl, dx, 0);
    if (dy) m.wahl = nachbar(punkte, m.wahl, 0, dy);
    return;
  }
  const weiter = taste('runter') || (seite.quer && taste('rechts')), zurueck = taste('hoch') || (seite.quer && taste('links'));
  if (punkte.length && weiter !== zurueck) m.wahl = (m.wahl + (weiter ? 1 : punkte.length - 1)) % punkte.length;
  const p = punkte[m.wahl], seitlich = (taste('rechts') ? 1 : 0) - (taste('links') ? 1 : 0);
  if (seitlich) p?.seitlich?.(z, seitlich);
}

// Gibt true zurück, wenn etwas angeklickt wurde.
function bedieneMitMaus(z, m, punkte, eingaben) {
  for (const [platz, e] of eingaben.entries()) {
    if (!e?.zeiger) continue;
    const x = e.zeiger.x / PIXEL, i = punkte.findIndex((p) => trifft(p, e.zeiger));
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
function meldeAusbruch(z, m) {
  // Wer einen Raum öffnet, spielt noch nicht mit, sein Roboter bricht aber schon aus.
  const wer = m.seite === 'warten' ? [{ id: 0, platz: 0, dabeiSeit: m.seit }] : z.spieler;
  for (const s of wer) {
    const seit = z.still - s.dabeiSeit;
    if (seit === Math.round(STOSS * 60)) melde(z, 'gitterStoss', { spieler: s });
    if (seit === Math.round(DURCHBRUCH * 60)) melde(z, 'gitterBruch', { spieler: s });
  }
}

function bediene(z, m, eingaben) {
  const seite = SEITEN[m.seite], taste = (t) => z.neu.some((n) => n[t]);
  if (taste('zurueck') || (z.pause?.tiefer && taste('pause'))) { seite.zurueck?.(z, m); return; }
  const punkte = seite.punkte(z);
  m.wahl = Math.max(0, Math.min(m.wahl, punkte.length - 1));        // ein Punkt kann wegfallen, während das Menü offen ist
  bewegeMitTasten(z, m, seite, punkte, taste);
  const stelle = seite.flaeche || seite.schultern ? (taste('schulterR') ? 1 : 0) - (taste('schulterL') ? 1 : 0) : 0;
  if (stelle && punkte[m.wahl]?.seitlich) { punkte[m.wahl].seitlich(z, stelle); return; }
  if (bedieneMitMaus(z, m, punkte, eingaben)) return;
  if (taste('waehlen') || taste('start')) { const p = punkte[m.wahl]; if (p && (taste('waehlen') || p.nurStart)) waehle(z, m, p, taste('start')); }
}

export function rechneMenues(z, eingaben) {
  const m = menueVon(z);
  if (!m) return;
  z.menue = m;
  if (z.phase === 'start' && !z.online) gleicheAb(z, m);
  if (z.phase === 'start') meldeAusbruch(z, m);
  tippe(z, m);
  if (m.seite === 'bereit') rechneRaum(z, m, eingaben); else bediene(z, m, eingaben);
  hoereZu(m);
  if (z.pause) z.pause.tiefer = m.seite !== 'pause';
}
