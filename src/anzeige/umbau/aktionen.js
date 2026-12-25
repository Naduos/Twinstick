// Was ein Spieler im Umbau-Menü mit seiner Auswahl gerade tun kann. Regeln und Tastenzeile benutzen dieselbe Liste.
// Aktion: { text, tu, halten }. halten: Die Taste muss eine halbe Sekunde gedrückt bleiben, weil etwas verloren geht.
import { SLOTS, beschreibung, freiePlaetze, passtHinein, passtInSlot, stecktSchon } from '../../kern/gegenstaende.js';
import { melde } from '../../kern/systeme.js';
import { dabei, passtInZeile } from './masse.js';

const FEST = 'standardwaffe';          // bleibt immer am Roboter

export const spielerVon = (z, seite) => z.spieler.find((s) => s.platz === seite.platz);
export const fundVon = (z, seite) => (z.umbau.fund && z.umbau.bei === seite.platz ? z.umbau.fund.gegenstand : null);
export const istErweiterung = (g) => beschreibung(g).art === 'erweiterung';

// Kann der Fund in diesen Slot, egal ob gerade ein Platz frei ist?
export function passtDorthin(s, fund, slot) {
  if (istErweiterung(fund)) return !!s.slots[slot] && passtHinein(fund, s.slots[slot]);
  return slot !== FEST && passtInSlot(fund, slot);
}

// Welche eingebaute Erweiterung man zuerst zum Ersetzen anbietet. Passt der Fund nur einmal hinein, ist es die gleiche.
export const zuErsetzen = (fund, g) => (stecktSchon(fund, g) ? g.erweiterungen.findIndex((e) => e.sorte === fund.sorte) : 0);
export const passtDazu = (fund, g) => freiePlaetze(g) > 0 && !stecktSchon(fund, g);

// Womit man anfängt: erst freie Plätze, sonst der erste, der passt. stelle -1 = das Fenster selbst, ab 0 die Erweiterungen
export function vorschlag(s, fund) {
  const passend = fund ? Object.keys(SLOTS).filter((slot) => passtDorthin(s, fund, slot)) : [];
  if (!passend.length) return { slot: FEST, stelle: -1 };
  if (!istErweiterung(fund)) return { slot: passend.find((slot) => !s.slots[slot]) ?? passend[0], stelle: -1 };
  const frei = passend.find((slot) => passtDazu(fund, s.slots[slot]));
  return frei ? { slot: frei, stelle: s.slots[frei].erweiterungen.length } : { slot: passend[0], stelle: zuErsetzen(fund, s.slots[passend[0]]) };
}

function einbauen(z, seite, stelle) {
  const gegenstand = fundVon(z, seite);
  z.umbau.fund = null;
  melde(z, 'einbauen', { spieler: spielerVon(z, seite), slot: seite.slot, gegenstand, ...(stelle === undefined ? {} : { platz: stelle }) });
}

function gib(z, seite) {
  const andere = dabei(z).find((a) => a !== seite);
  z.umbau.bei = andere.platz;
  z.umbau.gegeben = seite.platz;
  Object.assign(andere, vorschlag(spielerVon(z, andere), z.umbau.fund.gegenstand), { fertig: false, haelt: null });
}

export function aktionen(z, seite) {
  if (seite.fertig) return { aufheben: { text: 'Weiter umbauen', tu: () => { seite.fertig = false; } } };
  const s = spielerVon(z, seite), fund = fundVon(z, seite), { slot, stelle } = seite, g = s.slots[slot];
  const erweiterung = g?.erweiterungen[stelle], liste = {};
  if (fund && passtDorthin(s, fund, slot)) {
    if (!istErweiterung(fund)) {
      if (stelle < 0) liste.aufheben = { text: g ? 'Tauschen' : 'Einbauen', tu: () => einbauen(z, seite) };
    } else if (erweiterung && !stecktSchon(fund, g, stelle)) liste.aufheben = { text: 'Halten: Ersetzen', halten: true, tu: () => einbauen(z, seite, stelle) };
    else if (!erweiterung && passtDazu(fund, g)) liste.aufheben = { text: 'Einbauen', tu: () => einbauen(z, seite) };
  }
  if (erweiterung) liste.ablegen = { text: 'Halten: Ausbauen', halten: true, tu: () => melde(z, 'ausbauen', { spieler: s, slot, platz: stelle }) };
  else if (g && stelle < 0 && slot !== FEST) liste.ablegen = { text: 'Ablegen', tu: () => melde(z, 'ausbauen', { spieler: s, slot }) };
  if (s.slots.schulterL || s.slots.schulterR) liste.umstecken = { text: 'Umstecken', tu: () => melde(z, 'umstecken', { spieler: s }) };
  if (fund && dabei(z).length > 1) liste.geben = { text: 'Geben', tu: () => gib(z, seite) };
  liste.fertig = { text: 'Fertig', tu: () => { seite.fertig = true; } };
  return liste;
}

// Was unten in der Zeile steht, das Wichtigste zuerst, solange Platz ist. "Geben" steht oben beim Fund.
export function zeileninhalt(z, seite, breite) {
  const a = aktionen(z, seite), schulter = SLOTS[seite.slot].art === 'schulter';
  const wichtig = ['aufheben', ...(a.aufheben ? [] : ['ablegen']), ...(schulter || !a.aufheben ? ['umstecken'] : []), 'ablegen'];
  const drin = new Set(a.fertig ? ['fertig'] : []);
  const als = (menge) => ['aufheben', 'ablegen', 'umstecken', 'fertig'].filter((t) => menge.has(t))
    .map((t) => ({ taste: t === 'umstecken' ? 'schulterL' : t, text: a[t].text, aktion: t }));
  for (const t of wichtig) if (a[t] && passtInZeile(als(new Set([...drin, t])), breite)) drin.add(t);
  return als(drin);
}
