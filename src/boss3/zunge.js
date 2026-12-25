// Angriff 3: Er bricht unter einem Spieler hervor und schießt mit der Zunge. Wen sie trifft, den umwickelt sie und zieht ihn
// zum Maul. Der andere schießt auf die Zunge, bis sie loslässt, sonst beißt er zu. Allein befreit man sich selbst.
// Die Zunge besteht für Treffer aus vielen kleinen Gegnern, ihre Leben stehen gemeinsam in b.zunge.leben.
import { lebende, neuerGegner, verletze } from '../kern/schaden.js';
import { innen } from './arena.js';
import { lebt, setzeKopf, ton } from './hilfen.js';
import { ruheKopf } from './schlaege.js';
import { ZUNGE } from './zahlen.js';
import { ZUNGENTEIL, abstand, drehe, mische, richtung, sanft, wechsle, weiter } from './zustand.js';

const TEIL = 40;                               // Abstand zwischen zwei Teilen
export const mund = (b) => weiter(b.kopf, b.blick, 30);

export const gefangener = (z) => (z.sandwurm?.zunge?.tut === 'haelt' ? z.sandwurm.zunge.wen : null);
const allein = (z) => lebende(z.spieler).length < 2;

export function beginneZunge(z, b) {
  b.zunge = null;
  b.bleibtBis = null;
  wechsle(z, b, 'zunge');
}

function lasseLos(z, b, bleibt) {
  Object.assign(b.zunge, { tut: 'zurueck', seit: z.schritt, wen: null, ende: b.zunge.lang });
  b.bleibtBis = z.schritt + bleibt;
  stelleTeile(z, b);
}

function fange(z, b, s) {
  const leben = allein(z) ? ZUNGE.lebenAllein : ZUNGE.leben;
  Object.assign(b.zunge, { tut: 'haelt', seit: z.schritt, wen: s.id, leben, voll: leben, weit: abstand(b.kopf, s), von: { x: s.x, y: s.y } });
  ton(z, 'umwickelt', s);
}

// Setzt die treffbaren Teile zwischen Maul und Gefangenen, überzählige verschwinden.
function stelleTeile(z, b) {
  const l = b.zunge, da = z.gegner.filter((g) => g.art === ZUNGENTEIL);
  const n = l?.tut === 'haelt' ? Math.max(1, Math.floor((l.lang - 50) / TEIL)) : 0;
  for (let i = 0; i < n; i++) {
    const p = weiter(mund(b), l.r, 25 + i * TEIL), g = da[i];
    if (g) { g.x = p.x; g.y = p.y; } else neuerGegner(z, { art: ZUNGENTEIL, ...p, radius: 17, leben: 1e6 });
  }
  if (da.length > n) { const weg = new Set(da.slice(n).map((g) => g.id)); z.gegner = z.gegner.filter((g) => !weg.has(g.id)); }
  if (!n || allein(z)) return;
  // Die Schüsse des Gefangenen fliegen durch die Zunge hindurch.
  const ids = z.gegner.filter((g) => g.art === ZUNGENTEIL).map((g) => g.id);
  for (const s of z.geschosse) if (s.von === l.wen) for (const id of ids) if (!s.schon.includes(id)) s.schon.push(id);
}

export function trifftZunge(z, b, ziel, weg, von) {
  ziel.leben = ziel.maxLeben;
  const l = b.zunge;
  if (l?.tut !== 'haelt' || (von === l.wen && !allein(z))) return;
  l.leben -= weg;
  l.getroffenAm = z.schritt;
}

function beisse(z, b, g, s) {
  ton(z, 'biss', s);
  s.schonBis = 0;
  s.schild = null;
  verletze(z, s, 1e6, g.id);
  b.bissAm = z.schritt;
}

function haelt(z, b, g, seit) {
  const l = b.zunge, s = lebt(z, l.wen);
  if (!s) { lasseLos(z, b, ZUNGE.danachBleibt); return; }
  if (allein(z)) l.leben = Math.min(l.leben, ZUNGE.lebenAllein);           // der andere ist tot oder weg
  if (l.leben <= 0) { ton(z, 'zungeLos', s); lasseLos(z, b, ZUNGE.danachBleibt); return; }
  const weit = l.weit + (95 - l.weit) * Math.min(1, seit / ZUNGE.bissNach), ort = weiter(b.kopf, l.r, weit);
  if (s.sprint) s.sprint = null;
  s.x = ort.x; s.y = ort.y;
  l.lang = Math.max(20, weit - 30);
  if (seit % 45 === 0) ton(z, 'ziehen', s);
  if (seit < ZUNGE.bissNach) return;
  beisse(z, b, g, s);
  lasseLos(z, b, ZUNGE.danachBleibt);
}

function fliegt(z, b) {
  const l = b.zunge;
  l.lang += ZUNGE.tempo;
  const spitze = weiter(mund(b), l.r, l.lang);
  const s = lebende(z.spieler).find((o) => z.schritt >= o.schonBis && abstand(o, spitze) < o.radius + ZUNGE.radius);
  if (s) { l.r = richtung(b.kopf, s, l.r); b.blick = l.r; fange(z, b, s); return; }
  if (l.lang >= ZUNGE.lang || !innen(spitze, 4)) lasseLos(z, b, ZUNGE.danebenBleibt);
}

// Gibt true zurück, wenn der Angriff vorbei ist.
export function rechneZunge(z, b, g, seit) {
  const l = b.zunge;
  if (!l && b.bleibtBis === null) {
    if (seit < ZUNGE.zielt - ZUNGE.fest) {
      const s = lebt(z, b.ziel) ?? lebende(z.spieler)[0];
      if (s) b.blick = drehe(b.blick, richtung(b.loch, s, b.blick), 0.22);
    }
    const ort = weiter(b.loch, b.blick, 140 - 45 * sanft((seit - ZUNGE.zielt + ZUNGE.fest) / ZUNGE.fest));
    setzeKopf(b, g, mische(b.kopf, ort, 0.3), 20);
    if (seit >= ZUNGE.zielt) { b.zunge = { tut: 'fliegt', seit: z.schritt, lang: 0, r: { ...b.blick }, wen: null, getroffenAm: null }; ton(z, 'zunge', b.kopf); }
  } else if (l) {
    const ort = weiter(b.loch, b.blick, 140);
    setzeKopf(b, g, mische(b.kopf, ort, 0.2), 14);
    if (l.tut === 'fliegt') fliegt(z, b);
    else if (l.tut === 'haelt') haelt(z, b, g, z.schritt - l.seit);
    else { l.lang = l.ende * (1 - (z.schritt - l.seit) / ZUNGE.zurueck); if (l.lang <= 0) b.zunge = null; }
  } else ruheKopf(z, b, g);
  stelleTeile(z, b);
  return b.bleibtBis !== null && !b.zunge && z.schritt >= b.bleibtBis;
}
export function loescheZunge(z, b) { b.zunge = null; z.gegner = z.gegner.filter((g) => g.art !== ZUNGENTEIL); }
