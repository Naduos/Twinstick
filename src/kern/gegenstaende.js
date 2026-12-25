// So wird ein Gegenstand beschrieben: Standardwaffe, Tools und Erweiterungen.
//
// Jede Sorte meldet sich einmal mit gegenstand('raketenwerfer', {...}) an:
//   name       steht am Boden und in den Menüs
//   art        'standardwaffe', 'schulter', 'ruecken' oder 'erweiterung'
//   keywords   Liste aus KEYWORDS. Eine Erweiterung passt, wenn sie eines davon mit dem Gegenstand gemeinsam hat
//   werte      nur Waffen und Tools: Zahlen auf Stufe häufig, zum Beispiel { schaden: 40, pause: 180 }
//   besser     welche Werte mit der Seltenheit besser werden: { schaden: 'mehr', pause: 'weniger' }
//   mehr       nur Erweiterungen: Anteil, der dazukommt, { schaden: 0.2 } = 20 % mehr, { pause: -0.1 } = 10 % weniger.
//              Seltene Erweiterungen wirken von selbst stärker
//              Ist ein Wert eine Liste, sammelt sie: Jede Erweiterung hängt ihre Zahl aus dazu an, statt sie zu addieren
//   dazu       nur Erweiterungen: feste Zahl, die dazukommt, { geschosse: 1 }.
//              Oder eine Zahl pro Seltenheit, von häufig bis legendär: { abprallen: [1, 1, 2, 3] }
//   mal        nur Erweiterungen: Faktor ganz am Ende, { schussrate: 0.3 } = 70 % weniger als mit allen anderen
//              zusammen. Bei jeder Seltenheit gleich, andere Erweiterungen heben ihn nicht auf
//   einzeln    nur Erweiterungen: true = steckt höchstens einmal in jedem Gegenstand, siehe stecktSchon()
//   nurZuZweit nur Erweiterungen: true = kommt allein gespielt nicht als Fund vor, siehe findbareSorten()
//   gibt       nur Erweiterungen: Keywords, die der Gegenstand dazubekommt, solange sie darin steckt
//   zusammen   nur Erweiterungen: (stufen) => Anteile wie bei mehr, für alle gleichen in einem Gegenstand zusammen.
//              stufen ist ihre Seltenheit von 0 (häufig) bis 3 (legendär). Der Faktor der Seltenheit zählt hier nicht
//   teile      Funktion mit dem Bild, wie in pixel/figur.js. teile() ist das Bild in Ruhe, auch am Boden.
//              teile(nr) ist Bild nr der Animation
//   animation  freiwillig: (z, s, g) => nr sagt, welches Bild der Spieler s gerade zeigt, 0 = in Ruhe
//
// Im Spielstand steht nur { id, sorte, seltenheit, erweiterungen: [...] }, das ist reines JSON.
import { neueId } from './schaden.js';

export const KEYWORDS = {
  projektil: 'Projektil', schaden: 'Schaden', cooldown: 'Cooldown',
  explosion: 'Explosion', flaeche: 'Fläche', dauer: 'Dauer', leben: 'Leben',
};

// slots: so viele Erweiterungen passen hinein. faktor: so viel besser sind die Werte. farbe: Reihe aus farben.js
export const SELTENHEITEN = {
  haeufig: { name: 'Häufig', slots: 2, faktor: 1, farbe: 'metall' },
  selten: { name: 'Selten', slots: 3, faktor: 1.25, farbe: 'gruen' },
  meisterlich: { name: 'Meisterlich', slots: 4, faktor: 1.5, farbe: 'violett' },
  legendaer: { name: 'Legendär', slots: 5, faktor: 1.75, farbe: 'gelb' },
};
const STUFEN = Object.keys(SELTENHEITEN);

// Alle Slots eines Roboters. art: was hineinpasst, taste: womit man es auslöst (Name aus eingabe/format.js).
export const SLOTS = {
  standardwaffe: { art: 'standardwaffe', taste: null },
  schulterL: { art: 'schulter', taste: 'schulterL' },
  schulterR: { art: 'schulter', taste: 'schulterR' },
  ruecken: { art: 'ruecken', taste: null },
};
export const leereSlots = () => Object.fromEntries(Object.keys(SLOTS).map((s) => [s, null]));

const ARTEN = ['standardwaffe', 'schulter', 'ruecken', 'erweiterung'];
const KLEINSTER_ANTEIL = 0.1;          // weiter kann kein Wert sinken, egal wie viele Erweiterungen darin stecken
const sorten = new Map();

export function gegenstand(sorte, b) {
  if (sorten.has(sorte)) throw new Error(`Gegenstand "${sorte}" gibt es schon`);
  if (!ARTEN.includes(b.art)) throw new Error(`Gegenstand "${sorte}": art "${b.art}" gibt es nicht`);
  for (const k of [...b.keywords, ...(b.gibt ?? [])]) if (!KEYWORDS[k]) throw new Error(`Gegenstand "${sorte}": Keyword "${k}" gibt es nicht`);
  sorten.set(sorte, { werte: {}, besser: {}, mehr: {}, dazu: {}, mal: {}, gibt: [], ...b });
}

