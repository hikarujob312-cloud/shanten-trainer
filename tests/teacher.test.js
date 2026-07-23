import test from 'node:test';
import assert from 'node:assert/strict';
import { parseTiles } from '../src/shanten.js';
import { analyzeHand } from '../src/teacher/analyze.js';

test('teacher analysis exposes five-block theory fields', () => {
  const analysis = analyzeHand(parseTiles('123m456p789s11122z'), { type: 'normal', value: -1 });
  assert.equal(analysis.completeBlocks.length, 4);
  assert.deepEqual(analysis.headCandidates, ['2z 2z']);
  assert.equal(analysis.missingBlocks, 0);
});

test('teacher analysis identifies incomplete blocks', () => {
  const analysis = analyzeHand(parseTiles('12233m456p789s11z'), { type: 'normal', value: 0 });
  assert.equal(analysis.completeBlocks.length, 3);
  assert.ok(analysis.incompleteBlocks.length >= 1);
  assert.equal(analysis.shanten, 0);
});

test('teacher gives specialized seven-pairs and kokushi explanations', () => {
  const chiitoi = analyzeHand(parseTiles('1122m3344p5566s7z'), { type: 'chiitoitsu', value: 0 });
  assert.equal(chiitoi.completeBlocks.length, 6);
  assert.equal(chiitoi.missingBlocks, 1);
  const kokushi = analyzeHand(parseTiles('19m19p19s1234567z'), { type: 'kokushi', value: 0 });
  assert.equal(kokushi.completeBlocks.length, 13);
  assert.equal(kokushi.missingBlocks, 1);
});
