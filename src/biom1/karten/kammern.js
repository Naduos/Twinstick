// Level 3, der Plan: in der Mitte ein Kern aus dicht verwachsenen Kammern, außen herum einzelne Kammern an krummen Tunneln.
// Arten: 'start', 'beute' (Wellen, Türen schließen sich), 'kult', 'schleim' und 'brut'.
import { ellipse } from '../../kern/formen.js';
import { waehle, zufall, zufallGanz } from '../../kern/zufall.js';
import { nachbarnVon, stufenVon } from './graph.js';
import { NACH, nische } from './nischen.js';

const RICHTUNG = ellipse(0, 0, 1, 1, 8);
const WAND = 130, STUMMEL = 160;                      // gerades Stück vor jeder Kammer, dort sitzt die Tür
const TUERBREITE = 280;
const zwischen = (q, a, b) => a + zufall(q) * (b - a);
const rund40 = (v) => Math.round(v / 40) * 40;
const weit = (a, b) => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);

const neueKammer = (id, x, y, rx, ry, kern = false) => ({ id, x: rund40(x), y: rund40(y), rx, ry, kern, seiten: {} });
const rand = (k, s) => { const [dx, dy] = NACH[s]; return { x: rund40(k.x + dx * k.rx), y: rund40(k.y + dy * k.ry) }; };

// Kammern sind keine Ellipsen: ein, zwei Beulen am Rand machen sie krumm.
function formenVon(q, k) {
  const beulen = Array.from({ length: k.rx < 260 ? 1 : 2 }, () => {
    const r = RICHTUNG[zufallGanz(q, 0, 31)];
    return { art: 'oval', x: Math.round(k.x + r.x * k.rx * 0.5), y: Math.round(k.y + r.y * k.ry * 0.5), rx: Math.round(k.rx * 0.6), ry: Math.round(k.ry * 0.6), gebiet: k.id, rau: 30 };
  });
  return [{ art: 'oval', x: k.x, y: k.y, rx: k.rx, ry: k.ry, gebiet: k.id, rau: 34 }, ...beulen];
}

// Tunnel von einer Seite der einen Kammer zu einer Seite der anderen, am Anfang und Ende gerade
function neuerTunnel(q, id, a, sa, b, sb) {
  const p = rand(a, sa), z = rand(b, sb), [ax, ay] = NACH[sa], [bx, by] = NACH[sb];
  const p0 = { x: p.x + ax * STUMMEL, y: p.y + ay * STUMMEL }, p3 = { x: z.x + bx * STUMMEL, y: z.y + by * STUMMEL };
  const zug = Math.min(420, weit(p0, p3) * 0.55), p1 = { x: p0.x + ax * zug, y: p0.y + ay * zug }, p2 = { x: p3.x + bx * zug, y: p3.y + by * zug };
  const punkte = [[p.x - ax * 60, p.y - ay * 60, 90], [p0.x, p0.y, 85]];
  for (let i = 1; i < 9; i++) {
    const t = i / 9, u = 1 - t, m = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
    punkte.push([m[0] * p0.x + m[1] * p1.x + m[2] * p2.x + m[3] * p3.x, m[0] * p0.y + m[1] * p1.y + m[2] * p2.y + m[3] * p3.y, zwischen(q, 78, 125)]);
  }
  punkte.push([p3.x, p3.y, 85], [z.x - bx * 60, z.y - by * 60, 90]);
  return { id, von: a.id, nach: b.id, seiten: [sa, sb], punkte };
}

