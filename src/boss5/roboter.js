// Phase 1, der Roboter: Raketen, Rammstoß und Minen. Jeder Angriff bekommt die Schritte seit seinem Beginn und gibt
// true zurück, wenn er vorbei ist. Sie verletzen nur Spieler.
import { bewegeKreis, imWeg } from '../kern/kollision.js';
import { bebe } from '../kern/kamera.js';
import { lebende, neueId, verletze } from '../kern/schaden.js';
import { melde } from '../kern/systeme.js';
import { TAKT } from '../kern/werte.js';
import { zufall } from '../kern/zufall.js';
import { MINEN, PHASEN, RAKETEN, RAMM } from './zahlen.js';
import { RUNDE, WRACKRADIUS, bisZurWand, imFeld } from './arena.js';
import { abstand, drehe, istWrack, richtung, stosse, zielVon, zurStrecke } from './zustand.js';

const KOERPER = 48;                           // so breit ist er für Hindernisse, schmaler als sein Bild

// Knall mit Bild, der nur Spieler verletzt und Wracks stehen lässt
function knall(z, b, { x, y }, radius, schaden) {
  z.knalle.push({ id: neueId(z), x, y, radius, ab: z.schritt });
  for (const s of lebende(z.spieler)) if (abstand(s, { x, y }) < radius + s.radius * 0.5) verletze(z, s, schaden, b.id);
}

// Fährt oder läuft ein Stück und gleitet dabei an allem entlang.
export function fahre(z, b, g, r, tempo) {
  const k = { x: g.x, y: g.y, radius: KOERPER };
  bewegeKreis(z, k, r.x * tempo * TAKT, r.y * tempo * TAKT);
  b.weg += abstand(k, g);
  g.x = k.x; g.y = k.y;
  b.koerper = drehe(b.koerper, r, 0.12);
}

export function raketen(z, b, g, n) {
  const ziel = zielVon(z, b), salve = Math.floor(n / RAKETEN.takt);
  if (ziel) b.blick = drehe(b.blick, richtung(g, ziel, b.blick), 0.1);
  if (salve < RAKETEN.salven && n % RAKETEN.takt === 20 && ziel) {
    const da = lebende(z.spieler), anderer = da.find((s) => s !== ziel);
    // Eine auf ihn, eine dorthin, wohin er gerade fährt oder auf den anderen, eine irgendwo daneben
    const daneben = () => {
      const r = richtung(ziel, { x: ziel.x + (zufall(z.zufall) - 0.5) * 100, y: ziel.y + (zufall(z.zufall) - 0.5) * 100 }), d = 150 + zufall(z.zufall) * 90;
      return { x: ziel.x + r.x * d, y: ziel.y + r.y * d };
    };
    const vx = (ziel.x - ziel.altX) * 38, vy = (ziel.y - ziel.altY) * 38;
    const stellen = [ziel, anderer ?? (Math.abs(vx) + Math.abs(vy) > 60 ? { x: ziel.x + vx, y: ziel.y + vy } : daneben()), daneben()];
    stellen.slice(0, RAKETEN.anzahl).forEach((p, i) => {
      const { x, y } = imFeld(p, 30), ab = z.schritt + i * RAKETEN.versatz;
      b.einschlaege.push({ x, y, ab, trifft: ab + RAKETEN.warnung });
    });
    melde(z, 'geraeusch', { name: 'verpilzterRakete', x: g.x, y: g.y });
  }
  return n >= RAKETEN.salven * RAKETEN.takt + RAKETEN.ende;
}
export function rechneEinschlaege(z, b) {
  for (const p of b.einschlaege) if (z.schritt === p.trifft) { knall(z, b, p, RAKETEN.radius, RAKETEN.schaden); bebe(z, 6, 14); }
  b.einschlaege = b.einschlaege.filter((p) => z.schritt < p.trifft);
}

