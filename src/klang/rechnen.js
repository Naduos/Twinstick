// Rechnet ein Geräusch aus Schichten, ohne Tondateien. Gibt die Tonkurve als Zahlen von -1 bis 1 zurück.
// Felder einer Schicht:
//   w     Welle: 'eck' (kantiger Ton) oder 'rausch' (Rauschen)
//   f     [Anfang, Ende] in Hertz, bei Rauschen heißt niedriger dumpfer
//   d     Dauer in Sekunden, t = Beginn (sonst 0), a = Anstieg (sonst sofort)
//   k     wie schnell es leiser wird: 1 gleichmäßig, 3 schnell
//   g     Lautstärke im Vergleich zu den anderen Schichten
export const RATE = 44100;
const STUFEN = 14, HALTE = 3;         // grobe Stufen, das macht den Retro-Klang
const AUSKLANG = 0.02, FENSTER = 0.06, WEICH = 0.01;

function mischeSchicht(aus, { w, f, d, t = 0, a = 0.002, k, g }, zufall) {
  const n = Math.floor(d * RATE), ab = Math.floor(t * RATE);
  let lauf = 0, wert = zufall();
  for (let i = 0; i < n; i++) {
    const u = i / n;
    lauf += (f[0] * (f[1] / f[0]) ** Math.sqrt(u)) / RATE;
    if (lauf >= 1) { lauf -= 1; wert = zufall(); }
    const v = w === 'rausch' ? wert : lauf < 0.5 ? 1 : -1;
    aus[ab + i] += v * g * Math.min(1, i / (a * RATE)) * (1 - u) ** k;
  }
}

// Das lauteste Stück von 60 Millisekunden. So lassen sich kurze und lange Geräusche gleich laut machen.
export function lautheit(kurve) {
  const fenster = Math.floor(FENSTER * RATE);
  let summe = 0, max = 0;
  for (let i = 0; i < kurve.length; i++) {
    summe += kurve[i] ** 2 - (i >= fenster ? kurve[i - fenster] ** 2 : 0);
    max = Math.max(max, summe);
  }
  return Math.sqrt(max / fenster);
}

export function rechneKlang({ laut, schichten }) {
  const ende = Math.max(...schichten.map((s) => (s.t ?? 0) + s.d)) + AUSKLANG;
  const aus = new Float32Array(Math.ceil(ende * RATE));
  let saat = 7;
  const zufall = () => { saat = (Math.imul(saat, 1664525) + 1013904223) >>> 0; return saat / 2147483648 - 1; };
  for (const s of schichten) mischeSchicht(aus, s, zufall);
  for (let i = 0; i < aus.length; i++) aus[i] = Math.round(aus[i - (i % HALTE)] * STUFEN) / STUFEN;
  const f = laut / lautheit(aus);
  for (let i = 0; i < aus.length; i++) {
    const v = aus[i] * f, b = Math.abs(v);
    const sanft = b < 0.7 ? v : Math.sign(v) * (0.7 + 0.3 * Math.tanh((b - 0.7) / 0.3));   // Spitzen abrunden statt abschneiden
    aus[i] = sanft * Math.min(1, (aus.length - i) / (WEICH * RATE));
  }
  return aus;
}
