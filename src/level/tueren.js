// Türräume: Sind alle Lebenden drin, gehen die Türen zu und die Gegner tauchen in Wellen auf.
// Ist die letzte Welle besiegt, bleiben die Türen offen.
// z.tuerraeume: { raum, zustand, auf, welle, weiterAb, tueren: [{ zu, seit }] }
//   zustand  'wartet', 'kampf' oder 'frei'
//   auf      solange er wartet: Nummer der einen offenen Tür in raum.tueren
//   seit     Schritt, in dem diese Tür zuletzt auf- oder zuging, nur fürs Bild
import { lebende } from '../kern/schaden.js';
import { FELD } from './raster.js';
import { beginneWelle } from './auftritte.js';

export const SCHIEBEN = 14;            // Schritte, bis eine Tür ganz auf oder zu ist
export const PAUSE = 30;               // Schritte vom Schließen bis zur ersten Welle und zwischen zwei Wellen
const VOR_TUER = 170;                  // so nah kommt man von außen heran, bis eine Tür aufgeht
const DICK = 32, STUECK = 100;

export const raumVon = (z, id) => z.welt.raeume.find((r) => r.id === id);
const plan = (z, t) => z.welt.tuerraeume.find((p) => p.raum === t.raum);
const innerhalb = (r, o, rand = 0) => o.x >= r.x + rand && o.x <= r.x + r.b - rand && o.y >= r.y + rand && o.y <= r.y + r.h - rand;

// Eine geschlossene Tür sind zwei hauchdünne Wände an ihren beiden Seiten. So hält sie alles auf wie eine
// Wand, aber der Boden wird nicht als Wand gemalt. Kurze Stücke, damit der Kern keine Wandlampen daran hängt.
export function tuerwaende(t, tuer) {
  const quer = t.seite % 2, lang = quer ? t.b : t.h, teile = Math.ceil(lang / STUECK), waende = [];
  for (const tief of [(FELD - DICK) / 2, (FELD + DICK) / 2]) {
    for (let i = 0; i < teile; i++) {
      const a = (lang * i) / teile, l = lang / teile;
      const w = quer ? { x: t.x + a, y: t.y + tief, b: l, h: 0 } : { x: t.x + tief, y: t.y + a, b: 0, h: l };
      waende.push({ ...w, ecken: [{ x: w.x, y: w.y }, { x: w.x + w.b, y: w.y + w.h }], tuer });
    }
  }
  return waende;
}

function stelleTuer(z, t, i, zu) {
  if (t.tueren[i].zu === zu) return;
  const name = `${t.raum}/${i}`;
  t.tueren[i] = { zu, seit: z.schritt };
  // Immer ein neues Array, damit Kollision und Wegsuche es merken
  z.welt.waende = zu ? [...z.welt.waende, ...tuerwaende(raumVon(z, t.raum).tueren[i], name)] : z.welt.waende.filter((w) => w.tuer !== name);
}

export function stelleTuerenAuf(z) {
  z.auftritte = [];
  z.tuerraeume = (z.welt.tuerraeume ?? []).map(({ raum, eingang }) => ({
    raum, zustand: 'wartet', auf: eingang, welle: 0, weiterAb: 0, tueren: raumVon(z, raum).tueren.map(() => ({ zu: false, seit: 0 })),
  }));
  for (const t of z.tuerraeume) {
    t.tueren.forEach((_, i) => { if (i !== t.auf) stelleTuer(z, t, i, true); });
    for (const tuer of t.tueren) tuer.seit = z.schritt - SCHIEBEN;
  }
}

// Der Platz direkt vor einer Tür, außerhalb des Raums
function davor({ x, y, b, h, seite }) {
  return [
    { x: x + b, y, b: VOR_TUER, h }, { x, y: y + h, b, h: VOR_TUER }, { x: x - VOR_TUER, y, b: VOR_TUER, h }, { x, y: y - VOR_TUER, b, h: VOR_TUER },
  ][seite];
}

function warte(z, t) {
  const r = raumVon(z, t.raum), da = lebende(z.spieler);
  if (!da.length) return;
  if (da.every((s) => innerhalb(r, s, s.radius))) {
    t.tueren.forEach((_, i) => stelleTuer(z, t, i, true));
    t.zustand = 'kampf';
    t.weiterAb = z.schritt + PAUSE;
    return;
  }
  // Kommt jemand von einer anderen Seite, geht diese Tür auf und die bisherige zu. Es ist immer nur eine offen,
  // und solange jemand im Raum oder in der Tür ist, wechselt sie nicht. Sonst käme man einzeln hindurch.
  if (da.some((s) => [r, r.tueren[t.auf]].some((o) => o && innerhalb(o, s, -s.radius)))) return;
  const jemandVor = (i) => da.some((s) => innerhalb(davor(r.tueren[i]), s));
  if (!r.tueren.length || jemandVor(t.auf)) return;       // offene Bereiche in anderen Biomen haben vielleicht gar keine Tür
  const neu = r.tueren.findIndex((tuer, i) => i !== t.auf && !tuer.aufzug && jemandVor(i));
  if (neu < 0) return;
  stelleTuer(z, t, t.auf, true);
  stelleTuer(z, t, neu, false);
  t.auf = neu;
}

function kaempfe(z, t) {
  const r = raumVon(z, t.raum), { wellen } = plan(z, t);
  const nochWer = z.auftritte.some((a) => a.raum === t.raum && !a.da) || lebende(z.gegner).some((g) => innerhalb(r, g));
  if (nochWer && t.welle > 0) {                      // die erste Welle wartet nicht auf Gegner, die mit hineingekommen sind
    t.weiterAb = z.schritt + PAUSE;
    return;
  }
  if (t.welle < wellen.length) {
    if (z.schritt >= t.weiterAb) beginneWelle(z, t.raum, wellen[t.welle++]);
    return;
  }
  t.zustand = 'frei';
  t.tueren.forEach((_, i) => stelleTuer(z, t, i, false));
}

export function pruefeTueren(z) {
  for (const t of z.tuerraeume) {
    if (t.zustand === 'wartet') warte(z, t);
    else if (t.zustand === 'kampf') kaempfe(z, t);
  }
}

// Ist in diesem Raum noch ein Kampf offen? Dann darf der Aufzug nicht fahren.
export const nochZu = (z, raum) => z.tuerraeume.some((t) => t.raum === raum && t.zustand !== 'frei');
