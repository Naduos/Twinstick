// Für alles mit dem Keyword Leben: Notfall und Teilen.
export const NOTFALL_AB = 0.35;        // unter 35 % Leben ist man im Notfall

export const imNotfall = (s) => s.leben < s.maxLeben * NOTFALL_AB;

// Werte für jedes Tool mit dem Keyword Leben
export const LEBEN = {
  notfall: 0,                         // 0.8 = im Notfall 80 % stärker, jeder Empfänger für sich
  teilen: 0,                          // 0.15 = der Mitspieler bekommt 15 % dazu
};

// So viel mal den Grundwert bekommt p von einem Tool, das s trägt
export const anteilFuer = (w, s, p) => (p === s ? 1 : w.teilen) * (imNotfall(p) ? 1 + w.notfall : 1);
