// Merkt, was im Spiel neu passiert ist, und meldet dafür ein Geräusch: ton(name, { x, y, hoehe, wer }).
// Liest z nur und ändert nichts, gehört also nicht zu den Spielregeln.
//   x, y    wo es passiert, ohne Ort kommt es aus der Mitte
//   hoehe   1 ist normal, 2 doppelt so hoch
//   wer     gleiche Geräusche von verschiedenen "wer" klingen auch gleichzeitig beide
import { lautstaerke, vibration, vollbild } from '../kern/einstellungen.js';
import { tonVon } from './toene.js';

const SPIELERHOEHE = [1, 0.8];        // Spieler 2 schießt tiefer
const GROESSE = { schwach: 1.15, mittel: 1, zaeh: 0.82 };          // zähe Gegner klingen tiefer
const HAELT = { leicht: 1.25, mittel: 1, schwer: 0.75 };
const AUFTRITT = { teleport: 'teleport', luke: 'luke', decke: 'landung' };

const EIGENER_KLANG = ['rakete', 'granate', 'splitter'];          // alle anderen Geschosse der Spieler klingen wie die Standardwaffe

// Strahlen von Raketen- und Granatwerfer klingen schwerer
const klangVon = (g) => (g.aussehen === 'bombe' ? 'splitter' : g.strahl ? (g.explosion ? 'strahlSchwer' : 'strahl') : EIGENER_KLANG.includes(g.aussehen) ? g.aussehen : 'schuss');

const knallName = (radius) => (radius < 117 ? 'knallKlein' : radius < 143 ? 'knallMittel' : 'knallGross');

// Piept genau dann, wenn das Blinken angeht, also immer schneller. rest: Schritte bis zum Knall
export const piept = (rest) => rest > 0 && (rest > 21 ? rest % 10 === 4 : rest % 6 === 2);

