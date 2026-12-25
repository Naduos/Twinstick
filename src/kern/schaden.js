// Leben und Schaden für alles, was getroffen werden kann.
// Ein Ziel braucht: { id, team: 'spieler' | 'gegner', leben, maxLeben, tot }
import { melde } from './systeme.js';
import { SCHONZEIT } from './werte.js';
import { steckeEin } from './verbesserungen.js';
import { verstaerkt } from './herkunft.js';

export const neueId = (z) => z.naechsteId++;

// Ein Schild rundum mit eigenen Leben. Er verschwindet, wenn sie weg sind oder die Zeit um ist.
// dauer in Schritten. Ein neuer Schild ersetzt den alten.
export function gibSchild(z, ziel, { leben, dauer }) {
  ziel.schild = { rest: leben, voll: leben, bis: z.schritt + dauer, getroffenAm: null };
}

// Der Schild nimmt so viel, wie er kann. Gibt den Schaden zurück, der noch durchkommt.
function fangeAb(z, ziel, menge, von) {
  const { schild } = ziel;
  if (!schild) return menge;
  const gefangen = Math.min(schild.rest, menge);
  schild.rest -= gefangen;
  schild.getroffenAm = z.schritt;
  melde(z, 'schildGetroffen', { ziel, menge: gefangen, von });
  if (schild.rest <= 0) entferneSchild(z, ziel);
  return menge - gefangen;
}

export function entferneSchild(z, ziel) {
  ziel.schild = null;
  melde(z, 'schildWeg', { ziel });
}

// So viel mehr macht dieser Spieler gerade mit allem, auch mit Feuer, das schon brennt: s.mehrSchaden = 0.5 ist 50 % mehr.
// s.mehrSchadenDurch: wer das macht, für die Statistik
function staerke(z, menge, von, woher) {
  const s = z.spieler.find((p) => p.id === von), mal = 1 + (s?.mehrSchaden ?? 0), wer = s?.mehrSchadenDurch;
  if (mal === 1 || !woher || !wer) return { menge: menge * mal, woher };
  return { menge: menge * mal, woher: Array.isArray(woher) ? woher.map((w) => ({ ...w, woher: verstaerkt(w.woher, wer, mal) })) : verstaerkt(woher, wer, mal) };
}

// Zieht Leben ab. Gibt true zurück, wenn der Treffer gezählt hat.
// von: id des Angreifers (oder null), woher: Waffe und Erweiterungen für die Statistik, siehe herkunft.js
// Mit ziel.schutz = 0.25 bekommt ein Spieler 25 % weniger Schaden. Ein Schild fängt den Rest vorher ab. Ist der letzte Boss besiegt, nimmt kein Spieler mehr Schaden.
// Meldet 'getroffen' (weg: so viele Leben hat das Ziel wirklich verloren) und beim letzten Treffer zusätzlich 'gestorben'.
export function verletze(z, ziel, menge, von = null, woher = null) {
  if (ziel.tot || menge <= 0 || z.schritt < (ziel.schonBis ?? 0)) return false;
  const hilfen = z.entwickler?.hilfen;                       // Testhilfen, siehe entwickler.js
  if (ziel.team === 'gegner') ({ menge, woher } = staerke(z, menge, von, woher));
  if (hilfen?.einTreffer && ziel.team === 'gegner') menge = Math.max(menge, ziel.leben + (ziel.schild?.rest ?? 0));
  if (ziel.team === 'spieler') {
    if (z.run.siegAm !== null || hilfen?.unverwundbar) return false;
    menge = steckeEin(z, ziel, menge, von) * (1 - (ziel.schutz ?? 0));
    if (menge <= 0) return false;
    ziel.schonBis = z.schritt + SCHONZEIT;
  }
  menge = fangeAb(z, ziel, menge, von);
  if (menge <= 0) return true;
  const weg = Math.min(ziel.leben, menge);
  ziel.leben -= weg;
  melde(z, 'getroffen', { ziel, menge, weg, von, woher });
  if (ziel.leben === 0) {
    ziel.tot = true;
    melde(z, 'gestorben', { ziel, von });
  }
  return true;
}

// Fügt einen Gegner in z.gegner ein. art sagt, welcher Bereich ihn steuert und malt.
// Tote Gegner nimmt der Kern am Ende des Schritts selbst heraus.
export function neuerGegner(z, { art, x, y, radius, leben, ...eigenes }) {
  const g = { ...eigenes, id: neueId(z), team: 'gegner', art, x, y, altX: x, altY: y, radius, leben, maxLeben: leben, tot: false };
  z.gegner.push(g);
  return g;
}

export const lebende = (liste) => liste.filter((o) => !o.tot);
