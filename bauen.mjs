// Baut aus allen Dateien in src/ eine einzige HTML-Datei: dist/index.html
import { build } from 'esbuild';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const wurzel = import.meta.dirname;
const src = path.join(wurzel, 'src');

// Jeder Ordner src/<bereich>/ mit einer index.js wird automatisch geladen.
const bereiche = readdirSync(src, { withFileTypes: true })
  .filter((d) => d.isDirectory() && d.name !== 'kern' && existsSync(path.join(src, d.name, 'index.js')))
  .map((d) => d.name)
  .sort();

// Bereiche dürfen nur eigene Dateien und Dateien aus src/kern/ importieren.
const nurKern = {
  name: 'nur-kern',
  setup(b) {
    b.onResolve({ filter: /^\./ }, (a) => {
      if (!a.importer.startsWith(src + path.sep)) return;
      const bereich = (datei) => path.relative(src, datei).split(path.sep)[0];
      const von = bereich(a.importer);
      const nach = bereich(path.resolve(a.resolveDir, a.path));
      if (nach !== von && nach !== 'kern') {
        return { errors: [{ text: `Bereich "${von}" darf nichts aus "${nach}" importieren, nur aus "kern".` }] };
      }
    });
  },
};

const start = [
  ...bereiche.map((b) => `import './src/${b}/index.js';`),
  `import { starteSpiel } from './src/kern/start.js';`,
  'starteSpiel();',
].join('\n');

const ergebnis = await build({
  stdin: { contents: start, resolveDir: wurzel, sourcefile: 'start-alles.js' },
  bundle: true, write: false, format: 'iife', charset: 'utf8', target: 'es2022',
  plugins: [nurKern],
});

const code = ergebnis.outputFiles[0].text.replaceAll('</script', '<\\/script');
const vorlage = readFileSync(path.join(wurzel, 'index.html'), 'utf8');
const muster = /<!-- Vorlage:[\s\S]*<!--\/SPIEL-->/;
if (!muster.test(vorlage)) throw new Error('Platzhalter SPIEL fehlt in index.html');
mkdirSync(path.join(wurzel, 'dist'), { recursive: true });
writeFileSync(path.join(wurzel, 'dist/index.html'), vorlage.replace(muster, () => `<script>\n${code}</script>`));
console.log(`dist/index.html gebaut. Bereiche: ${bereiche.join(', ')}`);