export function neuerBeobachter(ton) {
  let bekannt = new Map(), phase = null, abgelegt = new Set(), menue = null, wahl = null, seite = null, regler = null, sekunden = 0;

  // Alles aus der Liste, was beim letzten Mal noch nicht da war. Beim allerersten Mal ist nichts neu.
  function neu(name, liste, schluessel) {
    const vorher = bekannt.get(name);
    bekannt.set(name, new Set(liste.map(schluessel)));
    return vorher ? liste.filter((o) => !vorher.has(schluessel(o))) : [];
  }

  function schuesse(z) {
    for (const g of neu('geschosse', z.geschosse, (o) => o.id)) {
      if (g.team === 'spieler') {
        const s = z.spieler.find((p) => p.id === g.von), name = klangVon(g);
        ton(name, { x: g.x, y: g.y, hoehe: SPIELERHOEHE[s?.platz] ?? 1, wer: g.von });
      } else {
        const a = z.gegner.find((o) => o.id === g.von);
        ton(tonVon(a?.art) ? a.art : 'einzelschuetze', { x: g.x, y: g.y, hoehe: GROESSE[a?.staerke] ?? 1, wer: g.von });
      }
    }
  }

  function explosionen(z) {
    const knalle = [...z.knalle, ...(z.explosionen ?? []).filter((e) => e.knall)];
    for (const k of neu('knalle', knalle, (o) => `${o.id ?? o.von}/${o.ab}`)) ton(knallName(k.radius), k);
    for (const f of neu('flaechen', z.flaechen, (o) => o.id)) ton('kernschmelze', f);
    if (z.zeitstopp) return;                                 // das Blinken steht
    for (const d of z.einrichtung) if (d.knalltAb != null && piept(d.knalltAb - z.schritt)) ton('piepen', d);
    for (const g of z.gegner) if (g.art === 'explodierer' && g.zustand === 'zuenden' && piept(g.bis - z.schritt)) ton('piepen', g);
  }

  function gegner(z) {
    for (const [zustand, name] of [['schlagen', 'schlag'], ['springen', 'sprung']]) {
      for (const g of neu(zustand, z.gegner.filter((o) => o.zustand === zustand), (o) => o.id)) ton(name, { x: g.x, y: g.y, hoehe: GROESSE[g.staerke] ?? 1, wer: g.id });
    }
    for (const a of neu('auftritte', (z.auftritte ?? []).filter((o) => o.da), (o) => `${o.ab}/${o.x}/${o.y}`)) ton(AUFTRITT[a.wie] ?? (tonVon(a.wie) ? a.wie : 'teleport'), a);
  }

  // Zweiter Boss. Ohne Ort klingt es in der ganzen Halle gleich laut.
  function zentrale(z) {
    const b = z.zentrale, eins = (wert) => (wert == null ? [] : [wert]);
    const heiss = (b?.wellen ?? []).filter((w) => z.schritt >= w.heissAb);
    if (neu('platten', heiss, (w) => `${w.ab}/${w.w}`).length) ton('platten');
    for (const g of neu('stoerbots', z.gegner.filter((o) => o.art === 'stoerbot'), (o) => o.id)) ton('stoerbot', g);
    if (neu('stoerungAn', eins(b?.stoerungAb), (n) => n).length) ton('stoerungAn');
    if (neu('stoerungAus', eins(b?.stoerungBis), (n) => n).length) ton('stoerungAus');
  }

  // Erster Boss
  function kerkermeister(z) {
    const b = z.kerkermeister, seit = b ? z.schritt - b.seit : 0, boss = z.gegner.find((g) => g.id === b?.id);
    const einmal = (name, wann, ort = b?.ort) => { if (neu(name, wann ? [b.seit] : [], (n) => n).length) ton(name, ort); };
    const amBoden = !!boss && boss.x > 0;                       // in der Luft liegt er weit weg
    einmal('kerkerDucken', b?.zustand === 'springt' || b?.zustand === 'stirbt');
    einmal('kerkerAbsprung', ['springt', 'stirbt'].includes(b?.zustand) && !amBoden);
    einmal('kerkerLandung', b?.zustand === 'steht' || (b?.zustand === 'stirbt' && seit >= 80));
    einmal('kerkerDecke', b?.zustand === 'decke' && seit >= 50);
    if (neu('kerkerLaden', (b?.laser ?? []).filter((o) => o.nr === 1), (o) => o.ab).length) ton('kerkerLaden', b.ort);
    if (neu('kerkerLaser', (b?.laser ?? []).filter((o) => z.schritt >= o.feuerAb), (o) => o.feuerAb).length) ton('kerkerLaser', b.ort);
    for (const d of neu('truemmerFall', z.einrichtung.filter((o) => o.truemmer), (o) => o.id)) ton('truemmerFall', d);
    const lader = z.gegner.filter((o) => o.art === 'wachdrohne' && o.laser), wann = (o) => `${o.id}/${o.laser.feuerAb}`;
    for (const g of neu('drohnenladen', lader, wann)) ton('drohnenladen', g);
    for (const g of neu('drohnenlaser', lader.filter((o) => z.schritt >= o.laser.feuerAb), wann)) ton('drohnenlaser', g);
    for (const g of neu('drohnenheilung', z.gegner.filter((o) => o.heilt), (o) => o.id)) ton('drohnenheilung', g);
  }

  function spieler(z) {
    const mit = (feld) => z.spieler.filter((s) => s[feld]);
    for (const s of neu('schild', mit('schild'), (o) => `${o.id}/${o.schild.bis}`)) ton('schildAn', s);
    for (const s of neu('sprint', mit('sprint'), (o) => o.id)) ton('sprint', s);
    for (const s of neu('repariert', mit('repariert'), (o) => `${o.id}/${o.repariert.ab}`)) ton('reparatur', s);
    for (const s of neu('geheilt', mit('geheilt'), (o) => `${o.id}/${o.geheilt.am}`)) ton('heilung', s);
    const kerne = z.spieler.flatMap((s) => (s.verbesserungen ?? []).filter((v) => v.sorte === 'notfallkern' && v.am !== undefined).map((v) => ({ s, am: v.am })));
    for (const { s } of neu('notfallkern', kerne, (o) => `${o.s.id}/${o.am}`)) ton('notfallkern', { x: s.x, y: s.y, wer: s.id });
  }

  function funde(z) {
    for (const f of neu('funde', z.funde ?? [], (o) => o.id)) if (!abgelegt.has(f.gegenstand.id)) ton('fundFaellt', f);
    abgelegt.clear();
    for (const d of neu('truhen', z.einrichtung.filter((o) => o.art === 'truheOffen'), (o) => o.id)) ton('truhe', d);
  }

  function level(z) {
    const raum = (id) => z.welt.raeume.find((r) => r.id === id), mitte = (r) => ({ x: r.x + r.b / 2, y: r.y + r.h / 2 });
    const tueren = (z.tuerraeume ?? []).flatMap((t) => t.tueren.map((tuer, i) => ({ zu: tuer.zu, raum: t.raum, i })));
    for (const t of neu('tueren', tueren, (o) => `${o.raum}/${o.i}/${o.zu}`)) ton(t.zu ? 'tuerZu' : 'tuerAuf', mitte(raum(t.raum).tueren[t.i]));
    for (const t of neu('frei', (z.tuerraeume ?? []).filter((o) => o.zustand === 'frei'), (o) => o.raum)) ton('raumGeschafft', mitte(raum(t.raum)));
    if (neu('abfahrt', z.level?.abfahrt == null ? [] : [z.level.abfahrt], (n) => n).length) ton('aufzug');
  }

  // Das Umbau-Menü läuft in der Pause, darum wird es pro Bild verglichen.
  function umbau(z) {
    const vorher = menue, u = z.umbau;
    menue = u ? { bei: u.bei, seiten: u.seiten.map((s) => s && { wahl: `${s.slot}/${s.stelle}`, fertig: s.fertig }) } : null;
    if (!vorher || !menue) {
      if (vorher || menue) ton(menue ? 'menueAuf' : 'menueZu');
      return;
    }
    if (menue.bei !== vorher.bei) { ton('geben'); return; }          // dabei springt auch die Auswahl
    menue.seiten.forEach((s, wer) => {
      const a = vorher.seiten[wer];
      if (!s || !a) return;
      if (s.fertig && !a.fertig) ton('menueFertig', { wer });
      else if (s.wahl !== a.wahl) ton('menueWahl', { wer });
    });
  }

  // Auch die Kartenwahl läuft in der Pause.
  function kartenwahl(z) {
    const vorher = wahl;
    wahl = z.kartenwahl ? z.kartenwahl.seiten.map((s) => s && { stelle: s.stelle, genommen: s.genommen }) : null;
    if (wahl && !vorher) ton('kartenDa');
    if (!wahl || !vorher) return;
    wahl.forEach((s, wer) => {
      const a = vorher[wer];
      if (!s || !a) return;
      if (s.genommen && !a.genommen) ton('karteGenommen', { wer });
      else if (s.stelle !== a.stelle) ton('menueWahl', { wer });
    });
  }

  // Startmenü, Pausemenü und Endscreen
  function menues(z) {
    const vorher = seite, a = regler;
    seite = z.menue ? { name: z.menue.seite, wahl: z.menue.wahl } : null;
    regler = { laut: lautstaerke(), schalter: `${vibration()}/${vollbild()}` };
    if (z.phase === 'laeuft' && !seite !== !vorher) ton(seite ? 'menueAuf' : 'menueZu');           // Pause an und aus
    if (!seite || !vorher) return;
    if (seite.name !== vorher.name) ton('menueFertig');
    else if (seite.wahl !== vorher.wahl) ton('menueWahl');
    if (regler.laut !== a.laut) ton('testton');
    if (regler.schalter !== a.schalter) ton('menueFertig');
  }

  // Nach einem Online-Abbruch zählt es 3, 2, 1, dann geht es weiter. Ist der andere wieder weg, endet es ohne Ton.
  function countdown(z) {
    const vorher = sekunden;
    sekunden = Math.ceil((z.countdown ?? 0) / 60);
    if (sekunden && sekunden !== vorher) ton('countdown');
    if (vorher && !sekunden && z.phase === 'laeuft' && !z.abwesend) ton('countdownEnde');
  }

  return {
    // Einmal pro Rechenschritt, nach allen Bereichen und bevor die Geschosse fliegen.
    // Sonst wären Schüsse direkt vor einer Wand schon wieder weg.
    schritt(z) { schuesse(z); explosionen(z); gegner(z); zentrale(z); kerkermeister(z); spieler(z); funde(z); level(z); },

    // Einmal pro Bild: Start, Ende und alle Menüs, denn dann läuft kein Schritt.
    bild(z) {
      if (phase !== null && phase !== z.phase) {
        if (z.phase === 'laeuft') ton('runBeginnt');
        if (z.phase === 'verloren') ton('runVerloren');
        if (z.phase === 'gewonnen') ton('runGewonnen');
      }
      phase = z.phase;
      umbau(z);
      kartenwahl(z);
      menues(z);
      countdown(z);
    },

    bei: {
      neueWelt() { bekannt = new Map(); abgelegt = new Set(); },   // ein neues Level ist kein Ereignis für alles darin
      spielerDabei(z, { spieler: s }) { if (z.phase === 'start') ton('dabei', { hoehe: SPIELERHOEHE[s.platz] }); },
      gitterStoss(z, { spieler: s }) { ton('gitterStoss', { wer: s.id }); },
      gitterBruch(z, { spieler: s }) { ton('gitterBruch', { wer: s.id }); },
      getroffen(z, { ziel }) {
        if (ziel.team === 'spieler') ton('spielerGetroffen', { x: ziel.x, y: ziel.y, wer: ziel.id });
        else ton('gegnerGetroffen', ziel);
      },
      gestorben(z, { ziel }) {
        if (ziel.team === 'spieler') ton('spielerZerstoert', { x: ziel.x, y: ziel.y, wer: ziel.id });
        else if (ziel.art !== 'explodierer') ton(tonVon(`${ziel.art}Tod`) ? `${ziel.art}Tod` : 'gegnerZerstoert', { x: ziel.x, y: ziel.y, hoehe: GROESSE[ziel.staerke] ?? 1 });
      },
      geschossAnWand(z, { geschoss: g }) { if (!g.explosion) ton('wand', g); },
      einrichtungZerstoert(z, { ding: d }) { if (!d.explosiv) ton('bruch', { x: d.x, y: d.y, hoehe: HAELT[d.haelt] ?? 1 }); },
      zeitSteht() { ton('zeitSteht'); },
      zeitLaeuft() { ton('zeitLaeuft'); },
      geraeusch(z, { name, ...wie }) { ton(name, wie); },
      blitz(z, ort) { ton('blitz', ort); },
      schildGetroffen(z, { ziel }) { ton('schildGetroffen', ziel); },
      schildWeg(z, { ziel }) { ton('schildWeg', ziel); },
      einbauen(z, { spieler: s }) { ton('einbau', s); },
      ausbauen(z, { spieler: s, platz }) { if (platz !== undefined) ton('ausbau', s); },   // ein ganzes Tool meldet toolAusgebaut
      umstecken(z, { spieler: s }) { ton('umstecken', s); },
      legeFund(z, { gegenstand }) { if (menue) abgelegt.add(gegenstand.id); },             // er lag vor dem Menü schon da
      toolAusgebaut(z, { spieler: s, gegenstand }) { abgelegt.add(gegenstand.id); ton('ablegen', s); },
    },
  };
}
