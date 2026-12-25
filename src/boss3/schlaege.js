// Angriff 2: Aus der Mitte schlägt er mit dem Kopf abwechselnd nach den Spielern. Danach bleibt der Kopf draußen,
// und sein Schwanz bricht an vielen Stellen aus dem Boden.
import { lebende, verletze } from '../kern/schaden.js';
import { zufall, zufallGanz } from '../kern/zufall.js';
import { MITTE, hinein, platzBis } from './arena.js';
import { abwechselnd, krach, naechster, setzeKopf, staub, ton, triffImKreis } from './hilfen.js';
import { brichAuf } from './koerper.js';
import { SCHLAG, SCHWANZ } from './zahlen.js';
import { abstand, drehe, mische, richtung, sanft, wechsle, weiter } from './zustand.js';

export const RUHE = 190;
const HINTEN = -34;

export function beginneSchlaege(z, b) {
  b.schlag = { nr: 0, von: zufallGanz(z.zufall, SCHLAG.von, SCHLAG.bis) };
  wechsle(z, b, 'schlaege');
  ziele(z, b);
}
function ziele(z, b) {
  const s = abwechselnd(z, b), r = s ? richtung(b.loch, s, b.blick) : b.blick;
  b.schlag = { ...b.schlag, nr: b.schlag.nr + 1, ab: z.schritt, r, lang: platzBis(b.loch, r, 70, SCHLAG.lang), start: { ...b.kopf } };
}
export const RUNDE = SCHLAG.warnung + SCHLAG.schlag + SCHLAG.liegt + SCHLAG.zurueck;

function klatsche(z, b, g) {
  const { r, lang } = b.schlag, ende = weiter(b.loch, r, lang);
  krach(z, b, ende, 'schlag', 13);
  staub(z, b, weiter(b.loch, r, lang * 0.55), 90);
  for (const s of lebende(z.spieler)) {
    const dx = s.x - b.loch.x, dy = s.y - b.loch.y, laengs = dx * r.x + dy * r.y, quer = Math.abs(dy * r.x - dx * r.y);
    if (laengs > 0 && laengs < lang + 100 && quer < SCHLAG.halb + s.radius * 0.4) verletze(z, s, SCHLAG.schaden, g.id);
  }
}

export function rechneSchlaege(z, b, g) {
  const s = b.schlag, t = z.schritt - s.ab, { warnung, schlag, liegt, zurueck } = SCHLAG;
  const hinten = weiter(b.loch, s.r, HINTEN), vorn = weiter(b.loch, s.r, s.lang), ruhe = weiter(b.loch, s.r, RUHE);
  b.blick = drehe(b.blick, s.r, 0.16);
  if (t < warnung) setzeKopf(b, g, mische(s.start, hinten, sanft(t / (warnung - 4))), s.start.hoch + (70 - s.start.hoch) * sanft(t / warnung));
  else if (t < warnung + schlag) { const u = (t - warnung + 1) / schlag; b.blick = s.r; setzeKopf(b, g, mische(hinten, vorn, u * u), 70 * (1 - u * u), 0); }
  else if (t < warnung + schlag + liegt) setzeKopf(b, g, vorn, 0, 12);
  else setzeKopf(b, g, mische(vorn, ruhe, sanft((t - warnung - schlag - liegt) / zurueck)), 20, 20);
  if (t === warnung + schlag - 1) klatsche(z, b, g);
  if (t < RUNDE) return;
  if (s.nr < s.von) { ziele(z, b); return; }
  b.schlag = null;
  b.nochSchwaenze = zufallGanz(z.zufall, SCHWANZ.von, SCHWANZ.bis);
  b.naechsterSchwanz = z.schritt + 10;
  wechsle(z, b, 'schwanz');
}

// Der Kopf ragt aus dem Loch, pendelt und schaut zum nächsten Spieler.
export function ruheKopf(z, b, g, folgt = 0.05) {
  const s = naechster(z, b.loch);
  if (s) b.blick = drehe(b.blick, richtung(b.loch, s, b.blick), folgt);
  const quer = ((z.schritt % 120) / 60 - 1) ** 2 * 24 - 8, ort = weiter(b.loch, b.blick, RUHE);
  setzeKopf(b, g, mische(b.kopf, { x: ort.x - b.blick.y * quer, y: ort.y + b.blick.x * quer }, 0.12), b.kopf.hoch + (22 - b.kopf.hoch) * 0.1);
}

function stelleFuerSchwanz(z, b) {
  if (b.nochSchwaenze % 2 === 0) { const s = abwechselnd(z, b); if (s) return hinein(s, 45); }
  for (let i = 0; i < 60; i++) {
    const p = { x: 80 + zufall(z.zufall) * 1120, y: 80 + zufall(z.zufall) * 570 };
    if (abstand(hinein(p, 60), p) < 1 && abstand(p, b.loch) > 230 && abstand(p, b.kopf) > 200 && !b.schwaenze.some((q) => abstand(p, q) < 130)) return p;
  }
  return { x: MITTE.x, y: 610 };
}

export function rechneSchwaenze(z, b, g) {
  for (const p of b.schwaenze) {
    if (z.schritt !== p.trifft) continue;
    brichAuf(z, b, p, true);
    staub(z, b, p, 60);
    ton(z, 'schwanz', p);
    triffImKreis(z, p, SCHWANZ.radius, SCHWANZ.schaden, g.id);
  }
  b.schwaenze = b.schwaenze.filter((p) => z.schritt < p.trifft + SCHWANZ.bleibt);
}

// Gibt true zurück, wenn der letzte Schwanz wieder weg ist.
export function rechneSchwanz(z, b, g) {
  ruheKopf(z, b, g);
  if (b.nochSchwaenze && z.schritt >= b.naechsterSchwanz) {
    const p = stelleFuerSchwanz(z, b), w = zufall(z.zufall) * 2 - 1;
    b.schwaenze.push({ x: p.x, y: p.y, r: { x: w, y: -Math.sqrt(1 - w * w) }, trifft: z.schritt + SCHWANZ.warnung });
    ton(z, 'beben', p);
    b.nochSchwaenze--;
    b.naechsterSchwanz = z.schritt + SCHWANZ.abstand;
  }
  return !b.nochSchwaenze && !b.schwaenze.length;
}
