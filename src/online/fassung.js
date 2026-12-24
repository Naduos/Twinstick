// Welche Fassung der HTML-Datei läuft hier? bauen.mjs schreibt { kennung, datum } hinein, in Tests fehlt das.
export const eigeneFassung = () => globalThis.fassung ?? { kennung: 'ungebaut', datum: null };

// null, wenn beide dieselbe Datei haben, sonst der Grund für melde.fehler(...)
export function vergleiche(ich, anderer) {
  if (ich.kennung === anderer?.kennung) return null;
  const meins = Date.parse(ich.datum), seins = Date.parse(anderer?.datum);
  if (meins < seins) return 'ichAlt';
  if (meins > seins) return 'andererAlt';
  return 'verschieden';
}