// Wo er zum Stehen kommt: möglichst weit, aber nie auf einem Pilz oder dem Schnapper. Wracks walzt er nieder.
function bahn(z, g, r) {
  const { weit } = bisZurWand(z, g, r, PHASEN[0].radius), ohneWracks = { welt: z.welt, einrichtung: z.einrichtung.filter((d) => !istWrack(d)) };
  for (let d = weit; d > 0; d -= 20) {
    const p = { x: g.x + r.x * d, y: g.y + r.y * d };
    if (!imWeg(ohneWracks, p.x, p.y, KOERPER)) return p;
  }
  return { x: g.x, y: g.y };
}
export function ramm(z, b, g, n) {
  const ziel = zielVon(z, b);
  if (n === 0) {
    b.bahn = { r: { ...b.koerper }, x: g.x, y: g.y, x2: g.x, y2: g.y, los: z.schritt + RAMM.zielen, schon: [] };
    melde(z, 'geraeusch', { name: 'verpilzterMotor', x: g.x, y: g.y });
  }
  const { bahn: l } = b;
  if (l && n < RAMM.zielen) {
    if (n <= RAMM.zielen - RAMM.fest && ziel) {
      l.r = n ? drehe(l.r, richtung(g, ziel, l.r), 0.25) : richtung(g, ziel, l.r);
      const p = bahn(z, g, l.r);
      l.x2 = p.x; l.y2 = p.y;
    }
    b.koerper = drehe(b.koerper, l.r, 0.2);
    b.blick = drehe(b.blick, l.r, 0.2);
    return false;
  }
  if (l) {
    const rest = abstand(g, { x: l.x2, y: l.y2 }), weg = Math.min(rest, RAMM.tempo), stueck = { x: g.x, y: g.y, x2: g.x + l.r.x * weg, y2: g.y + l.r.y * weg };
    b.koerper = b.blick = { ...l.r };
    if (n === RAMM.zielen) melde(z, 'geraeusch', { name: 'verpilzterRamm', x: g.x, y: g.y });
    g.x = stueck.x2; g.y = stueck.y2; b.weg += weg;
    for (const s of lebende(z.spieler)) {
      if (l.schon.includes(s.id) || zurStrecke(s, stueck) > RAMM.halb + s.radius * 0.5) continue;
      l.schon.push(s.id);
      verletze(z, s, RAMM.schaden, b.id);
      const seite = (s.x - g.x) * -l.r.y + (s.y - g.y) * l.r.x < 0 ? -1 : 1;
      stosse(z, b, s, { x: -l.r.y * seite, y: l.r.x * seite });
    }
    walzeNieder(z, stueck);
    if (rest > RAMM.tempo) return false;
    b.bahn = null;
    bebe(z, 12, 24);
    melde(z, 'geraeusch', { name: 'verpilzterAufprall', x: g.x, y: g.y });
    b.erholtAb = z.schritt;
    return false;
  }
  return z.schritt >= b.erholtAb + RAMM.erholt;
}
function walzeNieder(z, stueck) {
  const weg = z.einrichtung.filter((d) => istWrack(d) && zurStrecke(d, stueck) < WRACKRADIUS + KOERPER);
  if (weg.length) raeumeWracks(z, weg);
}
export function raeumeWracks(z, weg) {
  z.einrichtung = z.einrichtung.filter((d) => !weg.includes(d));          // neues Array, damit die Kollision es merkt
  for (const ding of weg) {
    z.truemmer.push({ id: ding.id, art: ding.art, x: ding.x, y: ding.y });
    melde(z, 'einrichtungZerstoert', { ding, von: null });
  }
}

export function minen(z, b, g, n) {
  if (n === 0) b.ecke = RUNDE.reduce((a, p, i) => (abstand(p, g) < abstand(RUNDE[a], g) ? i : a), 0) + (abstand(RUNDE[0], g) < 90 ? 1 : 0);
  const nach = RUNDE[b.ecke % RUNDE.length];
  if (abstand(nach, g) < 40) b.ecke++;
  fahre(z, b, g, drehe(b.koerper, richtung(g, nach, b.koerper), 0.2), MINEN.tempo);
  b.blick = drehe(b.blick, b.koerper, 0.1);
  if (n && n % MINEN.takt === 0) {
    b.minen.push({ id: neueId(z), x: g.x, y: g.y, ab: z.schritt, knallt: z.schritt + MINEN.zuendet });
    melde(z, 'geraeusch', { name: 'verpilzterMine', x: g.x, y: g.y });
  }
  return n >= MINEN.dauer;
}
export function rechneMinen(z, b) {
  for (const m of b.minen) if (z.schritt === m.knallt) knall(z, b, m, MINEN.radius, MINEN.schaden);
  b.minen = b.minen.filter((m) => z.schritt < m.knallt);
}
