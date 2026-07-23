import test from 'node:test';
import assert from 'node:assert/strict';
import { generateQuestion, makeRandomHand } from '../src/generator/generator.js';
import { formatTiles } from '../src/shanten.js';

test('random hands contain exactly 13 legal tiles', () => {
  for (let i = 0; i < 200; i++) {
    const hand = makeRandomHand();
    assert.equal(hand.reduce((sum, count) => sum + count, 0), 13);
    assert.ok(hand.every((count) => count >= 0 && count <= 4));
  }
});

test('generated questions are sorted, legal, and match enabled types', () => {
  for (let i = 0; i < 50; i++) {
    const question = generateQuestion({ normal: true, chiitoitsu: true, kokushi: true });
    assert.equal(question.counts.reduce((sum, count) => sum + count, 0), 13);
    assert.equal(question.hand, formatTiles(question.counts));
    assert.ok(['normal', 'chiitoitsu', 'kokushi'].includes(question.result.type));
  }
});

test('question generator respects single enabled hand types', () => {
  for (const type of ['normal', 'chiitoitsu', 'kokushi']) {
    const options = { normal: false, chiitoitsu: false, kokushi: false, [type]: true };
    assert.equal(generateQuestion(options).result.type, type);
  }
});

test('recent hands can be excluded to avoid immediate duplicates', () => {
  const first = generateQuestion({ normal: true });
  const second = generateQuestion({ normal: true }, { excludedHands: new Set([first.hand]) });
  assert.notEqual(second.hand, first.hand);
});
