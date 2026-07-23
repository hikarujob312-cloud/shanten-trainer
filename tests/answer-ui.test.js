import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');

test('answer UI provides tap choices from zero through five', () => {
  assert.match(html, /role="radiogroup"/);
  for (let value = 0; value <= 5; value += 1) {
    assert.match(html, new RegExp(`data-answer="${value}"`));
  }
});

test('answer UI does not require a numeric text field', () => {
  assert.doesNotMatch(html, /id="answer"/);
  assert.match(html, /id="submit"/);
});
