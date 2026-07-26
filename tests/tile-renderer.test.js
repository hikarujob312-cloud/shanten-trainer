import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const renderer = await readFile(new URL('../src/ui/tile-renderer.js', import.meta.url), 'utf8');

test('man tiles prefer UD Digital Textbook NP-R with safe fallbacks', () => {
  assert.match(renderer, /UD デジタル 教科書体 NP-R/);
  assert.match(renderer, /UD Digi Kyokasho NP-R/);
  assert.match(renderer, /MAN_FONT_FAMILY/);
});