function tunnelPasst(t, kammern, tunnel) {
  return t.punkte.slice(1, -1).every(([x, y, r], i) => kammern.every((k) => {
    const nah = (Math.sqrt(((x - k.x) / k.rx) ** 2 + ((y - k.y) / k.ry) ** 2) - 1) * Math.min(k.rx, k.ry) - r;
    if (k.id === t.von) return nah > (i === 0 ? 20 : 70);
    if (k.id === t.nach) return nah > (i === t.punkte.length - 3 ? 20 : 70);
    return nah > WAND;
  }) && tunnel.every((o) => o.punkte.every(([a, b, c]) => (a - x) ** 2 + (b - y) ** 2 > (r + c + WAND - 30) ** 2)));
}
const kammerPasst = (k, kammern, tunnel) => kammern.every((o) => {
  const dx = Math.abs(k.x - o.x), dy = Math.abs(k.y - o.y);
  return dx > k.rx + o.rx + WAND || dy > k.ry + o.ry + WAND || Math.sqrt((dx / (k.rx + o.rx + WAND)) ** 2 + (dy / (k.ry + o.ry + WAND)) ** 2) > 1;
}) && tunnel.every((t) => t.punkte.every(([x, y, r]) => Math.sqrt(((x - k.x) / (k.rx + r + WAND)) ** 2 + ((y - k.y) / (k.ry + r + WAND)) ** 2) > 1));

function baueKern(q, kammern, kanten, formen) {
  const mitte = neueKammer(0, 0, 0, zwischen(q, 440, 560), zwischen(q, 400, 480), true), anzahl = zufallGanz(q, 4, 5), erste = zufallGanz(q, 0, 31);
  kammern.push(mitte);
  const verbinde = (a, b) => {
    kanten.push([a.id, b.id]);
    formen.push({ art: 'weg', punkte: [[a.x, a.y, 95], [(a.x + b.x) / 2, (a.y + b.y) / 2, zwischen(q, 90, 130)], [b.x, b.y, 95]], gebiet: waehle(q, [a.id, b.id]), rau: 20 });
  };
  for (let i = 0; i < anzahl; i++) {
    const r = RICHTUNG[(erste + Math.round((i * 32) / anzahl) + zufallGanz(q, -1, 1) + 32) % 32], gross = i % 2 ? zwischen(q, 190, 260) : zwischen(q, 280, 400);
    const rx = gross * zwischen(q, 1, 1.25), ry = gross * zwischen(q, 0.85, 1);
    const w = 1 / Math.sqrt((r.x / mitte.rx) ** 2 + (r.y / mitte.ry) ** 2) + 1 / Math.sqrt((r.x / rx) ** 2 + (r.y / ry) ** 2) + 75;
    const k = neueKammer(i + 1, r.x * w, r.y * w, rx, ry, true);
    if (!kammern.slice(1).every((o) => Math.sqrt(((k.x - o.x) / (k.rx + o.rx + 50)) ** 2 + ((k.y - o.y) / (k.ry + o.ry + 50)) ** 2) > 1)) return false;
    kammern.push(k);
    verbinde(mitte, k);
  }
  for (let i = 1; i <= anzahl; i++) {                                 // manche Nachbarn im Kern hängen auch direkt zusammen
    const a = kammern[i], b = kammern[(i % anzahl) + 1];
    if (weit(a, b) < a.rx + b.rx + 220 && zufall(q) < 0.45) verbinde(a, b);
  }
  return true;
}

const freieSeiten = (k) => [0, 1, 2, 3].filter((s) => k.seiten[s] === undefined);