export function beschreibung(g) {
  const b = sorten.get(g.sorte);
  if (!b) throw new Error(`Gegenstand "${g.sorte}" ist nicht angemeldet`);
  return b;
}

// Namen aller Sorten, auf Wunsch nur einer Art
export const alleSorten = (art = null) => [...sorten.keys()].filter((s) => !art || sorten.get(s).art === art);

// Was gerade gefunden werden kann: allein gespielt nichts, was nur zu zweit etwas bringt
export const findbareSorten = (z, art) => alleSorten(art).filter((s) => z.spieler.length > 1 || !sorten.get(s).nurZuZweit);

export function neuerGegenstand(z, sorte, seltenheit = 'haeufig') {
  if (!SELTENHEITEN[seltenheit]) throw new Error(`Seltenheit "${seltenheit}" gibt es nicht`);
  const g = { id: neueId(z), sorte, seltenheit, erweiterungen: [] };
  beschreibung(g);                     // meldet einen Schreibfehler sofort
  return g;
}

export const passtInSlot = (g, slot) => beschreibung(g).art === SLOTS[slot].art;

// Alle Keywords, auch die von eingebauten Erweiterungen
export const keywordsVon = (g) => [...new Set([...beschreibung(g).keywords, ...(g.erweiterungen ?? []).flatMap((e) => beschreibung(e).gibt)])];

// Passt die Erweiterung vom Keyword her? Ob noch ein Platz frei ist, sagt freiePlaetze().
export function passtHinein(erweiterung, g) {
  const e = beschreibung(erweiterung), da = keywordsVon(g);
  return e.art === 'erweiterung' && beschreibung(g).art !== 'erweiterung' && e.keywords.some((k) => da.includes(k));
}

// Gibt es von einer Erweiterung nur eine pro Gegenstand, und steckt sie schon an einem anderen Platz als diesem?
// Mit platz ist gefragt, ob sie die Erweiterung dort ersetzen darf, ohne platz, ob sie dazukommen darf.
export const stecktSchon = (erweiterung, g, platz = -1) =>
  !!beschreibung(erweiterung).einzeln && g.erweiterungen.some((e, i) => i !== platz && e.sorte === erweiterung.sorte);

// Die Standardwaffe bekommt später Plätze dazu, sie stehen dann in g.plaetze.
export const plaetzeVon = (g) => (beschreibung(g).art === 'erweiterung' ? 0 : g.plaetze ?? SELTENHEITEN[g.seltenheit].slots);
export const freiePlaetze = (g) => plaetzeVon(g) - g.erweiterungen.length;

// Anteile aller Erweiterungen, die zusammen gerechnet werden: eine Liste mit { wert: anteil } pro Sorte
function gemeinsame(g) {
  return [...new Set(g.erweiterungen.map((e) => e.sorte))].filter((sorte) => beschreibung({ sorte }).zusammen)
    .map((sorte) => beschreibung({ sorte }).zusammen(g.erweiterungen.filter((e) => e.sorte === sorte).map((e) => STUFEN.indexOf(e.seltenheit))));
}

// Fertige Werte mit Seltenheit und allen Erweiterungen. Gleiche Erweiterungen addieren sich.
// Eine Erweiterung wirkt nur auf Werte, die der Gegenstand hat. Was es noch nicht gibt, mit 0 angeben.
export function werteVon(g) {
  const { werte, besser } = beschreibung(g), { faktor } = SELTENHEITEN[g.seltenheit], fertig = {}, zusammen = gemeinsame(g);
  for (const [name, wert] of Object.entries(werte)) {
    if (Array.isArray(wert)) {
      fertig[name] = [...wert, ...g.erweiterungen.filter((e) => beschreibung(e).dazu[name]).map((e) => beschreibung(e).dazu[name][STUFEN.indexOf(e.seltenheit)])];
      continue;
    }
    let anteil = zusammen.reduce((summe, a) => summe + (a[name] ?? 0), 1), dazu = 0, mal = 1;
    for (const e of g.erweiterungen) {
      const b = beschreibung(e), d = b.dazu[name] ?? 0;
      anteil += (b.mehr[name] ?? 0) * SELTENHEITEN[e.seltenheit].faktor;
      dazu += Array.isArray(d) ? d[STUFEN.indexOf(e.seltenheit)] : d;
      mal *= b.mal[name] ?? 1;
    }
    const grund = besser[name] === 'mehr' ? wert * faktor : besser[name] === 'weniger' ? wert / faktor : wert;
    fertig[name] = grund * Math.max(KLEINSTER_ANTEIL, anteil) + dazu;
    if (mal !== 1) fertig[name] *= mal;
  }
  return fertig;
}
