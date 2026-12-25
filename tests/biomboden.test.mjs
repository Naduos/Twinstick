import test from 'node:test';
import assert from 'node:assert/strict';
import { biom } from '../src/kern/biome.js';
import { eigenerBoden } from '../src/kern/raumbild.js';

test('Ein Biom kann Boden und Wände selbst malen, sonst malt sie der Kern', () => {
  const boden = () => [];
  biom('mitBoden', { map() {}, boden });
  biom('ohneBoden', { map() {} });
  assert.equal(eigenerBoden({ biom: 'mitBoden' }), boden);
  for (const name of ['ohneBoden', 'basis', undefined]) assert.equal(eigenerBoden({ biom: name }), null);
});
