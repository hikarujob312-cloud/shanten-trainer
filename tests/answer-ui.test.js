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

test('settings use difficulty only and provide random range options', () => {
  assert.doesNotMatch(html, /id="target-shanten"/);
  assert.match(html, /<option value="random">ランダム（0〜5）<\/option>/);
  assert.match(html, /<option value="random02">ランダム（0〜2）<\/option>/);
});

test('next question button appears before the explanation', () => {
  assert.ok(html.indexOf('id="new"') < html.indexOf('id="hint"'));
});
