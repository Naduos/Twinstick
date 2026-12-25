// Malt Tür und Lampen am Ausgang, das Abdunkeln und die Levelnummer.
import { SICHT_B, SICHT_H } from '../kern/werte.js';
import { bossVon } from '../kern/bosse.js';
import { karteOffen } from '../kern/grossekarte.js';
import { station } from '../kern/run.js';
import { lebende } from '../kern/schaden.js';
import { UMRISS } from '../kern/pixel/farben.js';
import { maleText } from '../kern/pixel/schrift.js';
import { DUNKEL, DUNKEL_AB, HELL, TUER_ZU, ausgangsaufzug, imAufzug, raumLeer, seitAbfahrt } from './abfahrt.js';
import { inArena } from './arena.js';
import { biomDaten } from './biome.js';
import { maleEinrichtung } from './bilder/index.js';

const LAMPENABSTAND = 48;
const NUMMER_GROSS = 120, NUMMER_WEG = 20;           // Schritte, die "Level 2" groß im Bild steht, und zum Ausblenden
const KLEIN = { x: SICHT_B - 123, y: 226 };          // mittig unter der Minimap
const OHNE_MINIMAP = 32;

const imBild = (bild, a) => a.x < bild.links + SICHT_B + 100 && a.x + a.b > bild.links - 100 && a.y < bild.oben + SICHT_H + 100 && a.y + a.h > bild.oben - 100;

// Eine Lampe pro lebendem Spieler an der Wand gegenüber der Tür
export function lampen(z, a) {
  const leer = raumLeer(z, a), da = lebende(z.spieler);
  const raus = a.seite < 2 ? 1 : -1, quer = a.seite % 2;
  const mx = a.x + a.b / 2, my = a.y + a.h / 2;
  return da.map((s, i) => {
    const neben = (i - (da.length - 1) / 2) * LAMPENABSTAND;
    return {
      x: quer ? mx + neben : mx + raus * (a.b / 2 + 16),
      y: quer ? my + raus * (a.h / 2 + 16) : my + neben,
      art: !leer ? 'lampeRot' : imAufzug(a, s) ? 'lampeAn' : 'lampeAus',
    };
  });
}

// Wie weit die Aufzugtür zu ist, 0 bis 1
export function tuerZu(z, a) {
  const seit = seitAbfahrt(z), teil = (schritte) => Math.min(1, schritte / TUER_ZU);
  if (seit !== null) return teil(seit);
  if (!inArena(a)) return 0;
  return z.level.aufzugAuf === null ? 1 : 1 - teil(z.schritt - z.level.aufzugAuf);
}

export function maleAusgang(ctx, z, bild) {
  const a = ausgangsaufzug(z);
  if (!a || a.loch || !imBild(bild, a)) return;
  const eigen = biomDaten(z).uebergang?.oben;
  if (eigen) { ctx.save(); eigen(ctx, z, a, { zu: tuerZu(z, a), lampen: lampen(z, a) }); ctx.restore(); return; }
  for (const l of lampen(z, a)) maleEinrichtung(ctx, l.art, l.x, l.y);
  const zu = tuerZu(z, a);
  if (!zu) return;
  // Zwei Hälften fahren aus der Wand in die Mitte der Öffnung.
  const t = a.tuer, quer = a.seite % 2, breit = quer ? t.b : t.h;
  const weg = (1 - zu) * (breit / 2);
  ctx.beginPath(); ctx.rect(t.x, t.y, t.b, t.h); ctx.clip();
  for (const s of [-1, 1]) {
    const v = s * (breit / 4 + weg), x = t.x + t.b / 2, y = t.y + t.h / 2;
    maleEinrichtung(ctx, 'aufzugtuer', quer ? x + v : x, quer ? y : y + v, (quer ? 0 : 1) + (s > 0 ? 2 : 0));
  }
}

export function dunkelheit(z) {
  const seit = seitAbfahrt(z);
  if (seit !== null) return Math.min(1, Math.max(0, (seit - DUNKEL_AB) / (DUNKEL - 6 - DUNKEL_AB)));
  return z.phase !== 'start' && z.level.nummer > 1 ? Math.max(0, 1 - (z.schritt - z.level.seit) / HELL) : 0;
}

export function maleDunkel(ctx, z) {
  const wieviel = dunkelheit(z);
  if (!wieviel) return;
  ctx.globalAlpha = wieviel;
  ctx.fillStyle = UMRISS;
  ctx.fillRect(0, 0, SICHT_B, SICHT_H);
}

// In der Arena steht statt der Nummer der Name des Bosses.
export const levelname = (z) => (z.welt.boss ? bossVon(z.welt.boss).name : `Level ${z.level.nummer}`);

// Im ersten Level eines Abschnitts steht der Name des Bioms darüber.
export const abschnittsname = (z) => (z.welt.boss || station(z).level > 1 ? null : biomDaten(z).name ?? null);

export function maleNummer(ctx, z) {
  if (z.phase === 'start' || !z.welt.aufzuege) return;
  const text = levelname(z), seit = z.schritt - z.level.seit;
  maleText(ctx, text, KLEIN.x, z.welt.raeume && !karteOffen(z) ? KLEIN.y : OHNE_MINIMAP);
  if (seit >= NUMMER_GROSS || z.phase === 'verloren') return;
  ctx.globalAlpha = Math.min(1, (NUMMER_GROSS - seit) / NUMMER_WEG);
  maleText(ctx, text, SICHT_B / 2, SICHT_H / 2 - 170, 'mint', 5);       // knapp über dem Aufzug
  const biom = abschnittsname(z);
  if (biom) maleText(ctx, biom, SICHT_B / 2, SICHT_H / 2 - 266, 'gelb', 3);
}
