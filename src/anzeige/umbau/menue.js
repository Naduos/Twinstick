// Regeln des Umbau-Menüs. Das Spiel ist solange für beide angehalten, und beide bauen gleichzeitig um.
//
// z.umbau = null oder {
//   fund      { gegenstand, x, y } oder null, wenn er schon eingebaut ist. Beim Schließen kommt er dorthin zurück
//   bei       Platz des Spielers, der den Fund gerade hat
//   gegeben   Platz des Spielers, der ihn zuletzt weitergegeben hat, sonst null
//   seiten    pro Platz { platz, slot, stelle, fertig, haelt, lauf, zeiger } oder null, wenn dort keiner lebt
// }
// haelt = { taste, aktion, schritte }, solange eine Taste gehalten wird, bei der etwas verloren geht.
import { PLAETZE } from '../../kern/werte.js';
import { haltAn, weiter } from '../../kern/lauf.js';
import { melde } from '../../kern/systeme.js';
import { aktionen, vorschlag } from './aktionen.js';
import { bewegeAuswahl, folgeZeiger, rueckeZurecht, unterZeiger, waehleMitKlick } from './auswahl.js';
import { dabei } from './masse.js';

export const HALTEDAUER = 30;          // Schritte, eine halbe Sekunde

const TASTEN = { aufheben: 'aufheben', ablegen: 'ablegen', geben: 'geben', fertig: 'fertig', schulterL: 'umstecken', schulterR: 'umstecken' };

// Kommt von "funde", sobald jemand etwas aufhebt.
export function oeffne(z, { spieler, gegenstand, x, y }) {
  const seiten = Array(PLAETZE).fill(null);
  for (const s of z.spieler) {
    if (s.tot) continue;
    seiten[s.platz] = { platz: s.platz, ...vorschlag(s, s === spieler ? gegenstand : null), fertig: false, haelt: null, lauf: null, zeiger: null };
  }
  z.umbau = { fund: { gegenstand, x, y }, bei: spieler.platz, gegeben: null, seiten };
  haltAn(z, spieler.platz);
}

function schliesse(z) {
  const { fund } = z.umbau;
  z.umbau = null;
  weiter(z);
  if (fund) melde(z, 'legeFund', fund);
}

// Online-Abbruch: Wer allein weiterspielt, wartet sonst ewig, dass der andere auf Fertig drückt.
export function schliesseOhne(z, platz) {
  if (z.umbau?.seiten[platz]) schliesse(z);
}

function fuehreAus(z, seite, a) {
  a.tu();
  seite.haelt = null;
  for (const s of dabei(z)) rueckeZurecht(z, s);
}

function loeseAus(z, seite, taste, aktion) {
  const a = aktionen(z, seite)[aktion];
  if (!a) return;
  if (a.halten) seite.haelt = { taste, aktion, slot: seite.slot, stelle: seite.stelle, schritte: 0 };
  else fuehreAus(z, seite, a);
}

function halteWeiter(z, seite, eingabe) {
  const h = seite.haelt, a = h && aktionen(z, seite)[h.aktion];
  if (!h) return;
  if (!a?.halten || !eingabe[h.taste] || h.slot !== seite.slot || h.stelle !== seite.stelle) seite.haelt = null;
  else if (++h.schritte >= HALTEDAUER) fuehreAus(z, seite, a);
}

function klicke(z, seite, eingabe, neu) {
  const taste = neu.klick ? 'klick' : neu.rechtsklick ? 'rechtsklick' : null;
  if (!taste || !eingabe.zeiger) return;
  const da = unterZeiger(z, seite, eingabe.zeiger);
  if (da?.aktion) { if (taste === 'klick') loeseAus(z, seite, taste, da.aktion); return; }
  if (!da) return;
  waehleMitKlick(z, seite, da);
  loeseAus(z, seite, taste, taste === 'klick' ? 'aufheben' : 'ablegen');
}

export function rechneMenue(z, eingaben) {
  if (!z.umbau) return;
  for (const seite of dabei(z)) {
    const eingabe = eingaben[seite.platz], neu = z.neu[seite.platz];
    if (!eingabe) continue;
    folgeZeiger(z, seite, seite.fertig ? null : eingabe.zeiger);
    if (!seite.fertig) bewegeAuswahl(z, seite, eingabe.bewegen);
    halteWeiter(z, seite, eingabe);
    const taste = Object.keys(TASTEN).find((t) => neu[t]);               // höchstens eine Aktion pro Schritt
    if (taste) loeseAus(z, seite, taste, TASTEN[taste]);
    else klicke(z, seite, eingabe, neu);
  }
  if (dabei(z).every((s) => s.fertig)) schliesse(z);
}