export function planeKammern(q) {
  const kammern = [], kanten = [], formen = [], tunnel = [];
  if (!baueKern(q, kammern, kanten, formen)) return null;
  const imKern = kammern.length, anzahl = imKern + zufallGanz(q, 7, 9);
  const grabe = (a, sa, b, sb) => {
    const t = neuerTunnel(q, `t${tunnel.length}`, a, sa, b, sb);
    if (!tunnelPasst(t, kammern.includes(b) ? kammern : [...kammern, b], tunnel)) return false;
    a.seiten[sa] = t.id; b.seiten[sb] = t.id;
    tunnel.push(t); kanten.push([a.id, b.id]);
    return true;
  };
  for (let id = imKern; id < anzahl; id++) {
    let ok = false;
    for (let v = 0; v < 60 && !ok; v++) {
      // Aus dem Kern führen Tunnel nur nach außen
      const a = waehle(q, kammern.slice(1)), sa = waehle(q, freieSeiten(a)), [dx, dy] = NACH[sa ?? 0];
      if (sa === undefined || (a.kern && (dx * a.x + dy * a.y) < 0.55 * Math.sqrt(a.x * a.x + a.y * a.y))) continue;
      const gross = id === imKern || zufall(q) < 0.4 ? zwischen(q, 400, 520) : zwischen(q, 210, 400), rx = gross * zwischen(q, 1, 1.3), ry = gross * zwischen(q, 0.8, 1);
      const sb = zufall(q) < 0.6 ? (sa + 2) % 4 : (sa + waehle(q, [1, 3])) % 4, [bx, by] = NACH[sb];
      const p = rand(a, sa), lang = zwischen(q, 520, 1000), quer = zwischen(q, -500, 500);
      const ende = { x: p.x + dx * lang - dy * quer, y: p.y + dy * lang + dx * quer };
      const k = neueKammer(id, ende.x - bx * rx, ende.y - by * ry, rx, ry);
      if (!kammerPasst(k, kammern, tunnel) || !grabe(a, sa, k, sb)) continue;
      kammern.push(k); ok = true;
    }
    if (!ok) return null;
  }
  const aussen = kammern.slice(imKern), vorher = tunnel.length;
  let rund = zufallGanz(q, 1, 2);
  for (const a of aussen) for (const b of kammern.slice(1)) {        // Rundwege
    if (!rund || a === b || nachbarnVon(kanten, a.id).includes(b.id) || weit(a, b) > 1900) continue;
    for (const sa of freieSeiten(a)) for (const sb of freieSeiten(b)) {
      const [ax, ay] = NACH[sa], [bx, by] = NACH[sb], dx = b.x - a.x, dy = b.y - a.y;
      if (!rund || a.seiten[sa] !== undefined || b.seiten[sb] !== undefined || ax * dx + ay * dy <= 0 || bx * dx + by * dy >= 0 || nachbarnVon(kanten, a.id).includes(b.id)) continue;
      if (grabe(a, sa, b, sb)) rund--;
    }
  }
  if (tunnel.length === vorher) return null;

  // Anfang und Ende: zwei Kammern außen, die weit auseinanderliegen. Der Weg führt durch den Kern.
  let best = null;
  const grossGenug = (k) => k.rx * k.ry > 130000;
  for (const a of aussen) {
    const { stufe, wegZu } = stufenVon(anzahl, kanten, a.id);
    for (const b of aussen) if (a !== b && grossGenug(b) && freieSeiten(b).length && freieSeiten(a).length && wegZu(b.id).includes(0)) {
      const wert = stufe[b.id] * 1000 + weit(a, b) * 0.3 - nachbarnVon(kanten, b.id).length * 500 - nachbarnVon(kanten, a.id).length * 500;
      if (!best || wert > best.wert) best = { wert, a, b, stufe, weg: wegZu(b.id) };
    }
  }
  if (!best || best.weg.length < 5) return null;
  const { a: erste, b: letzte, stufe, weg } = best;

  // Beutekammern: die letzte, dazu eine mit den Truhen in einer Sackgasse, manchmal eine dritte
  const moeglich = aussen.filter((k) => k !== erste && k !== letzte && grossGenug(k));
  const schatz = waehle(q, moeglich.filter((k) => !weg.includes(k.id) && nachbarnVon(kanten, k.id).length === 1));
  if (!schatz) return null;
  const dritte = zufall(q) < 0.5 ? waehle(q, moeglich.filter((k) => k !== schatz)) : null;
  const rest = kammern.filter((k) => ![erste, letzte, schatz, dritte].includes(k) && k.id !== 0), arten = {};
  const reihe = ['brut', 'schleim', 'brut', 'kult', 'schleim', 'brut', 'schleim', 'brut'];
  rest.sort((a, b) => b.rx * b.ry - a.rx * a.ry);
  const zweiterKult = rest.find((k) => !k.kern && k.rx > 330);
  let n = 0;
  for (const k of rest) arten[k.id] = k === zweiterKult ? 'kult' : reihe.filter((r) => r !== 'kult')[n++ % 7];
  arten[0] = 'kult'; arten[erste.id] = 'start';
  for (const k of [letzte, schatz, dritte]) if (k) arten[k.id] = 'beute';

  const bauNische = (k, zweck, breit) => {
    for (const seite of freieSeiten(k)) {
      const p = rand(k, seite), quer = seite % 2, werte = nische({ zweck, raum: k.id, seite, kante: quer ? p.y : p.x, mitte: quer ? p.x : p.y, breit, hinein: 160 });
      const a = werte.aufzug, mx = a.x + a.b / 2, my = a.y + a.h / 2;
      const frei = kammern.every((o) => o === k || Math.sqrt(((mx - o.x) / (o.rx + 330)) ** 2 + ((my - o.y) / (o.ry + 330)) ** 2) > 1) && tunnel.every((t) => t.punkte.every(([x, y, r]) => (x - mx) ** 2 + (y - my) ** 2 > (r + 300) ** 2));
      if (frei) { k.seiten[seite] = zweck; return werte; }
    }
    return null;
  };
  const ankunft = bauNische(erste, 'start', 200), ausgang = bauNische(letzte, 'ausgang', 240);
  if (!ankunft || !ausgang) return null;

  // Türen sitzen im geraden Stück des Tunnels vor der Beutekammer.
  const tueren = Object.fromEntries(kammern.map((k) => [k.id, []]));
  for (const t of tunnel) for (const [k, s] of [[t.von, t.seiten[0]], [t.nach, t.seiten[1]]]) {
    if (arten[k] !== 'beute') continue;
    const p = rand(kammern[k], s), quer = s % 2, ab = s < 2 ? 40 : -80;
    tueren[k].push(quer ? { x: p.x - TUERBREITE / 2, y: p.y + ab, b: TUERBREITE, h: 40, seite: s, gang: t.id } : { x: p.x + ab, y: p.y - TUERBREITE / 2, b: 40, h: TUERBREITE, seite: s, gang: t.id });
  }
  // Vor der Tür gehört alles zum Tunnel, dahinter alles zur Kammer.
  const stuecke = tunnel.flatMap((t) => {
    const mitte = { art: 'weg', punkte: t.punkte, gebiet: t.id, rau: 16 };
    const raus = [[t.von, t.seiten[0]], [t.nach, t.seiten[1]]].map(([k, s]) => {
      const p = rand(kammern[k], s), quer = s % 2, von = s < 2 ? 0 : -160;
      return { art: 'kasten', ...(quer ? { x: p.x - 40, y: p.y + von, b: 80, h: 160 } : { x: p.x + von, y: p.y - 40, b: 160, h: 80 }), gebiet: t.id, vorrang: 200, hart: true };
    });
    return [mitte, ...raus];
  });
  const mund = tunnel.flatMap((t) => [[t.von, t.seiten[0]], [t.nach, t.seiten[1]]].map(([k, s]) => ({ ...rand(kammern[k], s), radius: 190 })));
  return {
    plan: { level: 3, weich: 70, formen: [...kammern.flatMap((k) => formenVon(q, k)), ...formen, ...stuecke, ...ankunft.formen, ...ausgang.formen] },
    raeume: kammern.map((k) => ({ id: k.id, art: arten[k.id], hauptweg: weg.includes(k.id), stufe: Math.min(1, stufe[k.id] / stufe[letzte.id]), schatz: k === schatz })),
    tueren: kammern.map((k) => tueren[k.id]),
    gaenge: tunnel.map((t) => ({ id: t.id, breite: 180, enden: [{ raum: t.von }, { raum: t.nach }], vorn: { x: t.punkte[1][0], y: t.punkte[1][1] }, hinten: { x: t.punkte.at(-2)[0], y: t.punkte.at(-2)[1] } })),
    mitten: kammern.map(({ x, y }) => ({ x, y })), aufzuege: [ankunft.aufzug, ausgang.aufzug],
    frei: [...mund, ...[ankunft, ausgang].map((w) => ({ x: w.vor.x + w.vor.b / 2, y: w.vor.y + w.vor.h / 2, radius: 210 }))],
  };
}
